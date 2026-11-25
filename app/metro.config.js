/**
 * Metro config for the Joy Ministries app.
 *
 * The dev server proxies the church API, so the app and the API share one
 * origin no matter how the app is shared — Expo tunnel, ngrok, LAN, or a
 * production reverse proxy. That removes the "failed to fetch" class of bug
 * where a bundle carried a tunnel hostname that had already rotated away.
 */
const http = require('http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const API_HOST = '127.0.0.1';
const API_PORT = Number(process.env.JOY_API_PORT || 38799);
const PROXY_PREFIXES = ['/api/', '/uploads/', '/payfast', '/admin'];

function proxyToApi(req, res) {
  const headers = { ...req.headers, host: `${API_HOST}:${API_PORT}` };
  const upstream = http.request(
    { host: API_HOST, port: API_PORT, path: req.url, method: req.method, headers },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode || 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    }
  );
  upstream.on('error', () => {
    res.statusCode = 502;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: 'API unreachable' }));
  });
  req.pipe(upstream);
}

const originalEnhance = config.server && config.server.enhanceMiddleware;

config.server = {
  ...(config.server || {}),
  enhanceMiddleware: (middleware, server) => {
    const enhanced = originalEnhance ? originalEnhance(middleware, server) : middleware;
    return (req, res, next) => {
      const url = req.url || '';
      if (PROXY_PREFIXES.some((prefix) => url.startsWith(prefix))) {
        return proxyToApi(req, res);
      }
      return enhanced(req, res, next);
    };
  },
};

module.exports = config;
