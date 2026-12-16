const idPattern = /^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)+$/;
const providerIdPattern = /^[a-z][a-z0-9_-]*$/;
const permissionPattern = /^[a-z][a-z0-9_.-]*$/;
const schemaKeywords = new Set([
  'type', 'properties', 'required', 'additionalProperties', 'items', 'minItems', 'maxItems',
  'minLength', 'enum', 'minimum', 'maximum', 'anyOf', 'format', 'description', 'x-cue',
]);
const schemaTypes = new Set(['object', 'array', 'string', 'number', 'integer', 'boolean']);
const schemaFormats = new Set(['date', 'date-time', 'time', 'duration', 'email', 'uri']);

function assertJsonValue(value, label) {
  const seen = new Set();
  const assertValue = (current, path) => {
    if (current === null || typeof current === 'string' || typeof current === 'boolean') return;
    if (typeof current === 'number' && Number.isFinite(current)) return;
    if (!current || typeof current !== 'object' || seen.has(current)
      || (!Array.isArray(current) && Object.getPrototypeOf(current) !== Object.prototype && Object.getPrototypeOf(current) !== null)
      || Object.getOwnPropertySymbols(current).length) {
      throw new TypeError(`${label} contains a non-JSON value at ${path}.`);
    }
    seen.add(current);
    if (Array.isArray(current)) current.forEach((item, index) => assertValue(item, `${path}[${index}]`));
    else for (const [key, item] of Object.entries(current)) assertValue(item, `${path}.${key}`);
    seen.delete(current);
  };
  assertValue(value, '$');
  let serialized;
  try { serialized = JSON.stringify(value); }
  catch (error) { throw new TypeError(`${label} must contain only JSON values.`, { cause: error }); }
  if (!serialized || new TextEncoder().encode(serialized).length > 262144) {
    throw new RangeError(`${label} exceeds the 256 KB limit.`);
  }
  return JSON.parse(serialized);
}

function validateJsonSchema(schema, path = '$.parameters') {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) throw new TypeError(`${path} must be a JSON Schema object.`);
  for (const key of Object.keys(schema)) {
    if (!schemaKeywords.has(key)) throw new TypeError(`${path}.${key} is unsupported.`);
  }
  if (schema.type !== undefined && !schemaTypes.has(schema.type)) throw new TypeError(`${path}.type is unsupported.`);
  if (schema.description !== undefined && typeof schema.description !== 'string') throw new TypeError(`${path}.description must be a string.`);
  if (schema['x-cue'] !== undefined && (!schema['x-cue'] || typeof schema['x-cue'] !== 'object' || Array.isArray(schema['x-cue']))) {
    throw new TypeError(`${path}.x-cue must be an object.`);
  }
  if (schema.format !== undefined && (!schemaFormats.has(schema.format) || schema.type !== 'string')) {
    throw new TypeError(`${path}.format is unsupported for this schema.`);
  }
  if (schema.enum !== undefined && (!Array.isArray(schema.enum) || !schema.enum.length
    || schema.enum.some(value => typeof value !== 'string') || new Set(schema.enum).size !== schema.enum.length)) {
    throw new TypeError(`${path}.enum must contain unique strings.`);
  }
  for (const key of ['minLength', 'minItems', 'maxItems']) {
    if (schema[key] !== undefined && (!Number.isSafeInteger(schema[key]) || schema[key] < 0)) {
      throw new TypeError(`${path}.${key} must be a non-negative integer.`);
    }
  }
  if (schema.minItems !== undefined && schema.maxItems !== undefined && schema.minItems > schema.maxItems) {
    throw new TypeError(`${path}.minItems must not exceed maxItems.`);
  }
  for (const key of ['minimum', 'maximum']) {
    if (schema[key] !== undefined && (typeof schema[key] !== 'number' || !Number.isFinite(schema[key]))) {
      throw new TypeError(`${path}.${key} must be a finite number.`);
    }
  }
  if (schema.minimum !== undefined && schema.maximum !== undefined && schema.minimum > schema.maximum) {
    throw new TypeError(`${path}.minimum must not exceed maximum.`);
  }
  if (schema.type === 'object' || schema.type === undefined) {
    if (schema.properties !== undefined && (!schema.properties || typeof schema.properties !== 'object' || Array.isArray(schema.properties))) {
      throw new TypeError(`${path}.properties must be an object.`);
    }
    if (schema.required !== undefined && (!Array.isArray(schema.required)
      || schema.required.some(key => typeof key !== 'string'
        || (schema.type === 'object' && !Object.hasOwn(schema.properties ?? {}, key)))
      || new Set(schema.required).size !== schema.required.length)) {
      throw new TypeError(`${path}.required must contain unique declared property names.`);
    }
    if (schema.additionalProperties !== undefined && typeof schema.additionalProperties !== 'boolean') {
      throw new TypeError(`${path}.additionalProperties must be a boolean.`);
    }
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new TypeError(`${path}.properties contains an unsafe property name.`);
      validateJsonSchema(child, `${path}.properties.${key}`);
    }
  }
  if (schema.type === 'array') {
    if (!schema.items) throw new TypeError(`${path}.items is required for array schemas.`);
    validateJsonSchema(schema.items, `${path}.items`);
  } else if (schema.items !== undefined) {
    throw new TypeError(`${path}.items is only supported for array schemas.`);
  }
  if (schema.anyOf !== undefined) {
    if (!Array.isArray(schema.anyOf) || schema.anyOf.length < 2) throw new TypeError(`${path}.anyOf must contain at least two schemas.`);
    schema.anyOf.forEach((branch, index) => validateJsonSchema(branch, `${path}.anyOf[${index}]`));
  }
  if (schema.enum !== undefined && schema.type !== 'string') throw new TypeError(`${path}.enum is only supported for strings.`);
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export function toolDefinitionFingerprint(tool) {
  const canonicalize = value => {
    if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
    if (value && typeof value === 'object') return `{${Object.keys(value).sort()
      .map(key => `${JSON.stringify(key)}:${canonicalize(value[key])}`).join(',')}}`;
    return JSON.stringify(value);
  };
  const text = canonicalize(tool);
  let hash = 14695981039346656037n;
  for (let index = 0; index < text.length; index++) {
    hash ^= BigInt(text.charCodeAt(index));
    hash = (hash * 1099511628211n) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, '0');
}

export function validateArguments(schema, value, path = '$') {
  const errors = [];
  function visit(rule, current, currentPath) {
    if (!rule || typeof rule !== 'object' || Array.isArray(rule)) { errors.push(`${currentPath}: invalid schema`); return; }
    if (rule.type === 'object') {
      if (!current || typeof current !== 'object' || Array.isArray(current)) { errors.push(`${currentPath}: expected object`); return; }
      if (Array.isArray(rule.anyOf)) {
        const satisfied = rule.anyOf.some(branch => {
          if (!branch.type && Array.isArray(branch.required)) return branch.required.every(key => key in current);
          const checkpoint = errors.length;
          visit(branch, current, currentPath);
          const valid = errors.length === checkpoint;
          errors.length = checkpoint;
          return valid;
        });
        if (!satisfied) errors.push(`${currentPath}: no anyOf alternative matched`);
      }
      const required = Array.isArray(rule.required) ? rule.required : [];
      for (const key of required) if (!(key in current)) errors.push(`${currentPath}.${key}: required`);
      const properties = rule.properties || {};
      for (const [key, child] of Object.entries(current)) {
        if (!(key in properties)) { if (rule.additionalProperties === false) errors.push(`${currentPath}.${key}: additional property not allowed`); continue; }
        visit(properties[key], child, `${currentPath}.${key}`);
      }
    } else if (rule.type === 'array') {
      if (!Array.isArray(current)) { errors.push(`${currentPath}: expected array`); return; }
      if (rule.minItems !== undefined && current.length < rule.minItems) errors.push(`${currentPath}: too few items`);
      if (rule.maxItems !== undefined && current.length > rule.maxItems) errors.push(`${currentPath}: too many items`);
      if (rule.items) current.forEach((item, index) => visit(rule.items, item, `${currentPath}[${index}]`));
    } else if (rule.type === 'string') {
      if (typeof current !== 'string') errors.push(`${currentPath}: expected string`);
      else { if (rule.minLength !== undefined && current.length < rule.minLength) errors.push(`${currentPath}: too short`); if (rule.enum && !rule.enum.includes(current)) errors.push(`${currentPath}: unsupported value`); }
    } else if (rule.type === 'number' || rule.type === 'integer') {
      if (typeof current !== 'number' || !Number.isFinite(current) || (rule.type === 'integer' && !Number.isInteger(current))) errors.push(`${currentPath}: expected ${rule.type}`);
      else { if (rule.minimum !== undefined && current < rule.minimum) errors.push(`${currentPath}: below minimum`); if (rule.maximum !== undefined && current > rule.maximum) errors.push(`${currentPath}: above maximum`); }
    } else if (rule.type === 'boolean') {
      if (typeof current !== 'boolean') errors.push(`${currentPath}: expected boolean`);
    } else errors.push(`${currentPath}: unsupported JSON Schema type`);
  }
  visit(schema, value, path);
  return { valid: errors.length === 0, errors };
}

export function schemaForPrompt(schema) {
  if (Array.isArray(schema)) return schema.map(schemaForPrompt);
  if (!schema || typeof schema !== 'object') return schema;
  const result = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === 'x-cue' && value && typeof value === 'object' && !Array.isArray(value)) {
      const { acceptedSources, ...promptMetadata } = value;
      if (Object.keys(promptMetadata).length) result[key] = schemaForPrompt(promptMetadata);
    } else {
      result[key] = schemaForPrompt(value);
    }
  }
  return result;
}

export function validateToolDefinition(tool) {
  if (!tool || typeof tool !== 'object' || !idPattern.test(tool.id ?? '')) throw new TypeError('Tool id must be a qualified id such as provider.operation');
  if (typeof tool.providerId !== 'string' || !providerIdPattern.test(tool.providerId)
    || typeof tool.name !== 'string' || !tool.name.trim() || tool.name.length > 200
    || typeof tool.description !== 'string' || !tool.description.trim() || tool.description.length > 4000) {
    throw new TypeError(`Tool ${tool.id} requires a matching providerId, name, and description`);
  }
  if (!tool.parameters || tool.parameters.type !== 'object' || typeof tool.parameters.properties !== 'object') throw new TypeError(`Tool ${tool.id} requires an object JSON Schema`);
  validateJsonSchema(tool.parameters);
  if (!['none', 'required'].includes(tool.confirmation)) throw new TypeError(`Tool ${tool.id} requires a supported confirmation policy`);
  if (tool.keywords !== undefined && (!Array.isArray(tool.keywords) || tool.keywords.some(keyword => typeof keyword !== 'string' || !keyword.trim() || keyword.length > 500))) throw new TypeError(`Tool ${tool.id} has invalid keywords`);
  if (!Array.isArray(tool.examples) || !tool.examples.length || tool.examples.some(example => typeof example === 'string' ? !example.trim() || example.length > 1000 : !example || typeof example.text !== 'string' || !example.text.trim() || example.text.length > 1000)) throw new TypeError(`Tool ${tool.id} requires non-empty example utterances`);
  if (tool.requiredPermissions !== undefined && (!Array.isArray(tool.requiredPermissions) || tool.requiredPermissions.some(permission => typeof permission !== 'string' || !permission))) throw new TypeError(`Tool ${tool.id} has invalid required permissions`);
  if (tool.resultSchema !== undefined && (!tool.resultSchema || typeof tool.resultSchema !== 'object' || Array.isArray(tool.resultSchema))) throw new TypeError(`Tool ${tool.id} has an invalid result schema`);
  assertJsonValue(tool, `Tool ${tool.id}`);
  return tool;
}

export function validateProviderDefinition(provider) {
  if (!provider || typeof provider !== 'object' || Array.isArray(provider)
    || typeof provider.id !== 'string' || !providerIdPattern.test(provider.id)) {
    throw new TypeError('Provider requires a valid id.');
  }
  if (typeof provider.name !== 'string' || !provider.name.trim() || provider.name.length > 200
    || typeof provider.description !== 'string' || !provider.description.trim() || provider.description.length > 4000
    || typeof provider.version !== 'string' || !/^[0-9]+(?:\.[0-9]+){0,2}(?:[-+][a-zA-Z0-9.-]+)?$/.test(provider.version)) {
    throw new TypeError(`Provider ${provider.id} requires a valid name, description, and version.`);
  }
  if (typeof provider.adapter !== 'string' || !providerIdPattern.test(provider.adapter)) {
    throw new TypeError(`Provider ${provider.id} requires a host adapter id.`);
  }
  if (provider.transport !== 'local' && provider.transport !== 'local_mock') {
    throw new TypeError(`Provider ${provider.id} uses an unsupported transport.`);
  }
  if (provider.status !== undefined && !['available', 'disabled'].includes(provider.status)) {
    throw new TypeError(`Provider ${provider.id} has an invalid status.`);
  }
  for (const permissions of [provider.permissions, provider.manifest?.permissions]) {
    if (permissions !== undefined && (!Array.isArray(permissions)
      || permissions.some(permission => typeof permission !== 'string' || !permissionPattern.test(permission)))) {
      throw new TypeError(`Provider ${provider.id} has invalid permission declarations.`);
    }
  }
  const contextSearch = provider.contextSearch ?? provider.manifest?.contextSearch;
  if (contextSearch !== undefined && (!contextSearch || typeof contextSearch !== 'object' || Array.isArray(contextSearch)
    || !Array.isArray(contextSearch.recordTypes) || contextSearch.recordTypes.some(item => typeof item !== 'string' || !item)
    || !Array.isArray(contextSearch.fields) || contextSearch.fields.some(item => typeof item !== 'string' || !item))) {
    throw new TypeError(`Provider ${provider.id} has an invalid context-search declaration.`);
  }
  assertJsonValue(provider, `Provider ${provider.id}`);
  return provider;
}

export class ToolRegistry {
  constructor() { this.tools = new Map(); this.providers = new Map(); }
  registerProvider(provider) {
    if (!provider || typeof provider.id !== 'string' || !providerIdPattern.test(provider.id) || typeof provider.execute !== 'function') throw new TypeError('Provider adapter requires a valid id and execute function');
    if (this.providers.has(provider.id)) throw new Error(`Provider already registered: ${provider.id}`);
    this.providers.set(provider.id, provider);
  }
  registerTool(tool) {
    validateToolDefinition(tool);
    if (!this.providers.has(tool.providerId)) throw new Error(`Tool references an unregistered provider: ${tool.providerId}`);
    if (this.tools.has(tool.id)) throw new Error(`Tool already registered: ${tool.id}`);
    this.tools.set(tool.id, deepFreeze(assertJsonValue(tool, `Tool ${tool.id}`)));
  }
  updateTool(tool) {
    validateToolDefinition(tool);
    const previous = this.tools.get(tool.id);
    if (!previous) throw new Error(`Cannot update an unregistered tool: ${tool.id}`);
    if (previous.providerId !== tool.providerId) throw new Error(`Tool ownership cannot be changed: ${tool.id}`);
    if (!this.providers.has(tool.providerId)) throw new Error(`Tool references an unregistered provider: ${tool.providerId}`);
    if (previous.confirmation === 'required' && tool.confirmation !== 'required') {
      throw new Error(`Tool confirmation policy cannot be weakened: ${tool.id}`);
    }
    if (previous.effect === 'side_effecting' && tool.effect !== 'side_effecting') {
      throw new Error(`Tool effect policy cannot be weakened: ${tool.id}`);
    }
    const requiredPermissions = new Set(tool.requiredPermissions ?? []);
    if ((previous.requiredPermissions ?? []).some(permission => !requiredPermissions.has(permission))) {
      throw new Error(`Tool permissions cannot be removed: ${tool.id}`);
    }
    this.tools.set(tool.id, deepFreeze(assertJsonValue(tool, `Tool ${tool.id}`)));
  }
  removeTool(id) {
    return this.tools.delete(id);
  }
  updateProvider(id, updates) {
    const previous = this.providers.get(id);
    if (!previous) throw new Error(`Cannot update an unregistered provider: ${id}`);
    if (updates.id !== undefined && updates.id !== id) throw new Error(`Provider ID cannot be changed: ${id}`);
    const next = { ...previous, ...updates, id, execute: previous.execute };
    if (next.available !== undefined && typeof next.available !== 'boolean') throw new TypeError(`Provider availability is invalid: ${id}`);
    if (next.permissions !== undefined && (!Array.isArray(next.permissions) || next.permissions.some(permission => typeof permission !== 'string'))) {
      throw new TypeError(`Provider permissions are invalid: ${id}`);
    }
    this.providers.set(id, next);
  }
  setProviderAvailability(id, available) {
    if (typeof available !== 'boolean') throw new TypeError(`Provider availability is invalid: ${id}`);
    this.updateProvider(id, { available });
  }
  removeProvider(id) {
    if (!this.providers.has(id)) return false;
    for (const tool of this.list()) if (tool.providerId === id) this.removeTool(tool.id);
    return this.providers.delete(id);
  }
  get(id) { return this.tools.get(id); }
  getProvider(id) { return this.providers.get(id); }
  list() { return [...this.tools.values()]; }
}
