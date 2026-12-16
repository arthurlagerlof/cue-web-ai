import { handleLandingRequest } from '../../src/site/markdownNegotiation.js';

export default function agentMarkdown(request, context) {
  return handleLandingRequest(request, next => context.next(next));
}
