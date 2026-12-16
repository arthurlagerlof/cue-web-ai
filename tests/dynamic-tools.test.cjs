const test = require('node:test');
const assert = require('node:assert/strict');

const { UserDatabase } = require('../src/storage/userDatabase.ts');
const { createMemoryStorage } = require('../src/storage/storage.ts');

function fakeEmbed(text) {
  const vector = Array(384).fill(0);
  for (const token of text.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) {
    let hash = 2166136261;
    for (const character of token) hash = Math.imul(hash ^ character.codePointAt(0), 16777619) >>> 0;
    vector[hash % vector.length] += hash & 1 ? 1 : -1;
  }
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return { vector: vector.map(value => value / norm), dimensions: 384 };
}

function providerDefinition() {
  return {
    id: 'dynamic',
    name: 'Dynamic local provider',
    description: 'A host-controlled local provider used to test runtime registration.',
    version: '1.0.0',
    adapter: 'dynamic',
    transport: 'local_mock',
    permissions: [],
    configuration: { local: true },
  };
}

function toolDefinition(id = 'dynamic.lookup', confirmation = 'none') {
  return {
    id,
    providerId: 'dynamic',
    name: 'Search local notes',
    description: 'Search locally stored notes by query.',
    keywords: ['local notes', 'search notes'],
    examples: ['Find a note about gardening'],
    parameters: {
      type: 'object',
      properties: { query: { type: 'string', minLength: 1 } },
      required: ['query'],
      additionalProperties: false,
    },
    confirmation,
    requiredPermissions: [],
  };
}

function executionPlan(tool, id) {
  return {
    schema: 'cue.execution-plan',
    version: 1,
    id,
    conversationId: id,
    originalRequest: 'Use the dynamic local tool',
    status: 'ready',
    operations: [{
      id: `${id}:operation`,
      toolId: tool.id,
      purpose: 'Use the registered dynamic tool',
      arguments: { query: 'gardening' },
      dependsOn: [],
      inputBindings: [],
      conditions: [],
      status: 'pending',
      requiresConfirmation: tool.confirmation === 'required',
    }],
  };
}

async function setup({ confirmation = 'none', embed = async text => fakeEmbed(text) } = {}) {
  const storage = createMemoryStorage();
  const database = await new UserDatabase(storage, false).initialize();
  let initialized = 0;
  let disposed = 0;
  let executions = 0;
  const adapter = {
    id: 'dynamic',
    permissions: [],
    toolPolicies: {
      'dynamic.lookup': { confirmation: 'none', requiredPermissions: [] },
      'dynamic.create': { confirmation: 'required', requiredPermissions: [] },
    },
    supportsTool: id => id === 'dynamic.lookup' || id === 'dynamic.create',
    async initialize() { initialized++; },
    async dispose() { disposed++; },
    async execute() {
      executions++;
      const { createDisplayDocument } = await import('../src/display/document.js');
      return createDisplayDocument({
        id: 'dynamic-success',
        title: 'Dynamic action completed',
        source: { app: 'dynamic', name: 'Dynamic local provider' },
        state: 'success',
        message: 'Completed locally.',
      });
    },
  };
  const { createDatabaseEnvironment } = await import('../src/demo/databaseEnvironment.js');
  const runtime = await createDatabaseEnvironment({
    database,
    trustedAdapters: [adapter],
    embed,
    initializeRetrieval: false,
  });
  await runtime.registerProvider(providerDefinition());
  await runtime.initializeProvider('dynamic');
  await runtime.enableProvider('dynamic');
  const tool = toolDefinition(confirmation === 'required' ? 'dynamic.create' : 'dynamic.lookup', confirmation);
  await runtime.registerTool(tool);
  return { storage, database, runtime, tool, adapter, counts: () => ({ initialized, disposed, executions }) };
}

test('dynamic provider and tool lifecycle updates live registries and retrieval indexes', async () => {
  const { storage, database, runtime, tool, adapter, counts } = await setup();
  assert.equal(runtime.registry.getProvider('dynamic').available, true);
  assert.ok(runtime.exampleIndex.some(entry => entry.toolId === tool.id));
  assert.ok(runtime.lexicalIndex.some(entry => entry.toolId === tool.id));

  await runtime.setToolAvailability(tool.id, false);
  assert.equal(runtime.registry.get(tool.id).available, false);
  assert.ok(!runtime.exampleIndex.some(entry => entry.toolId === tool.id));
  assert.ok(!runtime.lexicalIndex.some(entry => entry.toolId === tool.id));
  await runtime.setToolAvailability(tool.id, true);

  await runtime.disableProvider('dynamic');
  assert.equal(runtime.registry.getProvider('dynamic').available, false);
  assert.ok(!runtime.exampleIndex.some(entry => entry.toolId === tool.id));
  await runtime.enableProvider('dynamic');
  assert.equal(runtime.registry.getProvider('dynamic').available, true);
  assert.ok(runtime.exampleIndex.some(entry => entry.toolId === tool.id));

  const reopenedDatabase = await new UserDatabase(storage, false).initialize();
  const persistedProvider = await reopenedDatabase.getProviderDefinition('dynamic');
  const persistedTool = await reopenedDatabase.getToolDefinition(tool.id);
  assert.equal(persistedProvider.status, 'available');
  assert.equal(persistedProvider.initialized, true);
  assert.equal(persistedTool.id, tool.id);
  const { createDatabaseEnvironment } = await import('../src/demo/databaseEnvironment.js');
  const reopenedRuntime = await createDatabaseEnvironment({
    database: reopenedDatabase,
    trustedAdapters: [adapter],
    embed: async text => fakeEmbed(text),
    initializeRetrieval: false,
  });
  assert.equal(reopenedRuntime.registry.getProvider('dynamic').available, true);
  assert.equal(counts().initialized, 2);
  await reopenedRuntime.ensureRetrieval();
  assert.ok(reopenedRuntime.exampleIndex.some(entry => entry.toolId === tool.id));

  await runtime.removeTool(tool.id);
  assert.equal(runtime.registry.get(tool.id), undefined);
  assert.ok(!runtime.exampleIndex.some(entry => entry.toolId === tool.id));
  assert.equal(await database.getToolDefinition(tool.id), undefined);
  await runtime.removeProvider('dynamic');
  assert.equal(runtime.registry.getProvider('dynamic'), undefined);
  assert.equal(await database.getProviderDefinition('dynamic'), undefined);
  assert.deepEqual(counts(), { initialized: 2, disposed: 2, executions: 0 });
});

test('dynamic registration rejects invalid manifests and permissions not granted by the host', async () => {
  const { runtime } = await setup();
  await assert.rejects(runtime.registerProvider({ ...providerDefinition(), id: 'bad id' }), /valid id/i);
  await assert.rejects(runtime.registerProvider({ ...providerDefinition(), adapter: 'missing' }), /No trusted host adapter/);
  await assert.rejects(runtime.registerTool({
    ...toolDefinition(),
    parameters: { type: 'object', properties: { query: { type: 'string', pattern: '.*' } } },
  }), /unsupported/);
  await assert.rejects(runtime.registerTool({
    ...toolDefinition('dynamic.create', 'required'),
    requiredPermissions: ['network'],
  }), /not granted by its trusted adapter/);
  await assert.rejects(runtime.registerTool(toolDefinition()), /already registered/);
});

test('dynamic tools remain discoverable and executable when embeddings are unavailable', async () => {
  const { runtime, tool, counts } = await setup({
    embed: async () => { throw new Error('offline model unavailable'); },
  });
  const outcome = await runtime.intelligence.handle('Find a note about gardening');
  assert.equal(outcome.kind, 'document');
  assert.equal(outcome.retrieval.toolId, tool.id);
  assert.equal(counts().executions, 1);
});

test('side effects require confirmation and pending plans reject changed or removed tools', async () => {
  const { runtime, tool, counts } = await setup({ confirmation: 'required' });
  const firstPlan = executionPlan(tool, 'confirm-dynamic');
  const pending = await runtime.dispatcher.dispatchPlan(firstPlan);
  assert.equal(pending.state, 'confirmation_required');
  assert.equal(counts().executions, 0);

  const completed = await runtime.dispatcher.dispatchPlan(pending.plan, {
    executionState: pending.executionState,
    confirmed: true,
    confirmedOperationId: pending.pendingConfirmation.operationId,
  });
  assert.equal(completed.state, 'completed');
  assert.equal(counts().executions, 1);

  const stalePlan = await runtime.dispatcher.dispatchPlan(executionPlan(tool, 'stale-dynamic'));
  assert.equal(stalePlan.state, 'confirmation_required');
  await runtime.updateTool({ ...runtime.registry.get(tool.id), description: 'Updated local note search definition.' });
  await assert.rejects(runtime.dispatcher.dispatchPlan(stalePlan.plan, {
    executionState: stalePlan.executionState,
    confirmed: true,
  }), /current registered tool definition/);

  await runtime.removeTool(tool.id);
  await assert.rejects(runtime.dispatcher.dispatchPlan(stalePlan.plan, {
    executionState: stalePlan.executionState,
    confirmed: true,
  }), /currently registered tool/);
  assert.equal(counts().executions, 1);
});
