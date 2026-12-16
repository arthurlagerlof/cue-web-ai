import { ToolDispatcher } from '../intelligence/dispatcher.js';
import { buildToolExampleIndex, buildToolLexicalIndex, ToolIntelligence, EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from '../intelligence/toolIntelligence.js';
import { normalizeArgumentsWithModel } from '../intelligence/argumentNormalization.js';
import { buildProviderDataIndex, searchProviderData as searchLocalProviderData } from '../intelligence/retrieval/providerData.js';
import { discoverTools, discoverToolsLexically } from '../intelligence/retrieval/semanticTools.js';
import { ToolRegistry, validateProviderDefinition, validateToolDefinition } from '../intelligence/toolRegistry.js';
import { START_OVER_TOOL, START_OVER_TOOL_ID } from '../intelligence/builtInTools.js';
import { createDisplayDocument } from '../display/document.js';
import { EMBEDDING_CACHE_VERSION } from '../intelligence/embeddingModel.js';
import toolSeed from '../../data/seed/tool-manifests.json' with { type: 'json' };
import alarmAdapter from '../providers/alarm/index.js';
import ankiAdapter from '../providers/anki/index.js';
import calendarAdapter from '../providers/calendar/index.js';
import knowledgeAdapter from '../providers/knowledge/index.js';
import notificationsAdapter from '../providers/notifications/index.js';
import webAdapter from '../providers/web/index.js';

const providerAdapters = new Map([
  alarmAdapter, ankiAdapter, calendarAdapter, knowledgeAdapter, notificationsAdapter, webAdapter,
].map(adapter => [adapter.id, adapter]));
const packagedToolPolicies = new Map(toolSeed.map(tool => [tool.id, tool]));

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(',')}}`;
  return JSON.stringify(value);
}

function validateToolHostPolicy(tool, adapter) {
  const packaged = packagedToolPolicies.get(tool.id);
  const customPolicy = adapter?.toolPolicies?.[tool.id];
  if (!packaged && (typeof adapter?.supportsTool !== 'function' || adapter.supportsTool(tool.id) !== true)) {
    throw new Error(`Trusted adapter does not support tool ${tool.id}.`);
  }
  const policy = packaged ?? customPolicy ?? { confirmation: 'required', requiredPermissions: [] };
  if (packaged && (tool.providerId !== packaged.providerId
    || tool.confirmation !== packaged.confirmation
    || stableStringify(tool.requiredPermissions ?? []) !== stableStringify(packaged.requiredPermissions ?? [])
    || tool.effect !== packaged.effect)) {
    throw new Error(`Packaged tool security policy does not match the trusted definition: ${tool.id}`);
  }
  if (policy.confirmation === 'required' && tool.confirmation !== 'required') {
    throw new Error(`Tool confirmation policy is weaker than the trusted adapter policy: ${tool.id}`);
  }
  const declared = new Set(tool.requiredPermissions ?? []);
  const granted = new Set(adapter?.permissions ?? []);
  if ((policy.requiredPermissions ?? []).some(permission => !declared.has(permission))
    || [...declared].some(permission => !granted.has(permission))) {
    throw new Error(`Tool requests permissions not granted by its trusted adapter: ${tool.id}`);
  }
}

export async function createDatabaseEnvironment({
  database,
  registryData,
  embed,
  trustedAdapters = [],
  rerankTools,
  onRerankDecision,
  onUsage,
  onToolExecution,
  onIndexStart,
  onStartOver,
  onWarning = undefined,
  normalizeArguments,
  argumentNormalizerEnabled,
  threshold = undefined,
  plausibleThreshold = undefined,
  ambiguityMargin = undefined,
  initialState,
  initializeRetrieval = true,
}) {
  if (!database || typeof database.getRegistryData !== 'function') throw new TypeError('A browser-local database is required.');
  registryData ??= await database.getRegistryData();
  if (!registryData || !Array.isArray(registryData.providers) || !Array.isArray(registryData.tools)) {
    throw new TypeError('The local tool registry is invalid.');
  }
  if (typeof embed !== 'function') throw new TypeError('A browser-side embedding function is required.');
  const config = registryData.toolRetrievalConfig ?? {};
  const minimumScore = threshold ?? config.minimumScore ?? 0.58;
  const plausibleScore = plausibleThreshold ?? config.plausibleScore ?? 0.38;
  const candidateMargin = ambiguityMargin ?? config.ambiguityMargin ?? 0.08;
  const scoring = config.scoring ?? 'weighted-max';
  const weights = config.weights ?? { description: 0.35, keyword: 0.3, example: 0.35 };
  const crossEncoder = config.crossEncoder ?? {};
  const adapters = new Map(providerAdapters);
  for (const adapter of trustedAdapters) {
    if (!adapter || typeof adapter.id !== 'string' || typeof adapter.execute !== 'function') {
      throw new TypeError('A trusted adapter requires an id and execute function.');
    }
    if (adapters.has(adapter.id)) throw new Error(`Trusted adapter already registered: ${adapter.id}`);
    adapters.set(adapter.id, adapter);
  }
  const registry = new ToolRegistry();
  const warnings = [];
  const warn = message => {
    warnings.push(message);
    onWarning?.(message);
  };
  registry.registerProvider({
    id: 'cue',
    available: true,
    canExecute: true,
    permissions: [],
    execute: async toolId => {
      if (toolId !== START_OVER_TOOL_ID) throw new Error(`Unknown Cue control tool: ${toolId}`);
      await onStartOver?.();
      return createDisplayDocument({
        id: 'cue-start-over',
        title: 'Ready for a new request',
        source: { app: 'cue', name: 'Cue' },
        state: 'success',
        message: 'The pending request was cancelled. Say or enter a new request.',
      });
    },
  });
  const validVector = vector => Array.isArray(vector) && vector.length === EMBEDDING_DIMENSIONS
    && vector.every(Number.isFinite) && Math.abs(Math.hypot(...vector) - 1) <= 0.002;
  const embedCached = async (text, purpose = 'request') => {
    const cached = await database.getCachedEmbedding(text, EMBEDDING_MODEL);
    if (cached?.model === EMBEDDING_MODEL && cached.version === EMBEDDING_CACHE_VERSION
      && cached.dimensions === EMBEDDING_DIMENSIONS && validVector(cached.vector)) {
      return { vector: cached.vector, dimensions: cached.dimensions };
    }
    const result = await embed(text, { purpose });
    const vector = Array.isArray(result) ? result : result.vector;
    const dimensions = result.dimensions ?? vector?.length;
    if (dimensions !== EMBEDDING_DIMENSIONS || !validVector(vector)) {
      throw new Error(`Unexpected embedding: expected ${EMBEDDING_DIMENSIONS} finite, normalized dimensions.`);
    }
    await database.cacheEmbedding(text, EMBEDDING_MODEL, dimensions, vector);
    return { vector, dimensions };
  };
  const embedForIndex = text => embedCached(text, 'index');
  let liveRegistryData = registryData;
  let providerDataIndex = [];
  let retrievalReady = false;
  let semanticIndexIncomplete = false;
  const exampleIndex = [];
  const lexicalIndex = [];

  const installRuntimeProvider = provider => {
    validateProviderDefinition(provider);
    const adapter = adapters.get(provider.adapter);
    const initialized = provider.initialized !== false;
    registry.registerProvider({
      id: provider.id,
      available: provider.status === 'available' && initialized && Boolean(adapter),
      canExecute: Boolean(adapter),
      initialized,
      status: provider.status,
      permissions: adapter?.permissions ?? [],
      contextSearch: provider.manifest?.contextSearch ?? provider.contextSearch,
      execute: async (toolId, args, context = {}) => {
        const runtimeProvider = registry.getProvider(provider.id);
        if (!adapter || !runtimeProvider?.canExecute) throw new Error(`No trusted local adapter is registered for ${provider.id}.`);
        if (!runtimeProvider.available) throw new Error(`Provider unavailable: ${provider.id}`);
        const [storedProvider, storedTool] = await Promise.all([
          database.getProviderDefinition(provider.id),
          database.getToolDefinition(toolId),
        ]);
        const registeredTool = registry.get(toolId);
        if (!storedProvider || !storedTool || !registeredTool || storedTool.providerId !== provider.id
          || stableStringify(storedTool) !== stableStringify(registeredTool)) {
          throw new Error(`Tool or provider definition is stale: ${toolId}`);
        }
        if (storedProvider.status !== 'available' || !storedTool.available) {
          throw new Error(`Provider or tool unavailable: ${toolId}`);
        }
        validateToolHostPolicy(storedTool, adapter);
        let result;
        const startedAt = performance.now();
        let succeeded = false;
        try {
          result = await database.executeRegisteredTool(
            storedTool,
            storedProvider,
            args,
            context,
            () => adapter.execute(toolId, args, {
              database,
              providerId: provider.id,
              configuration: storedProvider.configuration,
            }),
            adapter.permissions ?? [],
          );
          succeeded = true;
        } catch (error) {
          await onUsage?.('failures');
          throw error;
        } finally {
          onToolExecution?.(performance.now() - startedAt, succeeded);
        }
        await onUsage?.('executions');
        await onUsage?.('successes');
        if (storedTool.confirmation === 'required' && retrievalReady) await refreshIndexes();
        return result;
      },
    });
  };

  for (const provider of registryData.providers) {
    try {
      installRuntimeProvider(provider);
    } catch (error) {
      warn(`Provider '${provider?.id ?? 'unknown'}' was not registered: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  for (const tool of registryData.tools) {
    try {
      validateToolDefinition(tool);
      const provider = registry.getProvider(tool.providerId);
      const adapter = provider && adapters.get(registryData.providers.find(item => item.id === tool.providerId)?.adapter);
      if (!provider) throw new Error(`Tool references an unknown provider: ${tool.id}`);
      validateToolHostPolicy(tool, adapter);
      registry.registerTool(tool);
    } catch (error) {
      warn(`Tool '${tool?.id ?? 'unknown'}' was not registered: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  for (const provider of registryData.providers) {
    const adapter = adapters.get(provider.adapter);
    if (provider.status !== 'available' || provider.initialized !== true || typeof adapter?.initialize !== 'function') continue;
    try {
      await adapter.initialize({ provider, database });
    } catch (error) {
      await database.setProviderInitialized(provider.id, false);
      registry.updateProvider(provider.id, { initialized: false, available: false });
      warn(`Provider '${provider.id}' could not be initialized: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  registry.registerTool(START_OVER_TOOL);

  async function refreshIndexes() {
    const finishIndex = onIndexStart?.();
    try {
      const fresh = await database.getRegistryData();
      const tools = registry.list().filter(tool => tool.id !== START_OVER_TOOL_ID
        && tool.available !== false && registry.getProvider(tool.providerId)?.available !== false);
      const nextLexical = buildToolLexicalIndex(tools);
      const nextSemantic = [];
      const failures = [];
      for (const tool of tools) {
        try {
          nextSemantic.push(...await buildToolExampleIndex([tool], embedForIndex));
        } catch (error) {
          failures.push(error instanceof Error ? error.message : String(error));
        }
      }
      const availableProviders = fresh.providers.filter(provider => {
        const runtimeProvider = registry.getProvider(provider.id);
        return provider.status === 'available' && runtimeProvider?.available !== false;
      });
      providerDataIndex = await buildProviderDataIndex({
        providers: availableProviders,
        data: fresh.data,
        embed: embedForIndex,
        dimensions: EMBEDDING_DIMENSIONS,
        onEmbeddingError: error => failures.push(error instanceof Error ? error.message : String(error)),
      });
      exampleIndex.splice(0, exampleIndex.length, ...nextSemantic);
      lexicalIndex.splice(0, lexicalIndex.length, ...nextLexical);
      Object.assign(liveRegistryData, fresh);
      const expected = tools.reduce((count, tool) => count + 1 + (tool.keywords?.length ?? 0) + (tool.examples?.length ?? 0), 0);
      semanticIndexIncomplete = nextSemantic.length < expected;
      retrievalReady = true;
      if (failures.length) warn(`MiniLM indexing was unavailable for some entries; browser-local lexical retrieval remains active. ${failures[0]}`);
    } finally {
      finishIndex?.();
    }
  }

  const ensureRetrieval = async () => {
    if (!retrievalReady) await refreshIndexes();
  };
  const prepareStartOver = async () => {
    if (exampleIndex.some(item => item.toolId === START_OVER_TOOL_ID)) return;
    try {
      exampleIndex.push(...await buildToolExampleIndex([START_OVER_TOOL], embedForIndex));
    } catch (error) {
      warn(`Cue control embedding unavailable; lexical retrieval remains active. ${error instanceof Error ? error.message : String(error)}`);
    }
    lexicalIndex.push(...buildToolLexicalIndex([START_OVER_TOOL]));
  };
  if (initializeRetrieval) await ensureRetrieval();

  const dispatcher = new ToolDispatcher(registry, { maxOperations: config.maxOperations ?? 8 });
  const intelligence = new ToolIntelligence({
    registry,
    dispatcher,
    embed: embedCached,
    examples: exampleIndex,
    lexicalExamples: lexicalIndex,
    rerankTools,
    onRerankDecision,
    rerankMinimumScore: crossEncoder.minimumScore ?? 0.20,
    rerankMargin: crossEncoder.margin ?? 0.10,
    prepareStartOver,
    threshold: minimumScore,
    plausibleThreshold: plausibleScore,
    ambiguityMargin: candidateMargin,
    scoring,
    weights,
    topK: config.topK ?? 5,
    maxOperations: config.maxOperations ?? 8,
    initialState,
    argumentNormalizerEnabled,
    normalizeArguments: normalizeArguments
      ? input => normalizeArgumentsWithModel(input, { generate: normalizeArguments, includeProviderEvidence: false })
      : undefined,
    searchTools: async (vector, options = {}) => {
      if (!retrievalReady) await ensureRetrieval();
      if (semanticIndexIncomplete && Array.isArray(vector)) await refreshIndexes();
      const candidates = discoverTools(vector, exampleIndex, {
        limit: options.limit ?? config.topK ?? 5,
        threshold: options.threshold ?? plausibleScore,
        strategy: options.scoring ?? scoring,
        weights: options.weights ?? weights,
      });
      if (!semanticIndexIncomplete || !options.query) return candidates;
      const fullyIndexed = new Set(exampleIndex.map(item => item.toolId));
      const lexical = discoverToolsLexically(options.query, lexicalIndex, {
        limit: options.limit ?? config.topK ?? 5,
        threshold: options.threshold ?? plausibleScore,
        strategy: options.scoring ?? scoring,
        weights: options.weights ?? weights,
      }).filter(item => !fullyIndexed.has(item.toolId));
      return [...candidates, ...lexical].sort((a, b) => b.score - a.score).slice(0, options.limit ?? config.topK ?? 5);
    },
    searchProviderData: async (vector, providerIds, queryText) => searchLocalProviderData(vector, providerDataIndex, {
      providerIds,
      queryText,
      limit: 3,
      threshold: 0.3,
    }),
  });

  const providerDefinition = async providerId => {
    const provider = await database.getProviderDefinition(providerId);
    if (!provider) throw new Error(`Provider is not registered: ${providerId}`);
    validateProviderDefinition(provider);
    const adapter = adapters.get(provider.adapter);
    if (!adapter) throw new Error(`No trusted host adapter is available for ${provider.adapter}.`);
    return { provider, adapter };
  };
  const refreshRegistrySnapshot = async () => {
    Object.assign(liveRegistryData, await database.getRegistryData());
  };
  const refreshAfterRegistryChange = async () => {
    await refreshRegistrySnapshot();
    await refreshIndexes();
  };

  async function registerProvider(definition) {
    validateProviderDefinition(definition);
    if (!adapters.has(definition.adapter)) throw new Error(`No trusted host adapter is available for ${definition.adapter}.`);
    const stored = await database.registerProviderDefinition(definition);
    try {
      installRuntimeProvider(stored);
    } catch (error) {
      await database.removeProviderDefinition(stored.id);
      throw error;
    }
    await refreshAfterRegistryChange();
    return registry.getProvider(stored.id);
  }

  async function initializeProvider(providerId) {
    const { provider, adapter } = await providerDefinition(providerId);
    await adapter.initialize?.({ provider, database });
    const initialized = await database.setProviderInitialized(providerId, true);
    registry.updateProvider(providerId, { initialized: true, contextSearch: initialized.manifest?.contextSearch ?? initialized.contextSearch });
    await refreshAfterRegistryChange();
    return initialized;
  }

  async function enableProvider(providerId) {
    const { provider } = await providerDefinition(providerId);
    if (provider.initialized !== true) await initializeProvider(providerId);
    const updated = await database.setProviderStatus(providerId, 'available');
    registry.updateProvider(providerId, {
      status: 'available',
      available: true,
      contextSearch: updated.manifest?.contextSearch ?? updated.contextSearch,
    });
    await refreshAfterRegistryChange();
    return updated;
  }

  async function disableProvider(providerId) {
    const { provider, adapter } = await providerDefinition(providerId);
    const updated = await database.setProviderStatus(providerId, 'disabled');
    registry.updateProvider(providerId, { status: 'disabled', available: false });
    await refreshAfterRegistryChange();
    if (provider.initialized === true) await adapter.dispose?.({ provider, database });
    return updated;
  }

  async function removeProvider(providerId, options = {}) {
    if (providerId === 'cue') throw new Error('The built-in Cue provider cannot be removed.');
    const { provider, adapter } = await providerDefinition(providerId);
    await database.setProviderStatus(providerId, 'disabled');
    registry.updateProvider(providerId, { status: 'disabled', available: false });
    await refreshAfterRegistryChange();
    if (provider.initialized === true) await adapter.dispose?.({ provider, database });
    await database.removeProviderDefinition(providerId, options);
    registry.removeProvider(providerId);
    await refreshAfterRegistryChange();
    return true;
  }

  async function updateProvider(definition) {
    validateProviderDefinition(definition);
    const { provider } = await providerDefinition(definition.id);
    if (definition.adapter !== provider.adapter) throw new Error('Provider adapter cannot be changed in place.');
    const updated = await database.updateProviderDefinition(definition);
    registry.updateProvider(definition.id, { contextSearch: updated.manifest?.contextSearch ?? updated.contextSearch });
    await refreshAfterRegistryChange();
    return updated;
  }

  async function registerTool(definition) {
    validateToolDefinition(definition);
    const { adapter } = await providerDefinition(definition.providerId);
    validateToolHostPolicy(definition, adapter);
    const stored = await database.registerToolDefinition(definition);
    registry.registerTool(stored);
    await refreshAfterRegistryChange();
    return registry.get(stored.id);
  }

  async function updateTool(definition) {
    validateToolDefinition(definition);
    const current = registry.get(definition.id);
    if (!current) throw new Error(`Cannot update an unregistered tool: ${definition.id}`);
    const { adapter } = await providerDefinition(current.providerId);
    validateToolHostPolicy(definition, adapter);
    const stored = await database.updateToolDefinition(definition);
    registry.updateTool(stored);
    await refreshAfterRegistryChange();
    return registry.get(stored.id);
  }

  async function setToolAvailability(toolId, available) {
    const current = registry.get(toolId);
    if (!current) throw new Error(`Cannot update an unregistered tool: ${toolId}`);
    const stored = await database.setToolAvailability(toolId, available);
    registry.updateTool(stored);
    await refreshAfterRegistryChange();
    return registry.get(toolId);
  }

  async function removeTool(toolId) {
    if (toolId === START_OVER_TOOL_ID) throw new Error('The built-in Cue control tool cannot be removed.');
    if (!registry.get(toolId)) return false;
    await database.removeToolDefinition(toolId);
    registry.removeTool(toolId);
    await refreshAfterRegistryChange();
    return true;
  }

  return {
    registry,
    dispatcher,
    intelligence,
    exampleIndex,
    lexicalIndex,
    ensureRetrieval,
    refreshIndexes,
    registerProvider,
    initializeProvider,
    enableProvider,
    disableProvider,
    removeProvider,
    updateProvider,
    registerTool,
    updateTool,
    setToolAvailability,
    removeTool,
    get providerDataIndex() { return providerDataIndex; },
    get providers() { return liveRegistryData.providers; },
    get data() { return liveRegistryData.data; },
    get demoClock() { return liveRegistryData.demoClock; },
    get registryData() { return liveRegistryData; },
    get warnings() { return [...warnings]; },
  };
}
