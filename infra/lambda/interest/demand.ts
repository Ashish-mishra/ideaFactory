import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import crypto from "node:crypto";
import { TABLE, alertOwner, authorised, day, ddb, json, overLimit, parseBody, text, word } from "./common";
import { addPoint, popular, refFor } from "./popular";

/**
 * Anonymous demand counts, shop applications and the owner's insights report.
 *
 *   POST /event     one brief, search or click. Adds to daily totals; no visitor record is stored.
 *   POST /partner   a shop asking to be listed
 *   GET  /popular   the order of popular gifts, by person and occasion
 *   GET  /insights  totals for the owner, behind a bearer token kept in SSM
 */
const STAT_DAYS = 400;

/** Search text can contain anything, so drop emails, links and long numbers before counting it. */
export function cleanQuery(raw: unknown): string {
  return text(raw, 200)
    .toLowerCase()
    .replace(/\S*@\S*|https?:\S*|www\.\S*/g, " ")
    .replace(/\+?\d[\d\s-]{4,}\d/g, " ")
    .replace(/[^\p{L}\p{N}\p{M}₹ '-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

/** Turns one event into the totals it adds to. An empty list means the event was not valid. */
export function countersFor(e: Record<string, unknown>): string[] {
  const none = Number(e.matches) === 0;
  const who = word(e.for);
  const occasion = word(e.occasion);
  if (e.type === "brief") {
    const brief = [who, occasion, word(e.budget), word(e.when)].join("|");
    const likes = [...new Set(Array.isArray(e.likes) ? e.likes.map(word).filter(Boolean) : [])].slice(0, 12);
    if (brief === "|||" && !likes.length) return [];
    return ["total#brief", `brief#${brief}`, ...(none ? [`unmet#${brief}`] : []), ...likes.map((l) => `like#${l}`)];
  }
  if (e.type === "search") {
    const q = cleanQuery(e.q);
    return q.length < 2 ? [] : ["total#search", `search#${q}`, ...(none ? [`nores#${q}`] : [])];
  }
  if (e.type === "click") {
    const shop = word(e.shop);
    const item = word(e.item);
    if (!shop || !item) return [];
    const page = typeof e.page === "string" && /^\/[a-z0-9/-]{0,100}$/.test(e.page) ? e.page : "/";
    return ["total#click", `click#${shop}|${item}`, `page#${page}`, ...(who || occasion ? [`clickfor#${shop}|${who}|${occasion}`] : [])];
  }
  return [];
}

async function recordEvent(event: APIGatewayProxyEventV2, body: Record<string, unknown>) {
  const counters = countersFor(body);
  if (!counters.length) return json(event, 400, { error: "bad event" });
  if (await overLimit(event, "EVENT", 40)) return json(event, 429, { error: "too many requests" });
  const ref = body.type === "click" ? refFor(word(body.shop), word(body.item)) : "";
  if (ref) await addPoint(event, ref, body.for, body.occasion);
  const ttl = Math.floor(Date.now() / 1000) + STAT_DAYS * 86400;
  await Promise.all(
    counters.map((sk) =>
      ddb.send(
        new UpdateCommand({
          TableName: TABLE,
          Key: { pk: `STAT#${day()}`, sk },
          UpdateExpression: "ADD n :one SET #ttl = :ttl",
          ExpressionAttributeNames: { "#ttl": "ttl" },
          ExpressionAttributeValues: { ":one": 1, ":ttl": ttl },
        })
      )
    )
  );
  return json(event, 200, { ok: true });
}

async function savePartner(event: APIGatewayProxyEventV2, body: Record<string, unknown>) {
  const shop = text(body.shop, 80);
  const website = text(body.website, 200);
  const email = text(body.email, 120);
  const sells = text(body.sells, 600);
  if (shop.length < 2) return json(event, 400, { error: "enter your shop's name" });
  let host = "";
  try {
    const u = new URL(/^https?:\/\//i.test(website) ? website : `https://${website}`);
    if (u.hostname.includes(".")) host = u.origin + u.pathname;
  } catch { /* handled below */ }
  if (!host) return json(event, 400, { error: "enter a full website address, such as myshop.in" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(event, 400, { error: "enter a valid email address" });
  if (sells.length < 20) return json(event, 400, { error: "tell us a little more about what you sell" });
  if (body.consent !== true) return json(event, 400, { error: "consent required" });
  if (await overLimit(event, "PARTNER", 3)) return json(event, 429, { error: "too many requests" });

  const createdAt = new Date().toISOString();
  await ddb.send(
    new PutCommand({ TableName: TABLE, Item: { pk: "PARTNER", sk: `${createdAt}#${crypto.randomUUID()}`, shop, website: host, email, sells, createdAt } })
  );
  await alertOwner("New shop application", `${shop} would like to be listed on uniqueideas.in.\n\nWebsite: ${host}\nEmail: ${email}\n\nWhat they sell:\n${sells}\n\nReview it at https://uniqueideas.in/insights/`);
  return json(event, 200, { ok: true });
}

async function latest(pk: string) {
  const r = await ddb.send(
    new QueryCommand({ TableName: TABLE, KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": pk }, ScanIndexForward: false, Limit: 100 })
  );
  return (r.Items ?? []).map(({ pk: _pk, sk: _sk, ...rest }) => rest);
}

async function insights(event: APIGatewayProxyEventV2) {
  if (await overLimit(event, "INSIGHTS", 15)) return json(event, 429, { error: "too many requests" });
  if (!(await authorised(event))) return json(event, 401, { error: "wrong access key" });
  const days = Math.min(90, Math.max(1, Math.floor(Number(event.queryStringParameters?.days)) || 30));

  const totals: Record<string, number> = {};
  await Promise.all(
    Array.from({ length: days }, async (_, i) => {
      let start: Record<string, unknown> | undefined;
      do {
        const r = await ddb.send(
          new QueryCommand({ TableName: TABLE, KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": `STAT#${day(i)}` }, ExclusiveStartKey: start })
        );
        for (const it of r.Items ?? []) totals[it.sk as string] = (totals[it.sk as string] ?? 0) + Number(it.n ?? 0);
        start = r.LastEvaluatedKey;
      } while (start);
    })
  );

  const groups: Record<string, [string, number][]> = {};
  for (const [sk, n] of Object.entries(totals)) {
    const cut = sk.indexOf("#");
    (groups[sk.slice(0, cut)] ??= []).push([sk.slice(cut + 1), n]);
  }
  delete groups.pop; // shown on /popular/ instead
  for (const k of Object.keys(groups)) groups[k] = groups[k].sort((a, b) => b[1] - a[1]).slice(0, 200);
  const suggestions = await latest("SUGGESTION");
  return json(event, 200, { days, groups, suggestions });
}

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const method = event.requestContext.http.method;
  const path = event.rawPath;
  if (method === "GET" && path.endsWith("/insights")) return insights(event);
  if (method === "GET" && path.endsWith("/popular")) return popular(event);
  if (method !== "POST") return json(event, 404, { error: "not found" });

  const body = parseBody(event);
  if (!body) return json(event, 400, { error: "invalid JSON" });
  if (path.endsWith("/event")) return recordEvent(event, body);
  if (path.endsWith("/partner")) return savePartner(event, body);
  return json(event, 404, { error: "not found" });
};
