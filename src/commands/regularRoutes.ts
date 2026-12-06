import { Argv, CommandModule } from 'yargs';
import { listRegularRoutes, listRoutePilots, parseOverride, setFlightOverride } from '../api/regularRoutes';
import { CommonConfig } from '../utils/commonTypes';

async function printResult(action: () => Promise<unknown>) {
  try {
    console.log(JSON.stringify(await action(), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

const flightArgument = (args: Argv<CommonConfig>) => args.positional('flightId', {
  type: 'string', demandOption: true, describe: 'Dated flight UUID from regular-routes list',
});

export const regularRoutesCommand: CommandModule<CommonConfig, CommonConfig> = {
  command: 'regular-routes',
  describe: 'Read regular routes or manage one dated flight override',
  builder: args => args
    .command('list', 'List routes and their dated flights', y => y.option('status', {
      type: 'string', choices: ['Pending', 'InProgress', 'Completed', 'Error', 'Canceled'],
      describe: 'Only include flights with this status and their routes',
    }), a => printResult(() => listRegularRoutes(a.apiKey, a.status)))
    .command('pilots', 'List pilots eligible for flight overrides', y => y, a => printResult(() => listRoutePilots(a.apiKey)))
    .command('override <flightId> <json>', 'Replace the full override on one flight', y =>
      flightArgument(y).positional('json', { type: 'string', demandOption: true, describe: 'Override object as JSON' }),
    a => printResult(() => setFlightOverride(a.apiKey, a.flightId, parseOverride(a.json))))
    .command('clear-override <flightId>', 'Restore the route defaults for one flight', flightArgument,
      a => printResult(() => setFlightOverride(a.apiKey, a.flightId)))
    .strict().demandCommand(1),
  handler: () => {},
};
