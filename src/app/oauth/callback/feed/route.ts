import { NextResponse } from 'next/server';
import { issuerFor } from '@/lib/oauth/clients';
import { escapeHtml, htmlPage } from '@/lib/oauth/pages';
import { isAllowedUser } from '@/lib/oauth/tokens';
import { githubLogin } from '@/lib/oauth/github-login';
import {
  OWNER_COOKIE,
  OWNER_SESSION_SECONDS,
  signOwnerSession,
  verifyLoginState,
} from '@/lib/feed/owner';

// GitHub returns here from /feed/sources/sign-in; the owner gets a session
export async function GET(req: Request) {
  const issuer = issuerFor(req);
  const params = new URL(req.url).searchParams;
  const code = params.get('code');
  const state = params.get('state');
  if (!code || !state) {
    return htmlPage('Sign-in failed', '<h1>Sign-in failed</h1><p>GitHub did not return a code.</p>', 400);
  }

  let login: string;
  try {
    await verifyLoginState(state);
    login = await githubLogin(code, `${issuer}/oauth/callback/feed`);
  } catch (error) {
    return htmlPage(
      'Sign-in failed',
      `<h1>Sign-in failed</h1><p>${escapeHtml((error as Error).message)}</p>`,
      400
    );
  }

  if (!isAllowedUser(login)) {
    return htmlPage(
      'Not allowed',
      `<h1>Not allowed</h1><p>GitHub user <strong>${escapeHtml(login)}</strong> can't edit this feed.</p>`,
      403
    );
  }

  const response = NextResponse.redirect(`${issuer}/feed/sources`, 303);
  response.cookies.set(OWNER_COOKIE, await signOwnerSession(login), {
    httpOnly: true,
    secure: issuer.startsWith('https:'),
    sameSite: 'lax',
    path: '/',
    maxAge: OWNER_SESSION_SECONDS,
  });
  return response;
}
