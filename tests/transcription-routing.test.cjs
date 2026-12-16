const test = require('node:test');
const assert = require('node:assert/strict');

const { transcribeWithFallback } = require('../src/services/transcription.ts');

test('cloud transcription selection is independent of AI mode', async () => {
  let localCalls = 0;
  let cloudCalls = 0;
  const result = await transcribeWithFallback(
    'cloud',
    async () => { localCalls++; return 'local'; },
    async () => { cloudCalls++; return 'cloud'; },
    () => {},
  );
  assert.equal(result, 'cloud');
  assert.equal(localCalls, 0);
  assert.equal(cloudCalls, 1);
});

test('local transcription falls back to cloud without involving AI mode', async () => {
  let cloudCalls = 0;
  const result = await transcribeWithFallback(
    'tiny',
    async () => { throw new Error('model unavailable'); },
    async () => { cloudCalls++; return 'cloud'; },
    error => assert.equal(error.message, 'model unavailable'),
  );
  assert.equal(result, 'cloud');
  assert.equal(cloudCalls, 1);
});
