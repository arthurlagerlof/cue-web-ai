# When Cue is not a fit

> Cue is a browser-first assistant demo, not a hosted automation service or a replacement for live account integrations.

## Current limitations

- Packaged Anki, calendar, alarm, notification, knowledge, and web providers use synthetic data. They do not connect to personal accounts.
- Cue has no public CLI, product API, or MCP interface for an agent to operate. Its interactive app is intended for a person using the browser.
- Watch interactions require a Bangle.js 2 and a supported browser with Bluetooth Low Energy access. The browser demo can be used without a watch.
- Core workflows run in the browser. Local models may need an initial download; choosing external AI or cloud transcription sends the inputs required by those services.
