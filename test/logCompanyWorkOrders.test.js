const assert = require('assert');

const {
  getWorkOrderExpectedStart,
  getWorkOrderStatus,
  getWorkOrderAssignedCrewTableDisplay,
  getWorkOrderAircraftIcao,
  isCrewOnlyWorkOrder,
  logCompanyWorkOrders,
  matchesWorkOrderStatus,
  matchesWorkOrderStatuses,
  WORK_ORDER_CREW_COLUMN_MAX_LENGTH,
} = require('../bin/loggers/logCompanyWorkOrders');

const aircraft = {
  AircraftStatus: 3,
  Identifier: 'NTEST',
  AircraftType: {
    DisplayName: 'Cessna 172',
    ICAO: 'C172',
  },
};

const cases = [
  {
    name: 'pending work order for an active aircraft',
    workOrder: { Status: 1, Aircraft: aircraft, Actions: [{ Status: 0 }] },
    expected: 'Pending',
  },
  {
    name: 'work order with an active action',
    workOrder: { Status: 1, Aircraft: aircraft, Actions: [{ Status: 1 }] },
    expected: 'In Progress',
  },
  {
    name: 'pending work order with a finished action lacking status',
    workOrder: {
      Status: 1,
      Aircraft: aircraft,
      Actions: [{
        StartedTime: '2026-07-27T10:00:00Z',
        EndedTime: '2026-07-27T11:00:00Z',
        FlightId: 'finished-flight',
      }],
    },
    expected: 'Pending',
  },
  {
    name: 'finished work order with historical activity',
    workOrder: {
      Status: 2,
      Aircraft: aircraft,
      Actions: [{
        Status: 2,
        StartedTime: '2026-07-27T10:00:00Z',
        EndedTime: '2026-07-27T11:00:00Z',
      }],
    },
    expected: 'Finished',
  },
  {
    name: 'waiting work order',
    workOrder: { Status: 4, Aircraft: aircraft, Actions: [{ Status: 0 }] },
    expected: 'Waiting',
  },
];

cases.forEach(({ name, workOrder, expected }) => {
  assert.strictEqual(getWorkOrderStatus(workOrder), expected, name);
});

assert.strictEqual(matchesWorkOrderStatus(cases[0].workOrder, 'pending'), true);
assert.strictEqual(matchesWorkOrderStatus(cases[0].workOrder, 'in-progress'), false);
assert.strictEqual(matchesWorkOrderStatus(cases[1].workOrder, 'in-progress'), true);
assert.strictEqual(matchesWorkOrderStatus(cases[1].workOrder, 'In Progress'), true);
assert.strictEqual(matchesWorkOrderStatuses(cases[0].workOrder, []), true);
assert.strictEqual(matchesWorkOrderStatuses(cases[0].workOrder, ['finished', 'pending']), true);
assert.strictEqual(matchesWorkOrderStatuses(cases[1].workOrder, ['finished', 'pending']), false);

[
  ['Bell Boeing V-22 Osprey', 'V22'],
  ['Boeing 737-800', 'B738'],
  ['Boeing 757F', 'B752'],
  ['Boeing 767-200', 'B762'],
  ['Boeing 767-300 ER', 'B763'],
  ['Boeing 767-400ER', 'B764'],
  ['Boeing 757-200', 'B752'],
  ['Boeing 757-300', 'B753'],
  ['Boeing CH-47 Chinook', 'H47'],
  ['C208 Grand Caravan', 'C208'],
  ['Cessna CJ4 Citation', 'C25C'],
  ['DA62', 'DA62'],
  ['DC-8-71_v3.1', 'DC87'],
  ['Douglas DC-3 - Long Range', 'DC3'],
  ['Embraer E195', 'E195'],
  ['Embraer ERJ-145LR', 'E145'],
  ['Embraer Legacy 650', 'E35L'],
  ['Embraer Lineage 1000', 'E190'],
  ['Fokker50', 'F50'],
  ['McDonnell Douglas MD-11F', 'MD11'],
  ['TBM-900', 'TBM9'],
].forEach(([displayName, expectedIcao]) => {
  assert.strictEqual(getWorkOrderAircraftIcao({
    Aircraft: { AircraftType: { DisplayName: displayName } },
  }), expectedIcao);
});
assert.strictEqual(getWorkOrderAircraftIcao({
  AircraftICAO: 'API1',
  Aircraft: { AircraftType: { DisplayName: 'Boeing 767-300 ER' } },
}), 'API1');
assert.strictEqual(getWorkOrderAircraftIcao({
  Aircraft: { AircraftType: { DisplayName: 'Unknown', TypeName: 'b738.acf' } },
}), 'B738');
assert.strictEqual(getWorkOrderAircraftIcao({
  Aircraft: { AircraftType: { DisplayName: 'Unmapped Experimental Aircraft' } },
}), 'ZZZZ');

const pendingWithStart = {
  Status: 1,
  StartDate: '2026-07-28T13:30:00',
  Aircraft: aircraft,
  Actions: [{ Status: 0 }],
};
const activeWithStart = {
  ...pendingWithStart,
  Actions: [{ Status: 1 }],
};

assert.match(getWorkOrderExpectedStart(pendingWithStart), /28\/07\/2026.*13:30:00/);
assert.strictEqual(getWorkOrderExpectedStart(activeWithStart), undefined);

const crewOnlyReferenceDate = new Date('2026-09-05T12:00:00Z');
const crewOnlyWorkOrder = {
  Name: 'Crew availability',
  Status: 0,
  StartDate: '2027-09-06T12:00:00Z',
  Aircraft: aircraft,
  AssignedCrew: [
    { FirstName: 'Avery', LastName: 'Stone', Role: 0 },
    { FirstName: 'Casey', LastName: 'West', Role: 1 },
    { FirstName: 'Rita', LastName: 'Grönholm', Role: 2 },
    { FirstName: 'Apolonia', LastName: 'Majewska', Role: 2 },
    { FirstName: 'Christin', LastName: 'Pfaff', Role: 2 },
    { FirstName: 'Hidetoshi', LastName: 'Otonashi', Role: 2 },
    { FirstName: 'Kasper', LastName: 'Szczepanski', Role: 2 },
  ],
};

assert.strictEqual(isCrewOnlyWorkOrder(crewOnlyWorkOrder, crewOnlyReferenceDate), true);
assert.strictEqual(isCrewOnlyWorkOrder({ ...crewOnlyWorkOrder, Name: 'Flight crew' }, crewOnlyReferenceDate), false);
assert.strictEqual(isCrewOnlyWorkOrder({ ...crewOnlyWorkOrder, Status: 1 }, crewOnlyReferenceDate), false);
assert.strictEqual(isCrewOnlyWorkOrder({ ...crewOnlyWorkOrder, StartDate: '2027-09-05T12:00:00Z' }, crewOnlyReferenceDate), false);
assert.strictEqual(isCrewOnlyWorkOrder({ ...crewOnlyWorkOrder, StartDate: 'invalid' }, crewOnlyReferenceDate), false);

const formattedCrew = getWorkOrderAssignedCrewTableDisplay(crewOnlyWorkOrder);
const formattedCrewLines = formattedCrew.split('\n');

assert.strictEqual(formattedCrewLines[0], 'Pilot: Avery Stone  Casey West');
assert.ok(formattedCrewLines.slice(1).every((line) => line.startsWith('  Crew: ')));
assert.doesNotMatch(formattedCrew, /\((Pilot|Copilot|Cabin Crew)\)/);
assert.ok(formattedCrewLines.every((line) => line.length <= WORK_ORDER_CREW_COLUMN_MAX_LENGTH));
assert.doesNotMatch(formattedCrew, /\//);

let tableOutput = '';
const originalConsoleLog = console.log;

try {
  console.log = (value) => {
    tableOutput = String(value);
  };
  logCompanyWorkOrders([pendingWithStart, activeWithStart]);
} finally {
  console.log = originalConsoleLog;
}

assert.match(tableOutput, /Expected Start/);
assert.match(tableOutput, /Aircraft.*ICAO.*Ident.*Status/);
assert.match(tableOutput, /C172/);
assert.match(tableOutput, /28\/07\/2026.*13:30:00/);

try {
  console.log = (value) => {
    tableOutput = String(value);
  };
  logCompanyWorkOrders([crewOnlyWorkOrder], true);
} finally {
  console.log = originalConsoleLog;
}

assert.match(tableOutput, /Crew Assigned/);
assert.match(tableOutput, /Pilot: Avery Stone  Casey West/);
assert.match(tableOutput, /Crew: Rita Grönholm/);
assert.ok(tableOutput.split('\n').every((line) => !/[ \t]+$/.test(line)));

console.log(`Passed ${cases.length} status cases, status-filter cases, and expected-start display cases.`);
