import './helpers/env.js';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SERVER = fileURLToPath(new URL('..', import.meta.url));
const SECRET = 's'.repeat(40);

// Runs a piece of code with its own environment, as a fresh process would start.
function run(code, variables) {
  const { NODE_ENV, MONGODB_URI, JWT_SECRET, BCRYPT_ROUNDS, CLIENT_ORIGINS, ...base } = process.env;
  const env = { ...base, NODE_ENV, MONGODB_URI, JWT_SECRET, BCRYPT_ROUNDS, CLIENT_ORIGINS, ...variables };
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: SERVER, env, encoding: 'utf8' });
  return result.stdout + result.stderr;
}

describe('Settings', () => {
  const load = (variables) => run("await import('./src/config/env.js'); console.log('accepted')", variables);

  test('unsafe or mistyped ones stop the server from starting, without showing secrets', () => {
    const refused = {
      JWT_SECRET: ['short', /JWT_SECRET must be at least 32/],
      JWT_EXPIRES_IN: ['30d', /at most 7d/],
      CLIENT_ORIGINS: ['https://app.example.org/login', /must look like/],
      ORIGIN_SECRET: ['short', /ORIGIN_SECRET must be at least 32/],
      MONGODB_URI: ['', /MONGODB_URI is required/],
    };
    for (const [name, [value, message]] of Object.entries(refused)) {
      const output = load({ [name]: value });
      assert.match(output, message);
      assert.doesNotMatch(output, /accepted/);
    }
    assert.match(load({ CLIENT_ORIGINS: '*' }), /must look like/);
    assert.match(load({ JWT_EXPIRES_IN: '0h' }), /at most 7d/);
    assert.match(load({ JWT_EXPIRES_IN: '12h' }), /accepted/);
  });

  test('production needs https origins', () => {
    const production = { NODE_ENV: 'production', BCRYPT_ROUNDS: '12', JWT_SECRET: SECRET };
    assert.match(load({ ...production, CLIENT_ORIGINS: 'http://app.example.org' }), /must use https/);
    assert.match(load({ ...production, CLIENT_ORIGINS: 'https://app.example.org' }), /accepted/);
  });

  test('with an origin secret, only the website’s proxy is answered', () => {
    const output = run(
      `const app = (await import('./src/app.js')).default;
       const server = app.listen(0, async () => {
         const ask = async (path, headers) => (await fetch('http://127.0.0.1:' + server.address().port + path, { headers })).status;
         console.log([
           await ask('/api/v1/citizens'),
           await ask('/api/v1/citizens', { 'X-Origin-Secret': 'wrong' }),
           await ask('/api/v1/citizens', { 'X-Origin-Secret': '${SECRET}' }),
           await ask('/api/v1/health'),
         ].join(' '));
         process.exit();
       });`,
      { ORIGIN_SECRET: SECRET, TRUST_PROXY: '10' },
    );
    // 401: let through, then asked to sign in. 503: this process has no database.
    assert.match(output, /403 403 401 503/);
  });
});
