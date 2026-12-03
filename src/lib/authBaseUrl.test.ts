import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAuthBaseUrl } from './authBaseUrl.ts';

test('the auth URL comes from BETTER_AUTH_URL and is normalized to an origin', () => {
  assert.equal(
    getAuthBaseUrl({
      BETTER_AUTH_URL: 'https://preview.example.invalid/',
      NEXT_PUBLIC_SITE_URL: 'https://legacy.example.invalid',
      NODE_ENV: 'production',
    }),
    'https://preview.example.invalid'
  );
});

test('the current site URL remains a fallback during the migration', () => {
  assert.equal(
    getAuthBaseUrl({ NEXT_PUBLIC_SITE_URL: 'https://legacy.example.invalid/' }),
    'https://legacy.example.invalid'
  );
});

test('local development may use HTTP but production must use HTTPS', () => {
  assert.equal(getAuthBaseUrl({ BETTER_AUTH_URL: 'http://localhost:3000' }), 'http://localhost:3000');
  assert.throws(
    () => getAuthBaseUrl({ BETTER_AUTH_URL: 'http://localhost:3000', NODE_ENV: 'production' }),
    /must use HTTPS/
  );
});

test('missing or non-origin values fail explicitly', () => {
  assert.throws(() => getAuthBaseUrl({}), /Set BETTER_AUTH_URL/);
  assert.throws(
    () => getAuthBaseUrl({ BETTER_AUTH_URL: 'https://preview.example.invalid/auth' }),
    /without a path/
  );
});
