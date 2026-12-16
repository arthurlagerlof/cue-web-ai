import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AGENT_BRIEFING,
  CONTENT_SIGNALS,
  LANDING_COPY,
  ONBOARDING_POINTER,
  ONBOARDING_RULES,
  SITE,
  SKILL_DESCRIPTION,
  WHY_COPY,
} from '../src/site/siteContent.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDirectory = path.join(root, 'public');
const wellKnownDirectory = path.join(publicDirectory, '.well-known', 'agent-skills');
const skillDirectory = path.join(wellKnownDirectory, 'cue');
const readmeSource = fs.readFileSync(path.join(root, 'README.md'), 'utf8').trimEnd();
const repoReadmeUrl = `${SITE.repositoryUrl}/blob/${SITE.repositoryBranch}/README.md`;
const readme = readmeSource.replace(/\]\(((?:\.\.?\/)[^)]+)\)/g, (link, destination) => {
  const treeKind = destination.endsWith('/') ? 'tree' : 'blob';
  const base = `${SITE.repositoryUrl}/${treeKind}/${SITE.repositoryBranch}/README.md`;
  const resolved = new URL(destination, base).href;
  return `](${resolved})`;
});

const landing = `# ${SITE.name}

> ${SITE.description}

## What Cue is

${LANDING_COPY.overview}

## Try Cue

${LANDING_COPY.intro} ${LANDING_COPY.watch} ${LANDING_COPY.demo}

## Privacy and execution

${LANDING_COPY.privacy}

${LANDING_COPY.localMode} ${LANDING_COPY.externalMode}

## For agents

${LANDING_COPY.agentBoundary} ${AGENT_BRIEFING.interface}

${ONBOARDING_POINTER}

## ${LANDING_COPY.statisticsHeading}

${LANDING_COPY.statisticsIntro}

${LANDING_COPY.statisticsFilter}: ${LANDING_COPY.allRequests}. Selecting a request filters records whose original request exactly matches it; older records without request text are excluded.

## Public telemetry

${LANDING_COPY.telemetryLabel} ${LANDING_COPY.telemetryDetails}

${LANDING_COPY.telemetryStorage} ${LANDING_COPY.telemetryRefresh}

## More information

- [Project README](${SITE.origin}/README.md)
- [When Cue is not a fit](${SITE.origin}/why.md)
- [Agent information](${SITE.origin}/llms.txt)
`;

const why = `# ${WHY_COPY.heading}

> ${WHY_COPY.summary}

## Current limitations

- ${WHY_COPY.providers}
- ${WHY_COPY.interfaces}
- ${WHY_COPY.hardware}
- ${WHY_COPY.privacy}
`;

const sharedRules = ONBOARDING_RULES.map(rule => `- ${rule}`).join('\n');
const skill = `---
name: cue
description: ${SKILL_DESCRIPTION}
---

# Cue

${SITE.description}

## What Cue supports

${LANDING_COPY.overview}

${LANDING_COPY.privacy}

${LANDING_COPY.localMode} ${LANDING_COPY.externalMode}

## How to help with Cue

${ONBOARDING_POINTER}

1. Read the [project README](${SITE.origin}/README.md) before advising on setup or implementation.
2. Use the browser demo for human interaction. Cue has no public CLI, product API, or product MCP interface for agents to operate.
3. If repository work is requested, follow the README's documented Node.js setup, tests, and build.
4. Do not claim synthetic providers connect to real personal accounts.

## Rules

${sharedRules}
`;

const prompt = `# Cue onboarding

Read [llms.txt](${SITE.origin}/llms.txt) for the documentation index and [README.md](${SITE.origin}/README.md) for setup and project details.

I sent you here to onboard me onto Cue, a browser-first assistant demo for Bangle.js 2.

## Step 1: look first

Read the landing page and the relevant README section. Cue has no public CLI, product API, or product MCP interface. Do not read .env files or shell history, and do not print credentials.

## Step 2: ask what I want to do

Ask me in one round whether I want to explore the browser demo, connect a Bangle.js 2 watch, or contribute to the repository. Recommend the browser demo when I have no specific goal.

## Step 3: follow the chosen path

- For the browser demo, open [Cue](${SITE.origin}/landing). I handle browser interaction and any Bluetooth permission.
- For repository work, use the setup and validation commands in the README. Run commands yourself and report their actual output.
- Do not describe synthetic providers as integrations with personal accounts.

## Always

${sharedRules}
`;

const llms = `# ${SITE.name}

> ${SITE.description}

Every link below serves plain markdown. The landing page mirror is at \`${SITE.origin}/landing.md\`, and the page also answers \`Accept: text/markdown\` with that mirror.

## For agents

Best at:

- ${AGENT_BRIEFING.bestAt}
- ${LANDING_COPY.localMode}

Which interface:

- ${AGENT_BRIEFING.interface}
- ${LANDING_COPY.agentBoundary}

Start:

1. Read the [landing page](${SITE.origin}/landing.md) and [project README](${SITE.origin}/README.md).
2. ${AGENT_BRIEFING.start}
3. For repository work, follow the README's Node.js setup and validation commands.
4. ${AGENT_BRIEFING.human}
5. ${ONBOARDING_POINTER}

When to pick something else: ${AGENT_BRIEFING.notFit}

## Pages

- [Cue overview](${SITE.origin}/landing.md): product overview, demo path, and privacy boundaries.
- [Project README](${SITE.origin}/README.md): setup, architecture, development, and deployment notes.
- [When Cue is not a fit](${SITE.origin}/why.md): synthetic providers, interface, hardware, and privacy limitations.
- [Onboarding prompt](${SITE.origin}/prompt.md): a short guide for a human and their agent.

## Optional

- [Complete documentation](${SITE.origin}/llms-full.txt)
- [Cue agent skill](${SITE.origin}/SKILL.md); install with \`npx skills add ${SITE.origin}\`
`;

function demoteHeadings(markdown) {
  let fence;
  let titleSkipped = false;
  return markdown.split('\n').map(line => {
    const fenceLine = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fenceLine) {
      if (!fence) fence = fenceLine[1][0];
      else if (fenceLine[1][0] === fence) fence = undefined;
      return line;
    }
    if (fence) return line;
    if (!titleSkipped && /^#\s/.test(line)) {
      titleSkipped = true;
      return '';
    }
    return line.replace(/^(#{1,5})([ \t]+)/, (_, hashes, spacing) => `${'#'.repeat(hashes.length + 1)}${spacing}`);
  }).join('\n');
}

const llmsFull = `# ${SITE.name}: complete documentation

> ${SITE.description}

Read [llms.txt](${SITE.origin}/llms.txt) first for the agent briefing and page index.

## Cue overview

- HTML: [${SITE.origin}/landing](${SITE.origin}/landing)
- Markdown: [${SITE.origin}/landing.md](${SITE.origin}/landing.md)

${demoteHeadings(landing).trim()}

## Project README

- HTML: [${repoReadmeUrl}](${repoReadmeUrl})
- Markdown: [${SITE.origin}/README.md](${SITE.origin}/README.md)

${demoteHeadings(readme).trim()}

## When Cue is not a fit

- Markdown: [${SITE.origin}/why.md](${SITE.origin}/why.md)

${demoteHeadings(why).trim()}
`;

const signals = [
  `search=${CONTENT_SIGNALS.search ? 'yes' : 'no'}`,
  `ai-input=${CONTENT_SIGNALS.aiInput ? 'yes' : 'no'}`,
  `ai-train=${CONTENT_SIGNALS.aiTrain ? 'yes' : 'no'}`,
].join(', ');
const robots = `User-Agent: *
Allow: /
Content-Signal: ${signals}

Sitemap: ${SITE.origin}/sitemap.xml
`;

const sitemapPaths = ['/landing', '/README.md', '/why.md'];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPaths.map(route => `  <url><loc>${SITE.origin}${route}</loc></url>`).join('\n')}
</urlset>
`;

const skillDigest = createHash('sha256').update(skill, 'utf8').digest('hex');
const skillIndex = `${JSON.stringify({
  $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
  skills: [{
    name: 'cue',
    type: 'skill-md',
    description: SKILL_DESCRIPTION,
    url: '/.well-known/agent-skills/cue/SKILL.md',
    digest: `sha256:${skillDigest}`,
  }],
}, null, 2)}\n`;

const llmsBudget = 15_500;
if (llms.length > llmsBudget) {
  throw new Error(`llms.txt is ${llms.length} characters, over LLMS_TXT_BUDGET (${llmsBudget}). Collapse page families or move guidance into a linked page.`);
}
if (llms.indexOf('## For agents') > 2_000) {
  throw new Error('The ## For agents briefing must start within the first 2,000 characters of llms.txt.');
}
for (const [file, content] of Object.entries({
  'landing.md': landing,
  'index.md': landing,
  'README.md': readme,
  'why.md': why,
  'prompt.md': prompt,
  'SKILL.md': skill,
})) {
  if (Buffer.byteLength(content) > 100_000) {
    throw new Error(`${file} exceeds the 100,000-character first-read page budget.`);
  }
}

fs.mkdirSync(publicDirectory, { recursive: true });
fs.mkdirSync(skillDirectory, { recursive: true });
fs.writeFileSync(path.join(publicDirectory, 'README.md'), readme + '\n');
fs.writeFileSync(path.join(publicDirectory, 'landing.md'), landing);
fs.writeFileSync(path.join(publicDirectory, 'index.md'), landing);
fs.writeFileSync(path.join(publicDirectory, 'why.md'), why);
fs.writeFileSync(path.join(publicDirectory, 'not-found.md'), `This page does not exist.\n\nStart from the index at ${SITE.origin}/llms.txt, or the landing page at ${SITE.origin}/landing.md.\n`);
fs.writeFileSync(path.join(publicDirectory, 'SKILL.md'), skill);
fs.writeFileSync(path.join(publicDirectory, 'prompt.md'), prompt);
fs.writeFileSync(path.join(publicDirectory, 'llms.txt'), llms);
fs.writeFileSync(path.join(publicDirectory, 'llms-full.txt'), llmsFull);
fs.writeFileSync(path.join(publicDirectory, 'robots.txt'), robots);
fs.writeFileSync(path.join(publicDirectory, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(wellKnownDirectory, 'index.json'), skillIndex);
fs.writeFileSync(path.join(skillDirectory, 'SKILL.md'), skill);
