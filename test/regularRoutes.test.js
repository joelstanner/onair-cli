const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { createRequire } = require('module');

const flightId = '00000000-0000-4000-8000-000000000001';

if (require.main !== module) {
  // Preloaded in the CLI child. Intercept both Axios instances before dispatch.
  const axios = require('axios');
  const sdkAxios = createRequire(require.resolve('onair-api'))('axios');
  for (const client of new Set([axios, sdkAxios])) {
    client.defaults.adapter = async config => {
      assert.strictEqual(config.headers['Accept-Encoding'], 'gzip');
      assert.strictEqual(config.headers['oa-apikey'], 'test-key');
      const content = {
        path: new URL(config.url).pathname,
        method: config.method,
        params: config.params,
        body: config.data && JSON.parse(config.data),
      };
      return {
        status: 200, headers: {}, config,
        data: { Content: content, Error: process.env.TEST_ONAIR_ERROR || '' },
      };
    };
  }
} else {
  const cli = path.resolve(__dirname, '../bin/index.js');
  function run(args, error = '') {
    return spawnSync(process.execPath, ['-r', __filename, cli, ...args, '--apiKey=test-key', '--world=stratus'], {
      encoding: 'utf8', env: { ...process.env, TEST_ONAIR_ERROR: error },
    });
  }
  function routes(...args) {
    const result = run(['regular-routes', ...args]);
    assert.strictEqual(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  }
  const base = '/api/v1/regular_routes';
  assert.deepStrictEqual(routes('list'), { path: base, method: 'get' });
  assert.deepStrictEqual(routes('list', '--status', 'Error'), { path: base, method: 'get', params: { status: 'Error' } });
  assert.deepStrictEqual(routes('pilots'), { path: base + '/pilots', method: 'get' });
  const override = { FlyInSim: false, AircraftId: flightId, PilotId: flightId, CopilotId: null, FlightAttendantIds: [] };
  assert.deepStrictEqual(routes('override', flightId, JSON.stringify(override)), {
    path: base + '/flights/' + flightId + '/override', method: 'post', body: override,
  });
  assert.deepStrictEqual(routes('clear-override', flightId), {
    path: base + '/flights/' + flightId + '/clear_override', method: 'post',
  });
  for (const args of [
    ['regular-routes', 'override', flightId, '{"FlyInSim":true}'],
    ['company', 'work-orders', '--companyId=' + flightId],
    ['company', '--companyId=' + flightId], // onair-api SDK transport
  ]) {
    const result = run(args, 'Example OnAir rejection');
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /Example OnAir rejection/);
    assert.doesNotMatch(result.stdout, /"method"/);
  }
  for (const args of [
    ['list', '--status', 'unknown'], ['clear-override', '4002'],
    ['override', flightId, '{"FlyInSim":"false"}'], ['override', flightId, '{"PilotID":"typo"}'],
  ]) {
    assert.strictEqual(run(['regular-routes', ...args]).status, 1);
  }
  console.log('regularRoutes tests passed');
}
