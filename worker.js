// Golden Landscaping: one address for the whole site.
// Plain http and www.goldenlandscapingva.com redirect (301) to https://goldenlandscapingva.com
// with the same path. (The old staging host golden.morganwebco.com was deleted 9 Dec 2026.)
// Everything else is served from the static files (with _redirects applied).
const HOME = 'goldenlandscapingva.com';
const REDIRECT_HOSTS = new Set(['www.goldenlandscapingva.com']);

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
