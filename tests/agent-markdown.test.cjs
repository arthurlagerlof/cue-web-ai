const assert = require('node:assert/strict');
const test = require('node:test');

test('markdown content negotiation respects quality and browser preference', async () => {
  const { prefersMarkdown } = await import('../src/site/markdownNegotiation.js');

  assert.equal(prefersMarkdown('text/markdown'), true);
  assert.equal(prefersMarkdown('TEXT/MARKDOWN'), true);
  assert.equal(prefersMarkdown('text/x-markdown'), true);
  assert.equal(prefersMarkdown('text/html, text/markdown;q=0.8'), false);
  assert.equal(prefersMarkdown('text/markdown;q=0.9, text/html;q=0.5'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html'), true);
  assert.equal(prefersMarkdown('text/html, text/markdown'), false);
  assert.equal(prefersMarkdown('text/markdown, text/html, */*'), true);
  assert.equal(prefersMarkdown('text/markdown, */*'), true);
  assert.equal(prefersMarkdown('text/markdown;q=0.5, text/*;q=0.8'), false);
  assert.equal(prefersMarkdown('text/markdown;q=0, */*;q=1'), false);
  assert.equal(prefersMarkdown('text/html,application/xhtml+xml,*/*;q=0.8'), false);
  assert.equal(prefersMarkdown('*/*'), false);
  assert.equal(prefersMarkdown(undefined), false);
});

test('landing requests negotiate only known markdown mirrors and preserve Vary', async () => {
  const { handleLandingRequest } = await import('../src/site/markdownNegotiation.js');
  const nextCalls = [];
  const response = await handleLandingRequest(
    new Request('https://cueweb.netlify.app/landing', {
      headers: { Accept: 'text/markdown, text/html, */*', Vary: 'Origin' },
    }),
    async request => {
      nextCalls.push(request?.url ?? null);
      return new Response('# Cue', { headers: { 'content-type': 'text/plain', vary: 'Origin' } });
    },
  );

  assert.deepEqual(nextCalls, ['https://cueweb.netlify.app/landing.md']);
  assert.equal(response.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'public, max-age=300');
  assert.equal(response.headers.get('vary'), 'Origin, Accept');

  const htmlResponse = await handleLandingRequest(
    new Request('https://cueweb.netlify.app/landing', { headers: { Accept: 'text/html' } }),
    async () => new Response('<html>'),
  );
  assert.match(htmlResponse.headers.get('link'), /\/landing\.md.*text\/markdown/);
  assert.match(htmlResponse.headers.get('link'), /\/llms\.txt.*describedby/);
  assert.equal(htmlResponse.headers.get('vary'), 'Accept');
});

test('root maps to index.md and unsupported methods do not negotiate markdown', async () => {
  const { handleLandingRequest } = await import('../src/site/markdownNegotiation.js');
  const calls = [];

  await handleLandingRequest(
    new Request('https://cueweb.netlify.app/', { headers: { Accept: 'text/markdown' } }),
    async request => {
      calls.push(request.url);
      return new Response('# Cue');
    },
  );
  assert.deepEqual(calls, ['https://cueweb.netlify.app/index.md']);

  calls.length = 0;
  await handleLandingRequest(
    new Request('https://cueweb.netlify.app/landing', {
      method: 'POST',
      headers: { Accept: 'text/markdown' },
    }),
    async request => {
      calls.push(request ?? null);
      return new Response('fallback');
    },
  );
  assert.deepEqual(calls, [null]);
});
