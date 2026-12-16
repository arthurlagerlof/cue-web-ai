const test = require('node:test');
const assert = require('node:assert/strict');

const {
  beginRequestMeasurement,
  calculateStatistics,
  completeRequestMeasurement,
  flushTelemetryQueue,
  getExecutionMode,
  markMultiStep,
  recordClarification,
  recordExternalCall,
  recordIndexInitialization,
  recordLocalInference,
  recordLocalProcessing,
  recordToolExecution,
  restoreRequestMeasurement,
  serializeRequestMeasurement,
} = require('../src/statistics.ts');
const { UserDatabase } = require('../src/storage/userDatabase.ts');
const { createMemoryStorage } = require('../src/storage/storage.ts');

function measuredRequest(id, startedAt, mode = 'web_ai') {
  return beginRequestMeasurement(mode, startedAt, id);
}

test('index initialization time is excluded from request latency and survives restoration', () => {
  const measurement = measuredRequest('index-test', 1000);
  recordIndexInitialization(measurement, 200);
  recordLocalInference(measurement, 'query-model', 25);
  const restored = restoreRequestMeasurement(serializeRequestMeasurement(measurement));
  const result = completeRequestMeasurement(restored, 'completed', 1500);
  assert.equal(result.responseMs, 300);
  assert.equal(result.localInferenceMs, 25);
  assert.deepEqual(result.localModels, ['query-model']);
});

test('execution mode is derived from actual local and external model activity and restores local-only requests', () => {
  const local = measuredRequest('execution-local', 1000, 'local_only');
  recordLocalProcessing(local);
  assert.equal(getExecutionMode(local), 'local');
  assert.equal(restoreRequestMeasurement(serializeRequestMeasurement(local)).selectedMode, 'local_only');

  const external = measuredRequest('execution-external', 1000, 'dots3_always');
  recordExternalCall(external, {
    provider: 'openrouter', model: 'planner', latencyMs: 20, success: true, made: true,
  });
  assert.equal(getExecutionMode(external), 'external');

  recordLocalInference(external, 'MiniLM', 10);
  assert.equal(getExecutionMode(external), 'hybrid');
});

test('response timing ends when a confirmation prompt is returned, not when the user confirms', () => {
  const request = measuredRequest('confirmation-timing', 1000, 'local_only');
  const prompt = completeRequestMeasurement(request, 'awaiting_confirmation', 1250);
  assert.equal(prompt.responseMs, 250);

  const laterConfirmation = completeRequestMeasurement(request, 'awaiting_confirmation', 900000);
  assert.equal(laterConfirmation.responseMs, 250);
  assert.equal(laterConfirmation.completionStatus, 'awaiting_confirmation');

  const confirmationTurn = measuredRequest('confirmation-turn', 900000, 'local_only');
  assert.equal(completeRequestMeasurement(confirmationTurn, 'completed', 900150).responseMs, 150);
});

test('request statistics preserve measured modes, latency, model calls, tool outcomes, and averages', () => {
  const local = measuredRequest('10000000-0000-4000-8000-000000000001', 1000);
  recordLocalInference(local, 'local/mini-lm', 40);
  recordToolExecution(local, 50, true);

  const baseline = measuredRequest('10000000-0000-4000-8000-000000000002', 2000, 'dots3_always');
  recordExternalCall(baseline, {
    provider: 'openrouter', model: 'dots-studio/dots-3-note-preview:free',
    latencyMs: 300, inputTokens: 5, outputTokens: 7, success: true, made: true,
  });
  recordExternalCall(baseline, {
    provider: 'openrouter', model: 'dots-studio/dots-3-note-preview:free',
    latencyMs: 500, outputTokens: 8, success: false, made: true,
  });
  recordToolExecution(baseline, 60, true);
  recordToolExecution(baseline, 90, false);

  const hybrid = measuredRequest('10000000-0000-4000-8000-000000000003', 6000, 'automatic');
  recordLocalInference(hybrid, 'local/mini-lm', 20);
  recordLocalProcessing(hybrid);
  recordClarification(hybrid);
  markMultiStep(hybrid, 2);
  recordExternalCall(hybrid, {
    provider: 'openrouter', model: 'provider/model-a',
    latencyMs: 40, inputTokens: 3, outputTokens: 4, success: true, made: true,
  });
  recordExternalCall(hybrid, {
    provider: 'other-provider', model: 'model-b',
    latencyMs: 60, success: true, made: true,
  });
  recordToolExecution(hybrid, 30, true);

  const records = [
    completeRequestMeasurement(local, 'completed', 2000),
    completeRequestMeasurement(baseline, 'completed', 6000),
    completeRequestMeasurement(hybrid, 'clarification', 8000),
  ];
  assert.deepEqual(records.map(record => record.executionMode), ['local', 'external', 'hybrid']);
  assert.equal(records[0].responseMs, 1000);
  assert.equal(records[1].externalAiMs, 800);
  assert.equal(records[1].toolExecutionMs, 150);
  assert.equal(records[2].externalCalls, 2);
  assert.equal(records[2].localProcessing, true);
  assert.equal(records[2].clarifications, 1);
  assert.equal(records[2].multiStep, true);
  assert.deepEqual(records[2].externalModels.map(call => call.model), ['provider/model-a', 'model-b']);
  assert.equal(records[1].multiStep, true);

  const stats = calculateStatistics(records);
  assert.equal(stats.sampleSize, 3);
  assert.equal(stats.averageExternalApiCalls, 4 / 3);
  assert.equal(stats.averageResponseMs, 7000 / 3);
  assert.equal(stats.averageLocalInferenceMs, 20);
  assert.equal(stats.averageExternalAiMs, 900 / 3);
  assert.equal(stats.averageToolExecutionMs, 230 / 3);
  assert.equal(stats.completionRate, 2 / 3);
  assert.equal(stats.toolSuccessRate, 0.75);
  assert.equal(stats.totalToolFailures, 1);
  assert.equal(stats.totalClarifications, 1);
  assert.equal(stats.multiStepRequests, 2);
  assert.equal(stats.inputTokens, 8);
  assert.equal(stats.outputTokens, 19);
  assert.equal(stats.tokenUsageCalls, 3);
  assert.deepEqual(stats.byMode.map(mode => mode.mode), ['local', 'external', 'hybrid']);
  assert.equal(stats.byExternalModel.length, 3);
  assert.equal(stats.byExternalModel[0].model, 'dots-studio/dots-3-note-preview:free');
  assert.deepEqual(stats.bySelectedMode.map(group => group.mode), ['local_only', 'automatic', 'dots3_always']);
  const [localGroup, automaticGroup, dotsGroup] = stats.bySelectedMode;
  assert.equal(localGroup.averageExternalCallLatencyMs, null);
  assert.equal(localGroup.averageInputTokens, 0);
  assert.equal(localGroup.tokenSampleSize, 1);
  assert.equal(automaticGroup.averageExternalCallLatencyMs, 50);
  assert.equal(automaticGroup.tokenSampleSize, 0);
  assert.equal(automaticGroup.averageInputTokens, null);
  assert.equal(dotsGroup.averageExternalApiCalls, 2);
  assert.equal(dotsGroup.averageExternalCallLatencyMs, 400);
  assert.equal(dotsGroup.tokenSampleSize, 0);
  assert.equal(dotsGroup.periodStart, records[1].completedAt);
  assert.equal(dotsGroup.toolSuccessRate, 0.5);
});

test('legacy Web AI requests are grouped with Local only statistics', () => {
  const legacy = measuredRequest('10000000-0000-4000-8000-000000000004', 1000, 'web_ai');
  const current = measuredRequest('10000000-0000-4000-8000-000000000005', 2000, 'local_only');
  const stats = calculateStatistics([
    completeRequestMeasurement(legacy, 'completed', 1500),
    completeRequestMeasurement(current, 'completed', 2500),
  ]);
  assert.deepEqual(stats.bySelectedMode.map(group => group.mode), ['local_only', 'automatic', 'dots3_always']);
  assert.equal(stats.bySelectedMode[0].requests, 2);
});

test('empty groups and legacy records do not produce invented mode comparisons', () => {
  const measurement = measuredRequest('20000000-0000-4000-8000-000000000001', 10);
  const stats = calculateStatistics([completeRequestMeasurement(measurement, 'completed', 40)]);
  assert.equal(stats.averageExternalApiCalls, 0);
  assert.equal(stats.bySelectedMode[1].requests, 0);
  assert.equal(stats.bySelectedMode[1].averageResponseMs, null);
  const legacy = { ...completeRequestMeasurement(measurement, 'completed', 40), selectedMode: undefined };
  assert.equal(calculateStatistics([legacy]).bySelectedMode.reduce((n, group) => n + group.requests, 0), 0);
  assert.equal(calculateStatistics([]).completionRate, null);
});

test('statistics filter by exact original request across modes and exclude missing request text', () => {
  const records = [
    { ...completeRequestMeasurement(measuredRequest('a', 100, 'web_ai'), 'completed', 200), requestText: 'Demo request' },
    { ...completeRequestMeasurement(measuredRequest('b', 200, 'dots3_always'), 'completed', 500), requestText: 'Demo request' },
    { ...completeRequestMeasurement(measuredRequest('c', 300, 'automatic'), 'failed', 400), requestText: 'Demo request changed' },
    { ...completeRequestMeasurement(measuredRequest('d', 400), 'completed', 500), requestText: null },
  ];
  assert.equal(calculateStatistics(records).sampleSize, 4);
  const stats = calculateStatistics(records, 'Demo request');
  assert.equal(stats.sampleSize, 2);
  assert.equal(stats.averageResponseMs, 200);
  assert.deepEqual(stats.bySelectedMode.map(mode => mode.requests), [1, 0, 1]);
  assert.equal(calculateStatistics(records, 'Unmatched request').sampleSize, 0);
});

test('pending measurements preserve the original request and selected mode', () => {
  const measurement = measuredRequest('25000000-0000-4000-8000-000000000001', 500);
  measurement.requestText = 'Find my meeting';
  recordLocalInference(measurement, 'local/model', 25);
  recordToolExecution(measurement, 10, true);
  const snapshot = serializeRequestMeasurement(measurement);
  const restored = restoreRequestMeasurement(JSON.parse(JSON.stringify(snapshot)));
  recordToolExecution(restored, 20, true);
  const result = completeRequestMeasurement(restored, 'completed', 1000);
  assert.equal(result.toolCalls, 2);
  assert.equal(result.responseMs, 500);
  assert.equal(result.requestText, 'Find my meeting');
  assert.equal(result.selectedMode, 'web_ai');
  assert.deepEqual(result.localModels, ['local/model']);
});

test('local records are deduplicated and telemetry requires consent, retries offline, and uploads once', async () => {
  const database = await new UserDatabase(createMemoryStorage(), false).initialize();
  const measurement = measuredRequest('30000000-0000-4000-8000-000000000001', 100);
  recordLocalInference(measurement, 'local/model', 10);
  const record = completeRequestMeasurement(measurement, 'completed', 300);
  record.requestText = 'Find my meeting';
  assert.equal(await database.recordRequestStatistic(record), true);
  assert.equal(await database.recordRequestStatistic(record), false);
  await database.queueRequestStatistic(record);

  let fetchCalls = 0;
  const noConsent = await flushTelemetryQueue(database, async () => {
    fetchCalls++;
    return new Response('', { status: 200 });
  }, 1000, false);
  assert.deepEqual(noConsent, { uploaded: 0, failed: 0 });
  assert.equal(fetchCalls, 0);
  assert.equal((await database.getPendingTelemetry()).length, 0);

  await database.setPreference('sharePublicTelemetry', true);
  await database.queueRequestStatistic(record);
  assert.deepEqual(await flushTelemetryQueue(database, async () => { throw new Error('must not upload'); }, 1000, false), { uploaded: 0, failed: 0 });
  await database.setPreference('sharePublicTelemetryWithRequestText', true);
  await database.queueRequestStatistic(record);
  const failed = await flushTelemetryQueue(database, async () => {
    fetchCalls++;
    throw new TypeError('offline');
  }, 1000, false);
  assert.deepEqual(failed, { uploaded: 0, failed: 1 });
  const queued = await database.getPendingTelemetry();
  assert.equal(queued.length, 1);
  assert.equal(queued[0].attempts, 1);

  let uploaded;
  const retried = await flushTelemetryQueue(database, async (url, options) => {
    fetchCalls++;
    uploaded = { url, options, body: JSON.parse(options.body) };
    return new Response(JSON.stringify({ accepted: true }), { status: 200 });
  }, queued[0].nextAttemptAt, false);
  assert.deepEqual(retried, { uploaded: 1, failed: 0 });
  assert.equal(fetchCalls, 2);
  assert.equal(uploaded.url, '/.netlify/functions/global-stats');
  assert.equal(uploaded.options.method, 'POST');
  assert.equal(uploaded.options.credentials, 'omit');
  assert.equal(uploaded.options.redirect, 'error');
  assert.equal(uploaded.body.requestId, record.requestId);
  assert.equal(uploaded.body.requestText, 'Find my meeting');
  assert.equal(Object.hasOwn(uploaded.body, 'prompt'), false);
  assert.equal((await database.getPendingTelemetry()).length, 0);
  assert.equal((await database.getRequestStatistics()).length, 1);
});

test('opting out during a telemetry flush prevents later queued requests from uploading', async () => {
  let sharingEnabled = true;
  const queue = ['first', 'second'].map(requestId => ({
    requestId,
    statistic: { ...measuredRequest(`40000000-0000-4000-8000-${requestId === 'first' ? '000000000001' : '000000000002'}`, 100), requestText: requestId },
    attempts: 0,
    nextAttemptAt: 0,
  }));
  const database = {
    getPreference: async () => sharingEnabled,
    getPendingTelemetry: async () => queue.slice(),
    updatePendingTelemetry: async () => {},
    removePendingTelemetry: async requestId => {
      const index = queue.findIndex(item => item.requestId === requestId);
      if (index >= 0) queue.splice(index, 1);
    },
    clearPendingTelemetry: async () => { queue.length = 0; },
  };
  const uploads = [];
  const result = await flushTelemetryQueue(database, async (_url, options) => {
    const statistic = JSON.parse(options.body);
    uploads.push(statistic.requestText);
    sharingEnabled = false;
    return new Response('', { status: 200 });
  }, 0, false);
  assert.deepEqual(result, { uploaded: 1, failed: 0 });
  assert.deepEqual(uploads, ['first']);
  assert.equal(queue.length, 0);
});
