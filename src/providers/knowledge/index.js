import { card, document, empty, matches, words } from '../common.js';

const providerId = 'knowledge';
const providerName = 'Cue knowledge sample';

export default {
  id: 'knowledge',
  async execute(toolId, arguments_, { database }) {
    if (toolId === 'cue.search_docs') {
      const terms = new Set(words(arguments_.query));
      terms.delete('cue');
      const found = (await database.getRecords(providerId, 'cueDocs'))
        .map(item => ({
          item,
          score: [...new Set(words([item.title, item.content, ...(item.keywords ?? [])].join(' ')))].filter(term => terms.has(term)).length,
        }))
        .filter(result => result.score > 0)
        .sort((left, right) => right.score - left.score)
        .slice(0, 4)
        .map(result => result.item);
      if (!found.length) return empty('cue', 'Cue documentation', 'Cue documentation', arguments_.query);
      const documents = found.map(({ title, content, source }) => ({ title, content, source }));
      return {
        document: document('cue', 'Cue documentation', 'Cue documentation', found.map(item =>
          card(item.title, item.content, item.source),
        )),
        data: { documents },
      };
    }
    if (toolId !== 'knowledge.search') throw new Error(`Unsupported Knowledge tool: ${toolId}`);
    const query = arguments_.query;
    const found = (await database.getRecords(providerId, 'documents')).filter(item =>
      matches(query, [item.title ?? '', item.excerpt ?? '', item.language ?? '', ...(item.keywords ?? [])]));
    if (!found.length) return empty(providerId, providerName, 'Knowledge base', query);
    const elements = found.map(item => card(item.title, item.excerpt, `${String(item.language ?? 'en').toUpperCase()} · ${item.source?.name ?? ''} · ${item.source?.ref ?? ''}`));
    return document(providerId, providerName, 'Knowledge base', elements);
  },
};
