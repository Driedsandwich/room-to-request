import { audiences, catalog, isAudience } from './rules.mjs';

const system = 'Compose a courteous English adjustment request. Choose exactly one of the offered sentences for each field. Return one JSON object with those fields in order and no other text. Keep the wording natural for the recipient.';

export function draftRequest(audience, ids) {
  if (!isAudience(audience)) throw new TypeError('Unknown audience');
  if (!ids.length || ids.some((id) => !Object.hasOwn(catalog, id)) || new Set(ids).size !== ids.length) {
    throw new TypeError('Select at least one valid adjustment');
  }
  const context = audiences[audience];
  const options = {
    opening: [
      `I’d like to ask about a few small changes for ${context.setting}.`,
      `I’d like to discuss a small adjustment for ${context.setting}.`,
    ],
    ...Object.fromEntries(ids.map((id) => [id, catalog[id].lines(context)])),
    closing: ['Thank you for considering my request.', 'Thank you for taking the time to consider this.'],
  };
  if (ids.length === 1) {
    options.opening[0] = `I’d like to ask about one small change for ${context.setting}.`;
  } else {
    options.opening[1] = `Could we discuss a few adjustments for ${context.setting}?`;
  }
  const schema = {
    type: 'object',
    properties: Object.fromEntries(Object.entries(options).map(([key, values]) => [key, {
      type: 'string',
      enum: values,
    }])),
    required: Object.keys(options),
    additionalProperties: false,
  };
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: `The recipient is ${context.recipient}. Choose from these exact sentences:\n${JSON.stringify(options)}` },
  ];
  return { schema, messages, options };
}

export function validateDraft(reply, options) {
  const response = JSON.parse(reply.trim().replace(/^<think>\s*<\/think>\s*/, ''));
  if (!response || Array.isArray(response) || typeof response !== 'object'
    || Object.keys(response).length !== Object.keys(options).length
    || !Object.entries(options).every(([key, values]) => Object.hasOwn(response, key) && values.includes(response[key]))) {
    throw new TypeError('The model did not produce the requested adjustment draft');
  }
  return response;
}

export function renderDraft(audience, ids, lines) {
  if (!ids.length) return '';
  // A cached example can be reassembled as its checkboxes change.
  const context = audiences[audience];
  const availableOpenings = draftRequest(audience, ids).options.opening;
  const opening = availableOpenings.includes(lines.opening) ? lines.opening : '';
  return [
    context.greeting,
    opening,
    ids.map((id) => `• ${lines[id]}`).join('\n'),
    lines.closing,
  ].filter(Boolean).join('\n\n');
}
