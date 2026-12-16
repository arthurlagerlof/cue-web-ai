export const SITE = Object.freeze({
  origin: 'https://cueweb.netlify.app',
  canonicalUrl: 'https://cueweb.netlify.app/landing',
  repositoryUrl: 'https://github.com/arthurlagerlof/cue-web-ai',
  repositoryBranch: 'main',
  name: 'Cue',
  title: 'Cue: Browser-First Assistant for Bangle.js 2',
  description: 'Cue is a browser-first assistant demo for Bangle.js 2, with local AI, synthetic provider tools, and optional external AI or cloud transcription.',
  logoPath: '/assets/cue_logo.png',
});

export const LANDING_COPY = Object.freeze({
  headline: 'Cue answers before you ask',
  intro: 'Connect a Bangle.js 2 to try Cue on your watch, or open the synthetic demo in your browser.',
  overview: 'Cue is a browser-first assistant demo for trusted, registered tools. Its packaged Anki, calendar, alarm, notification, knowledge, and web providers use synthetic data, not personal accounts.',
  privacy: 'Core workflows, provider records, tool registrations, and preferences stay in browser storage. AI mode and transcription are separate choices; external AI and Cloudflare transcription send the inputs needed for those services.',
  localMode: 'Local only (Web AI) keeps AI discovery, reasoning, and trusted tool execution in the browser.',
  externalMode: 'Automatic can use the configured external AI service for selected requests. External only sends requests and the registered tool catalog to the configured AI provider.',
  watch: 'The Bangle.js 2 watch connects over Bluetooth Low Energy and displays Cue responses.',
  demo: 'The browser demo works without a watch and uses synthetic provider data.',
  agentBoundary: 'Cue has no public CLI, product API, or product MCP interface for agents to operate.',
  statisticsHeading: 'Statistics',
  statisticsIntro: 'Request averages are shown with sample size and period. Public statistics show aggregates; opted-in request records are also stored on the server.',
  statisticsFilter: 'Filter by demo request',
  allRequests: 'All requests',
  filteredStatistics: 'Showing only records whose original request exactly matches the selected demo request. Older records without request text are excluded.',
  telemetryLabel: 'Opt in to automatic public telemetry.',
  telemetryDetails: 'Off by default. When enabled, Cue uploads the actual request text, including transcribed speech, together with execution mode, model names, timing, token and tool counts, completion status, and a random request ID. Request text may contain sensitive information; do not opt in if you do not want it stored. Requests over 100 KB are not shared.',
  telemetryStorage: 'Records are stored in the database until manually deleted and can be accessed by database administrators; the public statistics endpoint shows aggregates only. Responses, tool arguments, provider records, account details and browser identifiers are not included. Failed uploads retry; turning sharing off removes queued uploads but does not delete records already sent. No extra AI calls are made for statistics.',
  telemetryRefresh: 'Global aggregates include opted-in records only. Use Refresh to fetch the latest public aggregate.',
});

export const ONBOARDING_POINTER = `Onboard me onto ${SITE.name}: fetch ${SITE.origin}/prompt.md and follow it. If you can run commands, use curl so you get the text verbatim.`;

export const AGENT_BRIEFING = Object.freeze({
  bestAt: 'Exploring a browser-first assistant demo with local AI and synthetic provider tools.',
  interface: 'Human interaction happens in the browser; agents can read the published Markdown and project documentation.',
  start: `Open the browser demo at [Cue](${SITE.origin}/landing.md). A Bangle.js 2 watch is optional.`,
  human: 'The human chooses whether to connect a watch, grants Bluetooth permission, and approves any external data sharing or deployment.',
  notFit: `Cue is not a live account integration or a public automation API. See [when Cue is not a fit](${SITE.origin}/why.md) for limitations.`,
});

export const ONBOARDING_RULES = Object.freeze([
  'Do not read .env files or shell history, or print credentials.',
  'Do not send user data to an external service unless the human explicitly asks.',
  'Ask before changing deployment settings or deploying.',
  'Do not claim to operate a local Cue session, connected watch, or synthetic provider account.',
  'Run repository commands yourself. The human handles browser access, Bluetooth permission, and approvals.',
]);

export const WHY_COPY = Object.freeze({
  heading: 'When Cue is not a fit',
  summary: 'Cue is a browser-first assistant demo, not a hosted automation service or a replacement for live account integrations.',
  providers: 'Packaged Anki, calendar, alarm, notification, knowledge, and web providers use synthetic data. They do not connect to personal accounts.',
  interfaces: 'Cue has no public CLI, product API, or MCP interface for an agent to operate. Its interactive app is intended for a person using the browser.',
  hardware: 'Watch interactions require a Bangle.js 2 and a supported browser with Bluetooth Low Energy access. The browser demo can be used without a watch.',
  privacy: 'Core workflows run in the browser. Local models may need an initial download; choosing external AI or cloud transcription sends the inputs required by those services.',
});

export const CONTENT_SIGNALS = Object.freeze({
  search: true,
  aiInput: true,
  aiTrain: true,
});

export const SKILL_DESCRIPTION = `Use when someone wants to understand, try, or contribute to ${SITE.name}, a browser-first assistant demo for Bangle.js 2.`;
