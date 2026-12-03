type AuthUrlEnvironment = {
  BETTER_AUTH_URL?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  NODE_ENV?: string;
};

export function getAuthBaseUrl(env: AuthUrlEnvironment = process.env): string {
  const configuredUrl = env.BETTER_AUTH_URL?.trim() || env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configuredUrl) {
    throw new Error('Set BETTER_AUTH_URL to the application origin.');
  }

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch {
    throw new Error('The authentication base URL must be an absolute HTTP(S) origin.');
  }

  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error('The authentication base URL must be an HTTP(S) origin without a path.');
  }

  if (env.NODE_ENV === 'production' && url.protocol !== 'https:') {
    throw new Error('The authentication base URL must use HTTPS in production.');
  }

  return url.origin;
}
