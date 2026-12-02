export const START_OVER_TOOL_ID = 'cue.start_over';

export const START_OVER_TOOL = {
  id: START_OVER_TOOL_ID,
  providerId: 'cue',
  name: 'Start over',
  description: 'Cancel the pending request or clarification so the user can begin a new request. Use when they want to stop, abandon, discard, reset, or start fresh instead of continuing the current request.',
  parameters: { type: 'object', properties: {}, required: [], additionalProperties: false },
  confirmation: 'none',
  keywords: ['cancel pending request', 'reset conversation', 'discard current task', 'start a new request'],
  examples: [
    'Start over',
    'Stop this thread',
    'No, start over',
    'I want to abandon this request',
    'Forget that and let me ask something else',
    'Cancel what we are doing and start fresh',
  ],
};
