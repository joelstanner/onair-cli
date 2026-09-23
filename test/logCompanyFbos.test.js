const assert = require('assert');

const { logCompanyFbos } = require('../bin/loggers/logCompanyFbos');

const fbo = {
  Airport: {
    ICAO: 'KJFK',
    Size: 4,
  },
  Name: 'Test FBO',
  Fuel100LLQuantity: 100,
  Fuel100LLCapacity: 200,
  AllowFuel100LLSelling: true,
  Fuel100LLSellPrice: 2.5,
  FuelJetQuantity: 300,
  FuelJetCapacity: 400,
  AllowFuelJetSelling: false,
  FuelJetSellPrice: 3.5,
  CargoWeightCapacity: 500,
  SleepingCapacity: 6,
  AircraftTieDownCapacity: 7,
  AircraftHangarCapacity: 8,
};

const output = [];
const originalConsoleLog = console.log;

try {
  console.log = (value) => {
    output.push(String(value));
  };
  logCompanyFbos([fbo]);
} finally {
  console.log = originalConsoleLog;
}

const tableOutput = output.join('\n').replace(/\u001b\[[0-9;]*m/g, '');

assert.match(tableOutput, /Airport\s+Size\s+Name/);
assert.match(tableOutput, /KJFK\s+4\s+Test FBO/);

console.log('Company FBO display tests passed.');
