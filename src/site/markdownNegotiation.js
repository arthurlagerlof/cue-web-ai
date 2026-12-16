function parseAccept(accept) {
  return String(accept ?? '').split(',').map((part, index) => {
    const [mediaType, ...parameters] = part.trim().toLowerCase().split(';');
    let quality = 1;
    for (const parameter of parameters) {
      const match = parameter.trim().match(/^q\s*=\s*(.+)$/);
      if (match) {
        const parsed = Number(match[1]);
        quality = Number.isFinite(parsed) && parsed >= 0 && parsed <= 1 ? parsed : 0;
      }
    }
    return { mediaType: mediaType.trim(), quality, index };
  });
}

export function prefersMarkdown(accept) {
  const entries = parseAccept(accept);
  const markdown = entries.filter(entry => entry.mediaType === 'text/markdown' || entry.mediaType === 'text/x-markdown');
  if (!markdown.length) return false;
  const markdownQuality = Math.max(...markdown.map(entry => entry.quality));
  if (markdownQuality <= 0) return false;

  const html = entries.find(entry => entry.mediaType === 'text/html');
  const textWildcard = entries.find(entry => entry.mediaType === 'text/*');
  const allWildcard = entries.find(entry => entry.mediaType === '*/*');
  const htmlQuality = html?.quality ?? textWildcard?.quality ?? allWildcard?.quality ?? 0;
  if (markdownQuality !== htmlQuality) return markdownQuality > htmlQuality;
  if (!html) return true;

  const firstMarkdown = markdown.filter(entry => entry.quality === markdownQuality)
    .reduce((first, entry) => Math.min(first, entry.index), Infinity);
  return firstMarkdown < html.index;
}

export async function handleLandingRequest(request, next) {
  const url = new URL(request.url);
  const markdownPath = url.pathname === '/' ? '/index.md'
    : url.pathname === '/landing' ? '/landing.md' : undefined;
  const markdownRequest = ['GET', 'HEAD'].includes(request.method)
    && markdownPath !== undefined && prefersMarkdown(request.headers.get('accept'));

  if (markdownRequest) {
    const response = await next(new Request(new URL(markdownPath, url), request));
    const headers = new Headers(response.headers);
    headers.set('content-type', 'text/markdown; charset=utf-8');
    headers.set('cache-control', 'public, max-age=300');
    headers.set('vary', appendVary(headers.get('vary'), 'Accept'));
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }

  const response = await next();
  const headers = new Headers(response.headers);
  const mirror = markdownPath ?? '/landing.md';
  headers.append('link', `<${mirror}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"`);
  headers.set('vary', appendVary(headers.get('vary'), 'Accept'));
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function appendVary(value, token) {
  const values = (value ?? '').split(',').map(item => item.trim()).filter(Boolean);
  if (!values.some(item => item.toLowerCase() === token.toLowerCase())) values.push(token);
  return values.join(', ');
}
