// Gemini Proxy — zero dependencies
// Deploy on Render.com / Koyeb / any Node.js hosting
// Forwards all headers & query params to Google's Gemini API

const http = require('http');
const https = require('https');

const GEMINI_HOST = 'generativelanguage.googleapis.com';
const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  const targetPath = req.url;
  
  // Forward all headers EXCEPT Host (we set it to the actual Gemini host)
  // Also skip connection-specific headers
  const skipHeaders = ['host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade'];
  const fwdHeaders = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (!skipHeaders.includes(key.toLowerCase())) {
      fwdHeaders[key] = value;
    }
  }
  fwdHeaders['Host'] = GEMINI_HOST;

  const options = {
    hostname: GEMINI_HOST,
    port: 443,
    path: targetPath,
    method: req.method,
    headers: fwdHeaders,
    rejectUnauthorized: true,
  };

  const proxyReq = https.request(options, (proxyRes) => {
    // Also forward all response headers
    const respHeaders = { ...proxyRes.headers };
    // Remove chunked encoding since Node handles it
    delete respHeaders['transfer-encoding'];
    
    res.writeHead(proxyRes.statusCode, proxyRes.statusMessage, respHeaders);
    proxyRes.pipe(res);
  });

  proxyReq.on('error', (err) => {
    console.error('Proxy error:', err.message);
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Proxy failed', message: err.message }));
  });

  req.pipe(proxyReq);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Gemini proxy running at http://0.0.0.0:${PORT}`);
  console.log(`   Forwarding to https://${GEMINI_HOST}`);
});
