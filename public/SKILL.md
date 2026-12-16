---
name: cue
description: Use when someone wants to understand, try, or contribute to Cue, a browser-first assistant demo for Bangle.js 2.
---

# Cue

Cue is a browser-first assistant demo for Bangle.js 2, with local AI, synthetic provider tools, and optional external AI or cloud transcription.

## What Cue supports

Cue is a browser-first assistant demo for trusted, registered tools. Its packaged Anki, calendar, alarm, notification, knowledge, and web providers use synthetic data, not personal accounts.

Core workflows, provider records, tool registrations, and preferences stay in browser storage. AI mode and transcription are separate choices; external AI and Cloudflare transcription send the inputs needed for those services.

Local only (Web AI) keeps AI discovery, reasoning, and trusted tool execution in the browser. Automatic can use the configured external AI service for selected requests. External only sends requests and the registered tool catalog to the configured AI provider.

## How to help with Cue

Onboard me onto Cue: fetch https://cueweb.netlify.app/prompt.md and follow it. If you can run commands, use curl so you get the text verbatim.

1. Read the [project README](https://cueweb.netlify.app/README.md) before advising on setup or implementation.
2. Use the browser demo for human interaction. Cue has no public CLI, product API, or product MCP interface for agents to operate.
3. If repository work is requested, follow the README's documented Node.js setup, tests, and build.
4. Do not claim synthetic providers connect to real personal accounts.

## Rules

- Do not read .env files or shell history, or print credentials.
- Do not send user data to an external service unless the human explicitly asks.
- Ask before changing deployment settings or deploying.
- Do not claim to operate a local Cue session, connected watch, or synthetic provider account.
- Run repository commands yourself. The human handles browser access, Bluetooth permission, and approvals.
