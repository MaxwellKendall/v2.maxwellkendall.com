// Trades a GitHub OAuth code for the login of the GitHub user who signed in
import { readEnv } from '../env';

const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

export async function githubLogin(code: string, redirectUri: string) {
  const tokenRes = await fetch(GITHUB_TOKEN_URL, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: readEnv('GITHUB_OAUTH_CLIENT_ID'),
      client_secret: readEnv('GITHUB_OAUTH_CLIENT_SECRET'),
      code,
      redirect_uri: redirectUri,
    }),
  });
  const { access_token: accessToken } = await tokenRes.json();
  if (!accessToken) throw new Error('GitHub did not return an access token');

  const userRes = await fetch(GITHUB_USER_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (!userRes.ok) throw new Error('Could not read the GitHub user');
  const { login } = (await userRes.json()) as { login: string };
  return login;
}
