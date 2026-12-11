// The browser, CLI, and MCP all use these rules. Inputs never become draft text.
export const MAX_NOTE_LENGTH = 1000;
export const audiences = {
  work: { recipient: 'my manager', greeting: 'Hi,', setting: 'meetings', subject: 'A small adjustment for meetings' },
  school: { recipient: 'my teacher', greeting: 'Hello,', setting: 'class', subject: 'A small adjustment for class' },
};

export const catalog = {
  seat_near_exit: {
    label: 'Sit near the door',
    match: /\b(?:sit|seat(?:ing)?|desk|move)\b.{0,35}\b(?:near|by|closer to|next to)\b.{0,12}\b(?:door|exit|doorway)\b|\b(?:door|exit)[ -]side (?:seat|desk)\b/i,
    lines: () => ['Could I sit near the door?', 'Would it be possible to sit near the door?'],
  },
  aisle_seat: {
    label: 'Use an aisle seat',
    match: /\baisle seat\b|\bsit (?:on|by|near) the aisle\b/i,
    lines: () => ['Could I sit on the aisle?', 'Would an aisle seat be available for me?'],
  },
  fan: {
    label: 'Use a small fan',
    match: /\b(?:a fan|small fan|desk fan|portable fan|table fan|desktop fan|personal fan)\b/i,
    lines: () => ['Could I use a small fan at my seat?', 'Would it be possible to use a small fan at my seat?'],
  },
  airflow: {
    label: 'Improve airflow',
    match: /\b(?:more|better|improve|increase) (?:the )?(?:airflow|ventilation)\b|\b(?:open(?:ing)?|crack(?:ing)?) (?:a|the) window\b/i,
    lines: ({ setting }) => [`Could we improve the airflow during ${setting}?`, 'Would it be possible to improve the airflow in the room?'],
  },
  speak_earlier: {
    label: 'Speak earlier',
    match: /\b(?:speak(?:ing)?|present(?:ing)?|give (?:my|the) (?:update|presentation)|share (?:my|the) update|(?:my|the) (?:update|presentation))\b.{0,36}\b(?:early|earlier|first|sooner)\b|\bearlier (?:agenda slot|speaking slot|turn to speak)\b/i,
    lines: ({ setting }) => [`Could I speak earlier during ${setting}?`, `Would it be possible to move my speaking turn earlier in ${setting}?`],
  },
  brief_break: {
    label: 'Take a brief break',
    match: /\b(?:brief|short|quick) break\b|\bstep out (?:briefly|for (?:a moment|a minute|a few minutes))\b/i,
    lines: ({ setting }) => [`Could I take a brief break during ${setting} if needed?`, `Would it be possible to step out briefly during ${setting} if needed?`],
  },
  written_materials: {
    label: 'Get materials in advance',
    match: /\b(?:agenda|materials|slides|instructions|notes)\b.{0,25}\b(?:ahead of time|in advance|beforehand|before (?:the |our )?(?:meeting|class))\b/i,
    lines: ({ setting }) => [`Could I get the materials before ${setting}?`, `Would you be able to share the materials ahead of ${setting}?`],
  },
};

const medicalTerms = /\b(?:peri[ -]?menopaus(?:al|e)|post[ -]?menopaus(?:al|e)|menopaus(?:al|e)|endometriosis|polycystic ovary syndrome|PCOS|PMDD|ADHD|diabetes|migraine(?:s)?|insomnia|anxiety|depression|asthma|epilepsy|diagnos(?:is|ed|es|tic)|hormone replacement therapy|HRT|hot flush(?:es)?|hot flash(?:es)?|night sweat(?:s)?)\b/giu;
const negation = /\b(?:not|no|never|cannot|can’t|can't|don’t|don't|doesn’t|doesn't|wouldn’t|wouldn't|avoid|without)\b/i;
const requestCue = /\b(?:could|can|may|would|want|like|need|prefer|please|request|ask|hope|help|allow|let|able|wish|looking for|instead|rather|should|possible)\b/i;

export function isAudience(value) {
  return typeof value === 'string' && Object.hasOwn(audiences, value);
}

export function analyzeNote({ text, audience }) {
  if (typeof text !== 'string' || text.length > MAX_NOTE_LENGTH) {
    throw new TypeError(`text must be a string of up to ${MAX_NOTE_LENGTH} UTF-16 code units`);
  }
  if (!isAudience(audience)) throw new TypeError('audience must be "work" or "school"');

  const hits = [...text.matchAll(medicalTerms)];
  const terms = new Map();
  for (const [term] of hits) terms.set(term.toLowerCase(), terms.get(term.toLowerCase()) ?? term);
  const working = text.replace(medicalTerms, ' ');
  const clauses = working
    .split(/(?:[.!?;\n]|\bbut\b|\bhowever\b|,?\s+\band\b\s+(?=(?:(?:I|we)\s+)?(?:could|can|may|would|need|want|please|prefer)\b))/i)
    .map((clause) => clause.trim())
    .filter(Boolean);

  const requests = Object.entries(catalog)
    .filter(([, rule]) => clauses.some((clause) => {
      if (negation.test(clause)) return false;
      const match = clause.match(rule.match);
      return match && (requestCue.test(clause) || clause.length <= match[0].length + 4);
    }))
    .map(([id, rule]) => ({ id, label: rule.label }));

  return { audience, requests, removedTerms: [...terms.values()] };
}
