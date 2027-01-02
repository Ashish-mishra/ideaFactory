import type { APIGatewayProxyEventV2, APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from "aws-lambda";
import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import { DeleteCommand, GetCommand, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import crypto from "node:crypto";
import { TABLE, WORD, alertOwner, authorised, day, ddb, json, overLimit, parseBody, text } from "./common";

/**
 * Shop accounts.
 *
 *   GET  /listings             approved gifts from active shops (public)
 *   GET  /shop/me              the signed-in shop, its gifts and its numbers
 *   POST /shop/listing         add or change a gift; changes wait for approval
 *   POST /shop/listing/delete
 *   GET  /owner/shops          applications, shops and gifts (owner key)
 *   POST /owner/shops          approve, decline, pause, resume, remove... (owner key)
 *
 * Records: PARTNER/<application>, SHOP/<shopId>, SHOPUSER/<cognito sub>, LISTING/<shopId>#<id>.
 * A listing keeps the shop's latest `draft` and the `live` copy the owner last approved,
 * so an edit never changes the site until it has been checked.
 */
const cognito = new CognitoIdentityProviderClient({});
const POOL = process.env.USER_POOL_ID!;
const MAX_LISTINGS = 50;
/** Names used by the shops in portal/data/merchants.ts. */
const RESERVED = new Set(["createmygift", "boxtales", "amazon", "flipkart", "etsy", "maps"]);

interface Fields { name: string; why: string; url: string; price: number; days: number; people: string[]; occasions: string[]; likes: string[] }
interface Listing { pk: string; sk: string; shop: string; id: string; draft: Fields; live?: Fields; status: "pending" | "approved" | "rejected"; note?: string; rev: string; updatedAt: string }
interface Shop { pk: string; sk: string; id: string; name: string; website: string; about: string; email: string; sub?: string; active: boolean; createdAt: string }

async function all<T>(pk: string, prefix = ""): Promise<T[]> {
  const out: T[] = [];
  let start: Record<string, unknown> | undefined;
  do {
    const r = await ddb.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: prefix ? "pk = :p AND begins_with(sk, :s)" : "pk = :p",
        ExpressionAttributeValues: { ":p": pk, ...(prefix ? { ":s": prefix } : {}) },
        ExclusiveStartKey: start,
      })
    );
    out.push(...((r.Items ?? []) as T[]));
    start = r.LastEvaluatedKey;
  } while (start);
  return out;
}
const get = async <T>(pk: string, sk: string) => (await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk, sk } }))).Item as T | undefined;
const del = (pk: string, sk: string) => ddb.send(new DeleteCommand({ TableName: TABLE, Key: { pk, sk } }));
const failed = (e: unknown, name: string) => (e as Error).name === name;

/** The gift page must be on the shop's own site, so an approved shop can't send people elsewhere. */
export function onShopSite(raw: unknown, website: string): string {
  try {
    const url = new URL(text(raw, 500));
    const host = url.hostname.replace(/^www\./, "");
    const home = new URL(website).hostname.replace(/^www\./, "");
    const ok = url.protocol === "https:" && !url.username && !url.password && !url.port && (host === home || host.endsWith(`.${home}`));
    return ok ? url.href : "";
  } catch {
    return "";
  }
}

export function checkFields(b: Record<string, unknown>, website: string): Fields | string {
  const tags = (v: unknown, max: number) => [...new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && WORD.test(x)) : [])].slice(0, max);
  const f: Fields = {
    name: text(b.name, 80), why: text(b.why, 220), url: onShopSite(b.url, website),
    price: Math.round(Number(b.price)), days: Math.round(Number(b.days)),
    people: tags(b.people, 12), occasions: tags(b.occasions, 12), likes: tags(b.likes, 12),
  };
  if (f.name.length < 3) return "enter the gift's name";
  if (f.why.length < 20) return "say why it makes a good gift, in at least 20 characters";
  if (!f.url) return `use a full https link to a page on ${new URL(website).hostname}`;
  if (!(f.price >= 1 && f.price <= 1000000)) return "enter a price in rupees";
  if (!(f.days >= 1 && f.days <= 90)) return "enter delivery time as a number of days, from 1 to 90";
  if (!f.people.length) return "choose at least one person it suits";
  return f;
}

/* ---------- Public ---------- */

async function publicListings(event: APIGatewayProxyEventV2) {
  const [shops, listings] = await Promise.all([all<Shop>("SHOP"), all<Listing>("LISTING")]);
  const active = new Map(shops.filter((s) => s.active).map((s) => [s.id, s]));
  const res = json(event, 200, {
    shops: [...active.values()].map(({ id, name, website, about }) => ({ id, name, website, about })),
    listings: listings.filter((l) => l.live && active.has(l.shop)).map((l) => ({ id: l.id, shop: l.shop, ...l.live })),
  }) as { headers: Record<string, string> };
  res.headers["Cache-Control"] = "public, max-age=300";
  return res;
}

/* ---------- Signed-in shop ---------- */

async function currentShop(event: APIGatewayProxyEventV2): Promise<Shop | undefined> {
  // API Gateway has already checked the token's signature, expiry and audience
  const claims = (event as APIGatewayProxyEventV2WithJWTAuthorizer).requestContext.authorizer?.jwt?.claims;
  const sub = claims?.token_use === "access" && typeof claims.sub === "string" ? claims.sub : "";
  const user = sub ? await get<{ shop: string }>("SHOPUSER", sub) : undefined;
  return user ? get<Shop>("SHOP", user.shop) : undefined;
}

async function shopStats(shop: string, days: number) {
  const clicks: Record<string, number> = {};
  const buyers: Record<string, number> = {};
  const byDay: [string, number][] = [];
  await Promise.all(
    Array.from({ length: days }, async (_, i) => {
      const pk = `STAT#${day(i)}`;
      const add = (to: Record<string, number>, rows: { sk: string; n: number }[], cut: number) =>
        rows.forEach((r) => { const k = r.sk.slice(cut); to[k] = (to[k] ?? 0) + Number(r.n); });
      const [c, b] = await Promise.all([
        all<{ sk: string; n: number }>(pk, `click#${shop}|`),
        all<{ sk: string; n: number }>(pk, `clickfor#${shop}|`),
      ]);
      add(clicks, c, `click#${shop}|`.length);
      add(buyers, b, `clickfor#${shop}|`.length);
      byDay.push([day(i), c.reduce((t, r) => t + Number(r.n), 0)]);
    })
  );
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 100);
  return { days, clicks: top(clicks), buyers: top(buyers), byDay: byDay.sort(([a], [b]) => a.localeCompare(b)) };
}

const shopView = ({ id, draft, live, status, note, updatedAt }: Listing) => ({ id, ...draft, isLive: !!live, status, note, updatedAt });

async function shopMe(event: APIGatewayProxyEventV2, shop: Shop) {
  const days = Number(event.queryStringParameters?.days) === 90 ? 90 : 30;
  const [listings, stats] = await Promise.all([all<Listing>("LISTING", `${shop.id}#`), shopStats(shop.id, days)]);
  const { id, name, website, about, email, active } = shop;
  return json(event, 200, { shop: { id, name, website, about, email, active }, listings: listings.map(shopView), stats });
}

async function saveListing(event: APIGatewayProxyEventV2, shop: Shop, body: Record<string, unknown>) {
  const fields = checkFields(body, shop.website);
  if (typeof fields === "string") return json(event, 400, { error: fields });
  const given = body.id === undefined ? "" : String(body.id);
  const old = given && WORD.test(given) ? await get<Listing>("LISTING", `${shop.id}#${given}`) : undefined;
  if (given && !old) return json(event, 404, { error: "that gift no longer exists" });
  if (!old && (await all<Listing>("LISTING", `${shop.id}#`)).length >= MAX_LISTINGS) return json(event, 400, { error: `you can list up to ${MAX_LISTINGS} gifts` });
  const id = old?.id ?? crypto.randomBytes(6).toString("hex");
  const item: Listing = {
    pk: "LISTING", sk: `${shop.id}#${id}`, shop: shop.id, id, draft: fields, ...(old?.live ? { live: old.live } : {}),
    status: "pending", rev: crypto.randomUUID(), updatedAt: new Date().toISOString(),
  };
  await ddb.send(new PutCommand({ TableName: TABLE, Item: item }));
  // one alert per batch of edits, not one per save
  if (old?.status !== "pending") await alertOwner("Gift to approve", `${shop.name} sent "${fields.name}" for approval.\n\nReview it at https://uniqueideas.in/insights/`);
  return json(event, 200, { listing: shopView(item) });
}

/* ---------- Owner ---------- */

const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

async function invite(email: string, resend = false): Promise<string> {
  const r = await cognito.send(
    new AdminCreateUserCommand({
      UserPoolId: POOL, Username: email, DesiredDeliveryMediums: ["EMAIL"],
      ...(resend ? { MessageAction: "RESEND" as const } : { UserAttributes: [{ Name: "email", Value: email }, { Name: "email_verified", Value: "true" }] }),
    })
  );
  return r.User?.Attributes?.find((a) => a.Name === "sub")?.Value ?? "";
}

async function approveShop(event: APIGatewayProxyEventV2, body: Record<string, unknown>) {
  const sk = text(body.id, 120);
  const app = await get<{ shop: string; website: string; email: string; sells: string }>("PARTNER", sk);
  if (!app) return json(event, 404, { error: "that application no longer exists" });
  const name = text(body.name, 80) || app.shop;
  const about = text(body.about, 200);
  if (about.length < 10) return json(event, 400, { error: "write a short public description of the shop" });
  const base = slug(name) || "shop";
  const email = app.email.toLowerCase();

  // claim a free id
  let shop: Shop | undefined;
  for (let n = 1; n <= 20 && !shop; n++) {
    const id = n === 1 ? base : `${base}-${n}`;
    if (RESERVED.has(id)) continue;
    const item: Shop = { pk: "SHOP", sk: id, id, name, website: new URL(app.website).origin, about, email, active: true, createdAt: new Date().toISOString() };
    try {
      await ddb.send(new PutCommand({ TableName: TABLE, Item: item, ConditionExpression: "attribute_not_exists(pk)" }));
      shop = item;
    } catch (e) {
      if (!failed(e, "ConditionalCheckFailedException")) throw e;
    }
  }
  if (!shop) return json(event, 409, { error: "too many shops have that name, so use a different one" });

  try {
    const sub = await invite(email);
    if (!sub) throw new Error("no user id returned");
    await ddb.send(new PutCommand({ TableName: TABLE, Item: { pk: "SHOPUSER", sk: sub, shop: shop.id } }));
    await ddb.send(new PutCommand({ TableName: TABLE, Item: { ...shop, sub } }));
  } catch (e) {
    await del("SHOP", shop.id);
    if (failed(e, "UsernameExistsException")) return json(event, 409, { error: "that email address already has a shop account" });
    // the user can exist even though the email failed, which would block approving this shop again
    await cognito.send(new AdminDeleteUserCommand({ UserPoolId: POOL, Username: email })).catch(() => undefined);
    console.error("invite error", (e as Error).name, (e as Error).message);
    return json(event, 502, { error: "the invitation could not be sent, so the shop was not added" });
  }
  await del("PARTNER", sk);
  return json(event, 200, { ok: true });
}

async function reviewListing(event: APIGatewayProxyEventV2, body: Record<string, unknown>, approve: boolean) {
  const key = { pk: "LISTING", sk: text(body.id, 120) };
  const item = await get<Listing>(key.pk, key.sk);
  if (!item) return json(event, 404, { error: "that gift no longer exists" });
  const note = text(body.note, 300);
  if (!approve && note.length < 5) return json(event, 400, { error: "tell the shop what to change" });
  try {
    // `rev` makes sure what goes live is what the owner was looking at
    await ddb.send(
      new UpdateCommand({
        TableName: TABLE, Key: key,
        ConditionExpression: "rev = :rev",
        UpdateExpression: approve ? "SET #s = :s, live = draft REMOVE note" : "SET #s = :s, note = :n",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":rev": text(body.rev, 60), ":s": approve ? "approved" : "rejected", ...(approve ? {} : { ":n": note }) },
      })
    );
  } catch (e) {
    if (failed(e, "ConditionalCheckFailedException")) return json(event, 409, { error: "the shop changed this gift while you were reading it, so check it again" });
    throw e;
  }
  return json(event, 200, { ok: true });
}

async function ownerAction(event: APIGatewayProxyEventV2, body: Record<string, unknown>) {
  const id = text(body.id, 120);
  switch (body.action) {
    case "approve-shop": return approveShop(event, body);
    case "decline-shop": await del("PARTNER", id); return json(event, 200, { ok: true });
    case "approve-listing": return reviewListing(event, body, true);
    case "reject-listing": return reviewListing(event, body, false);
  }
  const shop = await get<Shop>("SHOP", id);
  if (!shop) return json(event, 404, { error: "that shop no longer exists" });
  switch (body.action) {
    case "pause-shop":
    case "resume-shop":
      await ddb.send(
        new UpdateCommand({
          TableName: TABLE, Key: { pk: "SHOP", sk: id }, ConditionExpression: "attribute_exists(pk)",
          UpdateExpression: "SET active = :a", ExpressionAttributeValues: { ":a": body.action === "resume-shop" },
        })
      );
      return json(event, 200, { ok: true });
    case "resend-invite":
      try {
        await invite(shop.email, true);
      } catch (e) {
        if (failed(e, "UnsupportedUserStateException")) return json(event, 409, { error: "this shop has already signed in. They can use Forgot password" });
        throw e;
      }
      return json(event, 200, { ok: true });
    case "remove-shop": {
      // take it off the site first, then close the account, then delete the rest
      await ddb.send(new UpdateCommand({ TableName: TABLE, Key: { pk: "SHOP", sk: id }, UpdateExpression: "SET active = :a", ExpressionAttributeValues: { ":a": false } }));
      try {
        await cognito.send(new AdminDeleteUserCommand({ UserPoolId: POOL, Username: shop.email }));
      } catch (e) {
        if (!failed(e, "UserNotFoundException")) throw e;
      }
      if (shop.sub) await del("SHOPUSER", shop.sub);
      for (const l of await all<Listing>("LISTING", `${id}#`)) await del("LISTING", l.sk);
      await del("SHOP", id);
      return json(event, 200, { ok: true });
    }
  }
  return json(event, 400, { error: "unknown action" });
}

async function ownerView(event: APIGatewayProxyEventV2) {
  const [applications, shops, listings] = await Promise.all([all<Record<string, unknown>>("PARTNER"), all<Shop>("SHOP"), all<Listing>("LISTING")]);
  return json(event, 200, {
    applications: applications.map(({ pk: _pk, sk, ...a }) => ({ id: sk, ...a })),
    shops: shops.map(({ pk: _pk, sk: _sk, sub: _sub, ...s }) => s),
    listings: listings.map(({ pk: _pk, sk, id, ...l }) => ({ ...l, item: id, id: sk })),
  });
}

/* ---------- Routes ---------- */

async function route(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const method = event.requestContext.http.method;
  const path = event.rawPath.replace(/\/$/, "");
  const post = method === "POST";
  const body = post ? parseBody(event) : {};
  if (!body) return json(event, 400, { error: "invalid JSON" });

  if (path === "/listings" && !post) return publicListings(event);

  if (path === "/owner/shops") {
    if (await overLimit(event, "OWNER", 60)) return json(event, 429, { error: "too many requests" });
    if (!(await authorised(event))) return json(event, 401, { error: "wrong access key" });
    return post ? ownerAction(event, body) : ownerView(event);
  }

  if (path.startsWith("/shop/")) {
    if (await overLimit(event, "SHOP", 60)) return json(event, 429, { error: "too many requests" });
    const shop = await currentShop(event);
    if (!shop) return json(event, 403, { error: "this sign-in is not linked to a shop" });
    if (path === "/shop/me" && !post) return shopMe(event, shop);
    if (path === "/shop/listing" && post) return saveListing(event, shop, body);
    if (path === "/shop/listing/delete" && post) {
      const id = text(body.id, 60);
      if (!WORD.test(id)) return json(event, 400, { error: "unknown gift" });
      await del("LISTING", `${shop.id}#${id}`);
      return json(event, 200, { ok: true });
    }
  }
  return json(event, 404, { error: "not found" });
}

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    return await route(event);
  } catch (e) {
    console.error("shops error", (e as Error).name, (e as Error).message);
    return json(event, 500, { error: "something went wrong. Try again in a minute" });
  }
};
