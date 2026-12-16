const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const publicDirectory = path.join(__dirname, '..', 'public');

test('agent-facing files expose the approved crawl and content signals', () => {
  const robots = fs.readFileSync(path.join(publicDirectory, 'robots.txt'), 'utf8');
  assert.match(robots, /User-Agent: \*\nAllow: \//);
  assert.match(robots, /Content-Signal: search=yes, ai-input=yes, ai-train=yes/);
  assert.match(robots, /Sitemap: https:\/\/cueweb\.netlify\.app\/sitemap\.xml/);

  const sitemap = fs.readFileSync(path.join(publicDirectory, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /<loc>https:\/\/cueweb\.netlify\.app\/landing<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/cueweb\.netlify\.app\/README\.md<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/cueweb\.netlify\.app\/why\.md<\/loc>/);
  assert.doesNotMatch(sitemap, /<lastmod>/);
  assert.doesNotMatch(sitemap, /\/app(?:<|\/)/);
});

test('agent skill discovery digest matches the served skill file', () => {
  const skill = fs.readFileSync(path.join(publicDirectory, '.well-known', 'agent-skills', 'cue', 'SKILL.md'));
  const index = JSON.parse(fs.readFileSync(
    path.join(publicDirectory, '.well-known', 'agent-skills', 'index.json'),
    'utf8',
  ));
  const discoveredSkill = index.skills.find(item => item.name === 'cue');
  assert.ok(discoveredSkill);
  assert.equal(discoveredSkill.url, '/.well-known/agent-skills/cue/SKILL.md');
  assert.equal(discoveredSkill.digest, `sha256:${crypto.createHash('sha256').update(skill).digest('hex')}`);
  assert.deepEqual(skill, fs.readFileSync(path.join(publicDirectory, 'SKILL.md')));
});

test('llms index and full guide stay within the llms.txt size budget', () => {
  const llms = fs.readFileSync(path.join(publicDirectory, 'llms.txt'), 'utf8');
  assert.ok(llms.length <= 15_500);
  assert.ok(llms.indexOf('## For agents') < 2_000);
  const index = fs.readFileSync(path.join(publicDirectory, 'index.md'), 'utf8');
  assert.ok(index.indexOf('## For agents') < 2_000);
  assert.match(llms, /no public CLI, product API, or product MCP interface/);
  assert.match(llms, /\/README\.md/);
  assert.match(llms, /\/prompt\.md/);
  assert.match(fs.readFileSync(path.join(publicDirectory, 'llms-full.txt'), 'utf8'), /## Project README/);
});

test('onboarding pointer and safety rules stay consistent across surfaces', async () => {
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  const publicReadme = fs.readFileSync(path.join(publicDirectory, 'README.md'), 'utf8');
  const prompt = fs.readFileSync(path.join(publicDirectory, 'prompt.md'), 'utf8');
  const skill = fs.readFileSync(path.join(publicDirectory, 'SKILL.md'), 'utf8');
  const { ONBOARDING_POINTER } = await import('../src/site/siteContent.js');
  const pointer = ONBOARDING_POINTER;
  assert.ok(readme.includes(pointer));
  assert.ok(publicReadme.includes(pointer));
  assert.ok(fs.readFileSync(path.join(publicDirectory, 'landing.md'), 'utf8').includes(pointer));
  assert.ok(fs.readFileSync(path.join(publicDirectory, 'llms.txt'), 'utf8').includes(pointer));
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'src', 'Landing.tsx'), 'utf8'), /ONBOARDING_POINTER|How Cue works/);
  assert.match(prompt, /I sent you here to onboard me onto Cue/);

  const promptRules = prompt.split('## Always\n')[1].trim();
  const skillRules = skill.split('## Rules\n')[1].trim();
  assert.equal(promptRules, skillRules);
});

test('published README links resolve to the repository and markdown misses have a no-store response source', () => {
  const publicReadme = fs.readFileSync(path.join(publicDirectory, 'README.md'), 'utf8');
  assert.match(publicReadme, /https:\/\/github\.com\/arthurlagerlof\/cue-web-ai\/tree\/main\/supabase\/migrations\//);
  assert.doesNotMatch(publicReadme, /\]\(\.\//);

  const missingPage = fs.readFileSync(path.join(publicDirectory, 'not-found.md'), 'utf8');
  const headers = fs.readFileSync(path.join(publicDirectory, '_headers'), 'utf8');
  const redirects = fs.readFileSync(path.join(publicDirectory, '_redirects'), 'utf8');
  assert.match(missingPage, /does not exist/);
  assert.match(headers, /\/not-found\.md\r?\n  Content-Type: text\/markdown; charset=utf-8\r?\n  Cache-Control: no-store/);
  assert.match(redirects, /\/\*\.md \/not-found\.md 404\r?\n\/\* \/index\.html 200/);
});
