import { INTEREST_API, SHOP_CLIENT_ID } from '@/lib/site';

/** Shop sign-in, handled by Amazon Cognito. Tokens last for the browser tab only. */
const URL_ = 'https://cognito-idp.ap-south-1.amazonaws.com/';
const KEY = 'ui_shop';

interface Tokens { access: string; refresh: string; until: number }
interface AuthResult { AccessToken: string; RefreshToken?: string; ExpiresIn: number }
interface AuthReply { AuthenticationResult?: AuthResult; ChallengeName?: string; Session?: string; ChallengeParameters?: Record<string, string> }

const messages: Record<string, string> = {
  NotAuthorizedException: 'That email and password don\'t match. If your invitation is more than 7 days old, ask us for a new one.',
  UserNotFoundException: 'That email and password don\'t match.',
  CodeMismatchException: 'That code isn\'t right. Check the latest email.',
  ExpiredCodeException: 'That code has expired. Ask for a new one.',
  InvalidPasswordException: 'Use at least 10 characters, with a letter and a number.',
  LimitExceededException: 'Too many tries. Wait a while, then try again.',
  TooManyRequestsException: 'Too many tries. Wait a minute, then try again.',
  PasswordResetRequiredException: 'You need to reset your password first.',
  InvalidParameterException: 'We can\'t reset this account yet. If you haven\'t signed in before, use the temporary password we emailed you.',
};

async function cognito<T>(action: string, body: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(URL_, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-amz-json-1.1', 'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}` },
      body: JSON.stringify({ ClientId: SHOP_CLIENT_ID, ...body }),
    });
  } catch {
    throw new Error('Could not connect. Check your connection and try again.');
  }
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(messages[String(d.__type ?? '').split('#').pop()!] ?? 'Something went wrong. Try again in a minute.');
  return d as T;
}

const read = (): Tokens | null => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
const save = (r: AuthResult, refresh = '') =>
  sessionStorage.setItem(KEY, JSON.stringify({ access: r.AccessToken, refresh: r.RefreshToken ?? refresh, until: Date.now() + (r.ExpiresIn - 60) * 1000 }));

export const signedIn = () => !!read();
const cleanEmail = (e: string) => e.trim().toLowerCase();

/** Resolves to null when signed in, or to a session token when a first password must be chosen. */
export async function signIn(email: string, password: string): Promise<{ session: string; user: string } | null> {
  const r = await cognito<AuthReply>('InitiateAuth', { AuthFlow: 'USER_PASSWORD_AUTH', AuthParameters: { USERNAME: cleanEmail(email), PASSWORD: password } });
  if (r.ChallengeName === 'NEW_PASSWORD_REQUIRED') return { session: r.Session!, user: r.ChallengeParameters?.USER_ID_FOR_SRP ?? cleanEmail(email) };
  if (!r.AuthenticationResult) throw new Error('This account needs a sign-in step we don\'t support. Contact us.');
  save(r.AuthenticationResult);
  return null;
}

export async function choosePassword(step: { session: string; user: string }, password: string) {
  const r = await cognito<AuthReply>('RespondToAuthChallenge', {
    ChallengeName: 'NEW_PASSWORD_REQUIRED', Session: step.session, ChallengeResponses: { USERNAME: step.user, NEW_PASSWORD: password },
  });
  if (!r.AuthenticationResult) throw new Error('Something went wrong. Sign in again.');
  save(r.AuthenticationResult);
}

export const sendReset = (email: string) => cognito('ForgotPassword', { Username: cleanEmail(email) });
export const finishReset = (email: string, code: string, password: string) =>
  cognito('ConfirmForgotPassword', { Username: cleanEmail(email), ConfirmationCode: code.trim(), Password: password });

export function signOut() {
  const t = read();
  sessionStorage.removeItem(KEY);
  if (t?.refresh) cognito('RevokeToken', { Token: t.refresh }).catch(() => { /* it expires within a day anyway */ });
}

export class SignedOut extends Error {}

let refreshing: Promise<void> | undefined;
async function token(): Promise<string> {
  const t = read();
  if (!t) throw new SignedOut('Sign in to continue.');
  if (t.until > Date.now()) return t.access;
  refreshing ??= cognito<AuthReply>('InitiateAuth', { AuthFlow: 'REFRESH_TOKEN_AUTH', AuthParameters: { REFRESH_TOKEN: t.refresh } })
    .then((r) => save(r.AuthenticationResult!, t.refresh))
    .finally(() => { refreshing = undefined; });
  try { await refreshing; } catch { sessionStorage.removeItem(KEY); throw new SignedOut('You were signed out. Sign in again.'); }
  return read()!.access;
}

export async function shopApi<T>(path: string, body?: object): Promise<T> {
  const auth = await token();
  let res: Response;
  try {
    res = await fetch(`${INTEREST_API}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${auth}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('Could not connect. Check your connection and try again.');
  }
  if (res.status === 401) { sessionStorage.removeItem(KEY); throw new SignedOut('You were signed out. Sign in again.'); }
  const d = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = String(d.error ?? 'something went wrong. Try again in a minute');
    throw new Error(`${e[0].toUpperCase()}${e.slice(1)}.`);
  }
  return d as T;
}
