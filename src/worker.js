// Worker pre nasadenie so statickými assetmi (wrangler.jsonc): /api/* rieši API, ostatné statické súbory.
import { handleApi } from './api.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env);
    return env.ASSETS.fetch(request);
  },
};
