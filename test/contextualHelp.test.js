const assert = require('assert');
const { execFileSync } = require('child_process');
const path = require('path');

const cliPath = path.resolve(__dirname, '..', 'bin', 'index.js');

const getHelp = (args) => execFileSync(process.execPath, [cliPath, ...args], {
  encoding: 'utf8',
});

const workOrdersHelp = getHelp([
  'company',
  'work-orders',
  '--show-crew',
  '--aircraft-ident=N167NZ',
  '--help',
]);

assert.match(workOrdersHelp, /company work-orders \[options\]/);
assert.match(workOrdersHelp, /--aircraft-ident/);
assert.match(workOrdersHelp, /--show-crew/);
assert.match(workOrdersHelp, /--list-crew-only/);
assert.match(workOrdersHelp, /--list-crew-only --aircraft-icao=C172/);
assert.match(workOrdersHelp, /--list-crew-only --aircraft-ident=N123AB/);
['inactive', 'pending', 'in-progress', 'finished', 'failed', 'waiting'].forEach((status) => {
  assert.match(workOrdersHelp, new RegExp(`--${status}\\b`));
});
assert.doesNotMatch(workOrdersHelp, /--work-order-status/);
assert.doesNotMatch(workOrdersHelp, /--merchandiseType/);
assert.doesNotMatch(workOrdersHelp, /--need-fuel/);
assert.doesNotMatch(workOrdersHelp, /company notifications/);

const tradingGoodsAliasHelp = getHelp(['company', 'trading_goods', '--help']);

assert.match(tradingGoodsAliasHelp, /company trading-goods \[options\]/);
assert.match(tradingGoodsAliasHelp, /--merchandiseType/);
assert.match(tradingGoodsAliasHelp, /--summary/);
assert.doesNotMatch(tradingGoodsAliasHelp, /--show-crew/);

const fboHelp = getHelp(['company', 'fbos', '--help']);

assert.match(fboHelp, /--pending-only/);
assert.match(fboHelp, /--pending\b/);

console.log('contextualHelp tests passed');
