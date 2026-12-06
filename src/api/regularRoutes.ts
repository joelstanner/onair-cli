import { AxiosResponse } from 'axios';
import axios from './onAirHttp';

const baseUrl = 'https://server1.onair.company/api/v1/regular_routes';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface FlightOverride {
  FlyInSim?: boolean | null;
  AircraftId?: string | null;
  PilotId?: string | null;
  CopilotId?: string | null;
  FlightAttendantIds?: string[] | null;
}

function isId(value: unknown): boolean {
  return typeof value === 'string' && uuid.test(value);
}

export function parseOverride(json: string): FlightOverride {
  const override = JSON.parse(json);
  if (!override || typeof override !== 'object' || Array.isArray(override)) {
    throw new Error('Override must be a JSON object.');
  }
  for (const [field, value] of Object.entries(override)) {
    switch (field) {
      case 'FlyInSim':
        if (value !== null && typeof value !== 'boolean') throw new Error('FlyInSim must be a boolean or null.');
        break;
      case 'AircraftId':
      case 'PilotId':
      case 'CopilotId':
        if (value !== null && !isId(value)) throw new Error(field + ' must be a UUID or null.');
        break;
      case 'FlightAttendantIds':
        if (value !== null && !(Array.isArray(value) && value.every(isId))) {
          throw new Error('FlightAttendantIds must be an array of UUIDs or null.');
        }
        break;
      default:
        throw new Error('Unknown override field: ' + field);
    }
  }
  return override;
}

async function request(apiKey: string | undefined, method: 'GET' | 'POST', path = '', data?: FlightOverride, status?: string) {
  if (!apiKey) throw new Error('An OnAir API key is required.');
  const response = await axios.request<FlightOverride, AxiosResponse<{ Content?: unknown }>>({
    method, url: baseUrl + path, data, params: status ? { status } : undefined,
    headers: { 'oa-apikey': apiKey, Accept: 'application/json' },
  });
  if (response.data?.Content === undefined) throw new Error('OnAir returned no Content.');
  return response.data.Content;
}

export const listRegularRoutes = (apiKey?: string, status?: string) => request(apiKey, 'GET', '', undefined, status);
export const listRoutePilots = (apiKey?: string) => request(apiKey, 'GET', '/pilots');

export function setFlightOverride(apiKey: string | undefined, flightId: string, override?: FlightOverride) {
  if (!isId(flightId)) throw new Error('flightId must be the dated flight UUID.');
  const action = override === undefined ? 'clear_override' : 'override';
  return request(apiKey, 'POST', '/flights/' + flightId + '/' + action, override);
}
