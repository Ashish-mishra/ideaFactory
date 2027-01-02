import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { DeleteCommand, GetCommand, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import crypto from "node:crypto";
import { TABLE, WORD, alertOwner, authorised, day, ddb, json, overLimit, parseBody, text } from "./common";
import { addPoint } from "./popular";

/**
 * Public wishlists, made without an account.
 *
 *   GET  /wishlist?id=...    the list, as anyone with the link sees it
 *   POST /wishlist           { action: create | open | save | delete }   the creator, with the private key
 *                            { action: claim | unclaim | report }        anyone with the link
 *   GET  /owner/wishlists    reported lists (owner key)
 *   POST /owner/wishlists    { action: remove | dismiss, id } (owner key)
 *
 * Records: WISHLIST#<id>/LIST, WISHLIST#<id>/TAKEN#<item>, REPORT/<id>.
 * Only hashes of the creator's key and of claim tokens are stored.
 */
const MAX_ITEMS = 50;
const KEEP_DAYS = 400;
/** p: product, i: concept, g: gift idea, l: a listed shop's gift */
const REF = /^(?:[pig]:[a-z0-9-]{1,60}|l:[a-z0-9-]{1,60}\/[a-z0-9]{1,20})$/;
const ID = /^[a-z0-9]{12,40}$/;

interface Item { id: string; name: string; ref?: string; url?: string; price?: number; note?: string }
interface Details { title: string; occasion: string; date: string; note: string; showTaken: boolean; items: Item[] }
interface List extends Details { pk: string; sk: string; id: string; keyHash: string; rev: string; createdAt: string; updatedAt: string; ttl: number }

const hash = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const same = (a: string, b: string) => crypto.timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
const ttl = (days = KEEP_DAYS) => Math.floor(Date.now() / 1000) + days * 86400;
const key = (id: string, sk = "LIST") => ({ pk: `WISHLIST#${id}`, sk });
const conditionFailed = (e: unknown) => (e as Error).name === "ConditionalCheckFailedException";
const newId = (bytes: number) => BigInt(`0x01${crypto.randomBytes(bytes).toString("hex")}`).toString(36);

/** A shopper's link to any shop: https only, a real host name, and nothing hidden in the address. */
export function shopperLink(raw: unknown): string {
  const s = text(raw, 1000);
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`);
    const ok = u.protocol === "https:" && !u.username && !u.password && !u.port && /^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(u.hostname);
    return ok ? u.href : "";
  } catch {
    return "";
  }
}

export function checkDetails(b: Record<string, unknown>, old: Item[] = []): Details | string {
  const title = text(b.title, 80);
  if (title.length < 3) return "give your wishlist a name";
  const date = text(b.date, 10);
  if (date && !(/^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date))) return "choose a real date";
  const raw = Array.isArray(b.items) ? b.items : [];
  if (raw.length > MAX_ITEMS) return `a wishlist can hold up to ${MAX_ITEMS} gifts`;
  const known = new Set(old.map((i) => i.id));
  const used = new Set<string>();
  const items: Item[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    if (!r || typeof r !== "object") return "one of the gifts could not be read";
    const ref = typeof r.ref === "string" && REF.test(r.ref) ? r.ref : "";
    const url = ref ? "" : shopperLink(r.url);
    const name = text(r.name, 120);
    if (name.length < 2) return "give each gift a name";
    if (!ref && r.url && !url) return "use a full https link to the gift";
    const given = typeof r.id === "string" && known.has(r.id) && !used.has(r.id) ? r.id : crypto.randomBytes(5).toString("hex");
    used.add(given);
    const price = Math.round(Number(r.price));
    const note = text(r.note, 200);
    items.push({ id: given, name, ...(ref ? { ref } : {}), ...(url ? { url } : {}), ...(!ref && price >= 1 && price <= 10000000 ? { price } : {}), ...(note ? { note } : {}) });
  }
  return {
    title, date, items, note: text(b.note, 400), showTaken: b.showTaken === true,
    occasion: typeof b.occasion === "string" && WORD.test(b.occasion) ? b.occasion : "",
  };
}

async function load(id: unknown): Promise<List | undefined> {
  if (typeof id !== "string" || !ID.test(id)) return undefined;
  const r = await ddb.send(new GetCommand({ TableName: TABLE, Key: key(id), ConsistentRead: true }));
  const list = r.Item as List | undefined;
  return list && list.ttl > Date.now() / 1000 ? list : undefined; // DynamoDB can take days to clear expired rows
}

async function takenItems(list: List): Promise<string[]> {
  const r = await ddb.send(
    new QueryCommand({ TableName: TABLE, KeyConditionExpression: "pk = :p AND begins_with(sk, :s)", ExpressionAttributeValues: { ":p": `WISHLIST#${list.id}`, ":s": "TAKEN#" }, ConsistentRead: true })
  );
  const ids = new Set(list.items.map((i) => i.id));
  return (r.Items ?? []).map((i) => String(i.sk).slice("TAKEN#".length)).filter((i) => ids.has(i));
}

async function removeList(id: string) {
  const r = await ddb.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": `WISHLIST#${id}` } }));
  // the list itself goes first, so it stops being visible even if a later delete fails
  const rows = (r.Items ?? []).sort((a, b) => Number(b.sk === "LIST") - Number(a.sk === "LIST"));
  for (const row of rows) await ddb.send(new DeleteCommand({ TableName: TABLE, Key: { pk: row.pk, sk: row.sk } }));
  await ddb.send(new DeleteCommand({ TableName: TABLE, Key: { pk: "REPORT", sk: id } }));
}

const view = ({ id, title, occasion, date, note, items }: List) => ({ id, title, occasion, date, note, items });
const editorView = async (l: List) => ({ ...view(l), showTaken: l.showTaken, rev: l.rev, ...(l.showTaken ? { taken: await takenItems(l) } : {}) });

/** Gifts new to a list count towards what's popular. Links from other sites don't. */
async function countNew(event: APIGatewayProxyEventV2, list: List, before: Item[] = []) {
  const had = new Set(before.map((i) => i.ref));
  const refs = new Set(list.items.map((i) => i.ref).filter((r): r is string => !!r && !r.startsWith("i:") && !had.has(r)));
  await Promise.all([...refs].map((r) => addPoint(event, r, "", list.occasion))).catch((e) => console.error("popular error", (e as Error).message));
}

async function create(event: APIGatewayProxyEventV2, body: Record<string, unknown>) {
  const d = checkDetails(body);
  if (typeof d === "string") return json(event, 400, { error: d });
  if (await overLimit(event, "WISHNEW", 5)) return json(event, 429, { error: "too many requests" });
  const id = newId(10);
  const secret = newId(20);
  const now = new Date().toISOString();
  const list: List = { ...key(id), id, ...d, keyHash: hash(secret), rev: crypto.randomUUID(), createdAt: now, updatedAt: now, ttl: ttl() };
  await ddb.send(new PutCommand({ TableName: TABLE, Item: list, ConditionExpression: "attribute_not_exists(pk)" }));
  await ddb.send(
    new UpdateCommand({
      TableName: TABLE, Key: { pk: `STAT#${day()}`, sk: "total#wishlist" },
      UpdateExpression: "ADD n :one SET #ttl = :ttl", ExpressionAttributeNames: { "#ttl": "ttl" }, ExpressionAttributeValues: { ":one": 1, ":ttl": ttl() },
    })
  );
  await countNew(event, list);
  return json(event, 200, { ...(await editorView(list)), key: secret });
}

async function save(event: APIGatewayProxyEventV2, list: List, body: Record<string, unknown>) {
  const d = checkDetails(body, list.items);
  if (typeof d === "string") return json(event, 400, { error: d });
  const next: List = { ...list, ...d, rev: crypto.randomUUID(), updatedAt: new Date().toISOString(), ttl: ttl() };
  try {
    await ddb.send(new PutCommand({ TableName: TABLE, Item: next, ConditionExpression: "rev = :rev", ExpressionAttributeValues: { ":rev": text(body.rev, 60) } }));
  } catch (e) {
    if (conditionFailed(e)) return json(event, 409, { error: "this list was changed in another tab or device, so reload the page first" });
    throw e;
  }
  await countNew(event, next, list.items);
  const kept = new Set(next.items.map((i) => i.id));
  for (const i of list.items) if (!kept.has(i.id)) await ddb.send(new DeleteCommand({ TableName: TABLE, Key: key(list.id, `TAKEN#${i.id}`) }));
  return json(event, 200, await editorView(next));
}

async function claim(event: APIGatewayProxyEventV2, list: List, body: Record<string, unknown>, take: boolean) {
  const item = list.items.find((i) => i.id === body.item);
  if (!item) return json(event, 404, { error: "that gift is no longer on the list" });
  const token = typeof body.token === "string" && /^[a-z0-9]{16,64}$/i.test(body.token) ? hash(body.token) : "";
  if (!token) return json(event, 400, { error: "something was missing, so reload the page and try again" });
  const Key = key(list.id, `TAKEN#${item.id}`);
  const ExpressionAttributeValues = { ":t": token };
  try {
    if (take) {
      await ddb.send(new PutCommand({ TableName: TABLE, Item: { ...Key, token, ttl: ttl(KEEP_DAYS * 2) }, ConditionExpression: "attribute_not_exists(pk) OR #t = :t", ExpressionAttributeNames: { "#t": "token" }, ExpressionAttributeValues }));
    } else {
      await ddb.send(new DeleteCommand({ TableName: TABLE, Key, ConditionExpression: "attribute_not_exists(pk) OR #t = :t", ExpressionAttributeNames: { "#t": "token" }, ExpressionAttributeValues }));
    }
  } catch (e) {
    if (!conditionFailed(e)) throw e;
    return json(event, 409, { error: take ? "someone else has just taken this one" : "this was marked from another browser", taken: await takenItems(list) });
  }
  return json(event, 200, { taken: await takenItems(list) });
}

async function report(event: APIGatewayProxyEventV2, list: List, body: Record<string, unknown>) {
  if (await overLimit(event, "WISHREPORT", 3)) return json(event, 429, { error: "too many requests" });
  const reason = text(body.reason, 300);
  if (reason.length < 5) return json(event, 400, { error: "say what is wrong with this list" });
  const r = await ddb.send(
    new UpdateCommand({
      TableName: TABLE, Key: { pk: "REPORT", sk: list.id },
      UpdateExpression: "ADD reports :one SET reason = :r, updatedAt = :now, #ttl = :ttl",
      ExpressionAttributeNames: { "#ttl": "ttl" },
      ExpressionAttributeValues: { ":one": 1, ":r": reason, ":now": new Date().toISOString(), ":ttl": ttl() },
      ReturnValues: "UPDATED_NEW",
    })
  );
  if (Number(r.Attributes?.reports) === 1) await alertOwner("Wishlist reported", `Someone reported a wishlist.\n\nReason: ${reason}\n\nReview it at https://uniqueideas.in/insights/`);
  return json(event, 200, { ok: true });
}

async function owner(event: APIGatewayProxyEventV2, body: Record<string, unknown> | undefined) {
  if (await overLimit(event, "OWNER", 60)) return json(event, 429, { error: "too many requests" });
  if (!(await authorised(event))) return json(event, 401, { error: "wrong access key" });
  if (body) {
    const id = text(body.id, 40);
    if (!ID.test(id)) return json(event, 400, { error: "unknown list" });
    if (body.action === "remove") await removeList(id);
    else if (body.action === "dismiss") await ddb.send(new DeleteCommand({ TableName: TABLE, Key: { pk: "REPORT", sk: id } }));
    else return json(event, 400, { error: "unknown action" });
    return json(event, 200, { ok: true });
  }
  const r = await ddb.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "REPORT" }, Limit: 100 }));
  const reports = await Promise.all(
    (r.Items ?? []).map(async (x) => {
      const list = await load(x.sk);
      return list ? { ...view(list), reason: x.reason, reports: x.reports, updatedAt: x.updatedAt } : null;
    })
  );
  return json(event, 200, { reports: reports.filter(Boolean) });
}

async function route(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const post = event.requestContext.http.method === "POST";
  // 50 gifts with notes and long links fit comfortably
  const body = post ? parseBody(event, 120_000) : undefined;
  if (body === null) return json(event, 400, { error: "this list is too large to save" });
  if (event.rawPath.startsWith("/owner/")) return owner(event, body);
  if (await overLimit(event, "WISH", 60)) return json(event, 429, { error: "too many requests" });

  if (!body) {
    const list = await load(event.queryStringParameters?.id);
    return list ? json(event, 200, { ...view(list), taken: await takenItems(list) }) : json(event, 404, { error: "not found" });
  }
  if (body.action === "create") return create(event, body);
  const list = await load(body.id);
  if (!list) return json(event, 404, { error: "this wishlist no longer exists" });
  switch (body.action) {
    case "claim": return claim(event, list, body, true);
    case "unclaim": return claim(event, list, body, false);
    case "report": return report(event, list, body);
  }
  if (typeof body.key !== "string" || !same(hash(body.key), list.keyHash)) return json(event, 403, { error: "this link can't edit the list" });
  switch (body.action) {
    case "open": return json(event, 200, await editorView(list));
    case "save": return save(event, list, body);
    case "delete": await removeList(list.id); return json(event, 200, { ok: true });
  }
  return json(event, 400, { error: "unknown action" });
}

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    return await route(event);
  } catch (e) {
    console.error("wishlists error", (e as Error).name, (e as Error).message);
    return json(event, 500, { error: "something went wrong. Try again in a minute" });
  }
};
