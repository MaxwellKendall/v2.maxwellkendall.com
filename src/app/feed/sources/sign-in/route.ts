import { issuerFor } from '@/lib/oauth/clients';
import { signLoginState } from '@/lib/feed/owner';
import { readEnv } from '@/lib/env';

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';

// Sends you to GitHub; it returns to /oauth/callback/feed, a subpath of the
// GitHub OAuth app's registered callback, so the same app serves both flows
export async function GET(req: Request) {
  const clientId = readEnv('GITHUB_OAUTH_CLIENT_ID');
  if (!clientId) {
    return new Response('GitHub sign-in is not configured', { status: 500 });
  }
  const github = new URL(GITHUB_AUTHORIZE_URL);
  github.searchParams.set('client_id', clientId);
  github.searchParams.set('redirect_uri', `${issuerFor(req)}/oauth/callback/feed`);
  github.searchParams.set('state', await signLoginState());
  github.searchParams.set('allow_signup', 'false');
  return Response.redirect(github.toString(), 302);
}
