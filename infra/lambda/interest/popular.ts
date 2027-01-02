import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import crypto from "node:crypto";
import { TABLE, day, ddb, json, word } from "./common";

/**
 * Popular gifts. A gift gets one point when somebody presses a link to buy it or puts it on a
 * wishlist, at most once per person, per gift, per day. Totals are kept as
 * STAT#<day> / pop#<gift>|<person>|<occasion>, and only the order is ever published.
 */
const DAYS = 30;
/** A gift needs this many points in a list before it is ranked there. Keep in step with the text on /popular/. */
const MIN_POINTS = 5;
const OWN_SHOPS = new Set(["createmygift", "boxtales"]);
const GENERAL_SHOPS = new Set(["amazon", "flipkart", "etsy", "maps"]);

/** The site-wide id of a clicked gift (see portal/lib/giftRefs.ts), or "" if it isn't one we rank. */
export function refFor(shop: string, item: string): string {
  if (!shop || !item || shop === "other" || item === "own-words") return "";
  if (OWN_SHOPS.has(shop)) return `p:${item}`;
  return GENERAL_SHOPS.has(shop) ? `g:${item}` : `l:${shop}/${item}`;
}

export async function addPoint(event: APIGatewayProxyEventV2, ref: string, who: unknown, occasion: unknown) {
  const now = Math.floor(Date.now() / 1000);
  const person = crypto.createHash("sha256").update(`${event.requestContext.http.sourceIp}${process.env.IP_SALT ?? ""}${ref}`).digest("hex").slice(0, 24);
  try {
    await ddb.send(
      new PutCommand({ TableName: TABLE, Item: { pk: `SEEN#${day()}#${person}`, sk: "#", ttl: now + 86400 }, ConditionExpression: "attribute_not_exists(pk)" })
    );
  } catch (e) {
    if ((e as Error).name === "ConditionalCheckFailedException") return; // already counted today
    throw e;
  }
  await ddb.send(
    new UpdateCommand({
      TableName: TABLE, Key: { pk: `STAT#${day()}`, sk: `pop#${ref}|${word(who)}|${word(occasion)}` },
      UpdateExpression: "ADD n :one SET #ttl = :ttl", ExpressionAttributeNames: { "#ttl": "ttl" }, ExpressionAttributeValues: { ":one": 1, ":ttl": now + 400 * 86400 },
    })
  );
}

type Points = Record<string, number>;
const ranked = (p: Points) => Object.entries(p).filter(([, n]) => n >= MIN_POINTS).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 60).map(([ref]) => ref);

let cached: { body: unknown; until: number } | undefined;
export async function popular(event: APIGatewayProxyEventV2) {
  if (!cached || cached.until < Date.now()) {
    const all: Points = {};
    const groups: Record<string, Points> = {};
    await Promise.all(
      Array.from({ length: DAYS }, async (_, i) => {
        let start: Record<string, unknown> | undefined;
        do {
          const r = await ddb.send(
            new QueryCommand({ TableName: TABLE, KeyConditionExpression: "pk = :p AND begins_with(sk, :s)", ExpressionAttributeValues: { ":p": `STAT#${day(i)}`, ":s": "pop#" }, ExclusiveStartKey: start })
          );
          for (const row of r.Items ?? []) {
            const [ref, who, occasion] = String(row.sk).slice("pop#".length).split("|");
            const n = Number(row.n ?? 0);
            all[ref] = (all[ref] ?? 0) + n;
            for (const g of [who, occasion]) if (g) (groups[g] ??= {})[ref] = (groups[g][ref] ?? 0) + n;
          }
          start = r.LastEvaluatedKey;
        } while (start);
      })
    );
    const lists = Object.fromEntries(Object.entries(groups).map(([k, p]) => [k, ranked(p)] as const).filter(([, l]) => l.length));
    cached = { body: { days: DAYS, all: ranked(all), groups: lists }, until: Date.now() + Number(process.env.POPULAR_CACHE_MS ?? 15 * 60_000) };
  }
  const res = json(event, 200, cached.body) as { headers: Record<string, string> };
  res.headers["Cache-Control"] = "public, max-age=900";
  return res;
}
