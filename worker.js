// Golden Landscaping: one address for the whole site.
// Plain http, www.goldenlandscapingva.com and the old staging host golden.morganwebco.com redirect (301) to
// https://goldenlandscapingva.com with the same path, so old links and Google keep working.
// Everything else is served from the static files (with _redirects and _headers applied).
const HOME = 'goldenlandscapingva.com';
const REDIRECT_HOSTS = new Set(['www.goldenlandscapingva.com', 'golden.morganwebco.com']);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // wrangler dev serves plain http under the route's hostname, so .dev.vars turns the https
    // redirect off locally (REDIRECT_HTTP = "false"); in production it's always on.
    const forceHttps = env.REDIRECT_HTTP !== 'false';
    if (REDIRECT_HOSTS.has(url.hostname) || (url.protocol === 'http:' && forceHttps)) {
      url.hostname = HOME;
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
