import axios, { AxiosInstance } from 'axios';
import { createRequire } from 'module';

const prefix = 'https://server1.onair.company/api/v1/';

// onair-api may resolve its own version of Axios. Configure the instances
// actually used by both clients, including when npm deduplicates them.
const sdkAxios: AxiosInstance = createRequire(require.resolve('onair-api'))('axios');

new Set<AxiosInstance>([axios, sdkAxios]).forEach(client => {
  client.interceptors.request.use(config => {
    if (config.url?.startsWith(prefix)) {
      config.headers = { ...config.headers, 'Accept-Encoding': 'gzip' };
    }
    return config;
  });

  client.interceptors.response.use(response => {
    const envelope = response.data as { Error?: string } | undefined;
    if (response.config.url?.startsWith(prefix) && envelope?.Error) {
      // SDK error handlers read response.status even for application errors.
      throw Object.assign(new Error(envelope.Error), { response });
    }
    return response;
  });
});

export default axios;
