import { defineConfig, loadEnv, type Plugin, type PreviewServer, type ViteDevServer } from 'vite';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { externalAiConfig, handleOpenRouterRequest } from './netlify/functions/openrouter.mjs';
import { handleGlobalStats } from './netlify/functions/global-stats.mjs';
import transcribe from './netlify/edge-functions/transcribe.js';
import { LANDING_COPY, ONBOARDING_POINTER, SITE } from './src/site/siteContent.js';

const csp = "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' https://huggingface.co https://cdn-lfs.huggingface.co https://*.hf.co https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
const isolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

function seoMetadata(): Plugin {
  return {
    name: 'cue-seo-metadata',
    transformIndexHtml(html) {
      const title = escapeHtml(SITE.title);
      const description = escapeHtml(SITE.description);
      const canonical = escapeHtml(SITE.canonicalUrl);
      const image = escapeHtml(new URL(SITE.logoPath, SITE.origin).href);
      const structuredData = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: SITE.name,
        applicationCategory: 'ProductivityApplication',
        operatingSystem: 'Web',
        description: SITE.description,
        url: SITE.canonicalUrl,
      }).replace(/</g, '\\u003c');
      const head = `<meta name="description" content="${description}" />
    <meta name="robots" content="index,follow" />
    <meta name="theme-color" content="#ffffff" />
    <link rel="canonical" href="${canonical}" />
    <link rel="alternate" type="text/markdown" href="${escapeHtml(new URL('/landing.md', SITE.origin).href)}" />
    <link rel="describedby" href="${escapeHtml(new URL('/llms.txt', SITE.origin).href)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeHtml(SITE.name)}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${image}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <script type="application/ld+json">${structuredData}</script>`;
      const fallback = `<main>
      <h1>${escapeHtml(SITE.name)}</h1>
      <p>${description}</p>
      <h2>${escapeHtml(LANDING_COPY.headline)}</h2>
      <p>${escapeHtml(LANDING_COPY.intro)}</p>
      <p><a href="${escapeHtml(new URL('/prompt.md', SITE.origin).href)}">${escapeHtml(ONBOARDING_POINTER)}</a></p>
      <p><a href="/landing.md">Read the Cue overview</a> or <a href="/README.md">read the project documentation</a>.</p>
    </main>`;
      return html
        .replace('<!-- CUE_SEO_HEAD -->', head)
        .replace('<!-- CUE_SEO_FALLBACK -->', fallback)
        .replace('<title>Cue</title>', `<title>${title}</title>`);
    },
  };
}

function transcriptionProxy(): Plugin {
  const middleware = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use('/api/transcribe', (req, res, next) => {
      const request = new Request('http://localhost/api/transcribe', {
        method: req.method,
        headers: { 'Content-Type': req.headers['content-type'] ?? '' },
        ...(req.method === 'POST' ? { body: Readable.toWeb(req) as ReadableStream, duplex: 'half' } : {}),
      } as RequestInit);
      void transcribe(request).then(async response => {
        res.writeHead(response.status, Object.fromEntries(response.headers));
        if (response.body) await pipeline(Readable.fromWeb(response.body as import('node:stream/web').ReadableStream), res);
        else res.end();
      }).catch(next);
    });
  };
  return { name: 'transcription-proxy', configureServer: middleware, configurePreviewServer: middleware };
}

function openRouterProxy(config: ReturnType<typeof externalAiConfig>): Plugin {
  const middleware = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use('/api/openrouter', (req, res, next) => {
      if (req.method !== 'POST') {
        void handleOpenRouterRequest({ method: req.method, body: '', headers: req.headers, ...config })
          .then(result => { res.writeHead(result.statusCode, result.headers); res.end(result.body); })
          .catch(next);
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      req.on('data', (chunk: Buffer) => {
        size += chunk.byteLength;
        if (size <= 102400) chunks.push(chunk);
      });
      req.on('end', () => {
        const body = size <= 102400 ? Buffer.concat(chunks).toString('utf8') : 'x'.repeat(102401);
        void handleOpenRouterRequest({
          method: req.method,
          body,
          headers: req.headers,
          clientIp: req.socket.remoteAddress,
          ...config,
        }).then(result => { res.writeHead(result.statusCode, result.headers); res.end(result.body); })
          .catch(next);
      });
    });
  };
  return {
    name: 'server-side-openrouter-proxy',
    configureServer: middleware,
    configurePreviewServer: middleware,
  };
}

function globalStatsProxy(databaseUrl: string | undefined): Plugin {
  const middleware = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use('/.netlify/functions/global-stats', (req, res, next) => {
      const chunks: Buffer[] = [];
      let size = 0;
      req.on('data', (chunk: Buffer) => {
        size += chunk.byteLength;
        if (size <= 4096) chunks.push(chunk);
      });
      req.on('end', () => {
        const body = size <= 4096 ? Buffer.concat(chunks).toString('utf8') : 'x'.repeat(4097);
        const queryStringParameters = Object.fromEntries(new URL(req.url ?? '/', 'http://localhost').searchParams);
        void handleGlobalStats({ httpMethod: req.method, body, queryStringParameters }, databaseUrl)
          .then(result => { res.writeHead(result.statusCode, result.headers); res.end(result.body); })
          .catch(next);
      });
      req.on('error', next);
    });
  };
  return {
    name: 'local-global-stats',
    configureServer: middleware,
    configurePreviewServer: middleware,
  };
}

function securityHeaders(): Plugin {
  return {
    name: 'security-headers',
    configureServer(server) {
      server.middlewares.use((_req, res, next) => { res.setHeader('Content-Security-Policy', csp); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer'); Object.entries(isolationHeaders).forEach(([name, value]) => res.setHeader(name, value)); next(); });
    },
    configurePreviewServer(server) {
      server.middlewares.use((_req, res, next) => { res.setHeader('Content-Security-Policy', csp); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer'); Object.entries(isolationHeaders).forEach(([name, value]) => res.setHeader(name, value)); next(); });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [seoMetadata(), securityHeaders(), transcriptionProxy(), openRouterProxy(externalAiConfig(env)), globalStatsProxy(env.DATABASE_URL)],
    optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
    worker: { format: 'es' },
    server: { host: '127.0.0.1', port: 5173, strictPort: true },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  };
});
