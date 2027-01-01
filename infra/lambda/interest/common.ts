import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import crypto from "node:crypto";

/** Shared by the demand and shop functions. */
export const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ssm = new SSMClient({});
const sns = new SNSClient({});
export const TABLE = process.env.INTEREST_TABLE!;
const ALERT_TOPIC_ARN = process.env.ALERT_TOPIC_ARN ?? "";
const TOKEN_PARAM = process.env.INSIGHTS_TOKEN_PARAM ?? "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "https://uniqueideas.in").split(",");
export const WORD = /^[a-z0-9-]{1,60}$/;

export function json(event: APIGatewayProxyEventV2, status: number, body: unknown): APIGatewayProxyResultV2 {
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

export const text = (v: unknown, max: number) => (typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, max);
export const word = (v: unknown) => (typeof v === "string" && WORD.test(v) ? v : "");
/** India date, so a "day" matches the owner's day. */
export const day = (offset = 0) => new Date(Date.now() + 5.5 * 3600_000 - offset * 86400_000).toISOString().slice(0, 10);

export async function overLimit(event: APIGatewayProxyEventV2, bucket: string, max: number): Promise<boolean> {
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

/** Emails the owner. A failed alert never fails the request, because the record is already stored. */
export async function alertOwner(subject: string, message: string) {
  if (!ALERT_TOPIC_ARN) return;
  try {
    await sns.send(new PublishCommand({ TopicArn: ALERT_TOPIC_ARN, Subject: subject, Message: message }));
  } catch (e) {
    console.error("alert error", (e as Error).message);
  }
}

export function parseBody(event: APIGatewayProxyEventV2, max = 4000): Record<string, unknown> | null {
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body ?? "", "base64").toString("utf8") : event.body ?? "";
    const body = raw.length < max ? JSON.parse(raw) : null;
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

let cachedToken: { value: string; until: number } | undefined;
async function ownerToken(): Promise<string> {
  if (cachedToken && cachedToken.until > Date.now()) return cachedToken.value;
  const r = await ssm.send(new GetParameterCommand({ Name: TOKEN_PARAM, WithDecryption: true }));
  cachedToken = { value: r.Parameter?.Value ?? "", until: Date.now() + 5 * 60_000 };
  return cachedToken.value;
}

export async function authorised(event: APIGatewayProxyEventV2): Promise<boolean> {
  const given = (event.headers?.authorization ?? "").replace(/^Bearer\s+/i, "");
  let expected = "";
  try { expected = await ownerToken(); } catch (e) { console.error("insights token not readable", (e as Error).message); }
  if (expected.length < 16 || !given) return false; // no token set up, or one too short to be safe
  const hash = (s: string) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(hash(given), hash(expected));
}
