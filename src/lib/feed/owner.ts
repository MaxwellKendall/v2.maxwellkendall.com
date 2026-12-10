// Sign-in for /feed/sources: GitHub confirms who you are, and only the site
// owner (ALLOWED_GITHUB_LOGIN) gets a session cookie. Tokens are JWTs signed
// with the same secret as the MCP OAuth server.
import { cookies } from 'next/headers';
import { isAllowedUser, sign, verify } from '../oauth/tokens';
import { SITE_URL } from '../site';

const ISSUER = `${SITE_URL}/feed`;
const LOGIN_TTL = '10m';
export const OWNER_COOKIE = 'feed-owner';
export const OWNER_SESSION_SECONDS = 30 * 24 * 60 * 60;

export const signLoginState = () => sign('feed-login', {}, ISSUER, LOGIN_TTL);
export const verifyLoginState = (state: string) => verify('feed-login', state, ISSUER);

export const signOwnerSession = (login: string) =>
  sign('feed-owner', { sub: login }, ISSUER, `${OWNER_SESSION_SECONDS}s`);

// The signed-in owner's GitHub login, or null. A missing, expired or forged
// cookie all mean "signed out": the page then offers sign-in again.
export async function currentOwner(): Promise<string | null> {
  const token = (await cookies()).get(OWNER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { sub } = await verify<{ sub: string }>('feed-owner', token, ISSUER);
    return isAllowedUser(sub) ? sub : null;
  } catch {
    return null;
  }
}

export async function requireOwner() {
  const owner = await currentOwner();
  if (!owner) throw new Error('Sign in as the site owner to change feed sources');
  return owner;
}
