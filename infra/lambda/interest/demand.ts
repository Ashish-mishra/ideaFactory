import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import crypto from "node:crypto";

/**
 * Anonymous demand counts, shop applications and the owner's insights report.
 *
 *   POST /event     one brief, search or click. Adds to daily totals; no visitor record is stored.
 *   POST /partner   a shop asking to be listed
 *   GET  /insights  totals for the owner, behind a bearer token kept in SSM
 */
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ssm = new SSMClient({});
const sns = new SNSClient({});
const TABLE = process.env.INTEREST_TABLE!;
const ALERT_TOPIC_ARN = process.env.ALERT_TOPIC_ARN ?? "";
const TOKEN_PARAM = process.env.INSIGHTS_TOKEN_PARAM ?? "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "https://uniqueideas.in").split(",");
const STAT_DAYS = 400;
const WORD = /^[a-z0-9-]{1,60}$/;

function json(event: APIGatewayProxyEventV2, status: number, body: unknown): APIGatewayProxyResultV2 {
  const origin = event.headers?.origin ?? "";
  return {
    statusCode: status,
    headers: {
      "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      Vary: "Origin",
    },
    body: JSON.stringify(body),
  };
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, max);
const word = (v: unknown) => (typeof v === "string" && WORD.test(v) ? v : "");
/** India date, so a "day" matches the owner's day. */
const day = (offset = 0) => new Date(Date.now() + 5.5 * 3600_000 - offset * 86400_000).toISOString().slice(0, 10);

async function overLimit(event: APIGatewayProxyEventV2, bucket: string, max: number): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  const ip = crypto.createHash("sha256").update(event.requestContext.http.sourceIp + (process.env.IP_SALT ?? "")).digest("hex").slice(0, 16);
  const r = await ddb.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: { pk: `RATE#${bucket}#${ip}#${Math.floor(now / 60)}`, sk: "#" },
      UpdateExpression: "ADD hits :one SET #ttl = :ttl",
      ExpressionAttributeNames: { "#ttl": "ttl" },
      ExpressionAttributeValues: { ":one": 1, ":ttl": now + 180 },
      ReturnValues: "UPDATED_NEW",
    })
  );
  return Number(r.Attributes?.hits ?? 0) > max;
}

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
  if (ALERT_TOPIC_ARN) {
    try {
      await sns.send(
        new PublishCommand({
          TopicArn: ALERT_TOPIC_ARN,
          Subject: "New shop application",
          Message: `${shop} would like to be listed on uniqueideas.in.\n\nWebsite: ${host}\nEmail: ${email}\n\nWhat they sell:\n${sells}`,
        })
      );
    } catch (e) {
      console.error("partner alert error", (e as Error).message); // already stored
    }
  }
  return json(event, 200, { ok: true });
}

let cachedToken: { value: string; until: number } | undefined;
async function ownerToken(): Promise<string> {
  if (cachedToken && cachedToken.until > Date.now()) return cachedToken.value;
  const r = await ssm.send(new GetParameterCommand({ Name: TOKEN_PARAM, WithDecryption: true }));
  cachedToken = { value: r.Parameter?.Value ?? "", until: Date.now() + 5 * 60_000 };
  return cachedToken.value;
}

async function authorised(event: APIGatewayProxyEventV2): Promise<boolean> {
  const given = (event.headers?.authorization ?? "").replace(/^Bearer\s+/i, "");
  let expected = "";
  try { expected = await ownerToken(); } catch (e) { console.error("insights token not readable", (e as Error).message); }
  if (expected.length < 16 || !given) return false; // no token set up, or one too short to be safe
  const hash = (s: string) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(hash(given), hash(expected));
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
  for (const k of Object.keys(groups)) groups[k] = groups[k].sort((a, b) => b[1] - a[1]).slice(0, 200);
  const [suggestions, partners] = await Promise.all([latest("SUGGESTION"), latest("PARTNER")]);
  return json(event, 200, { days, groups, suggestions, partners });
}

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const method = event.requestContext.http.method;
  const path = event.rawPath;
  if (method === "GET" && path.endsWith("/insights")) return insights(event);
  if (method !== "POST") return json(event, 404, { error: "not found" });

  let body: Record<string, unknown>;
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body ?? "", "base64").toString("utf8") : event.body ?? "";
    body = raw.length < 4000 ? JSON.parse(raw) : null;
  } catch {
    return json(event, 400, { error: "invalid JSON" });
  }
  if (!body || typeof body !== "object") return json(event, 400, { error: "invalid JSON" });
  if (path.endsWith("/event")) return recordEvent(event, body);
  if (path.endsWith("/partner")) return savePartner(event, body);
  return json(event, 404, { error: "not found" });
};
