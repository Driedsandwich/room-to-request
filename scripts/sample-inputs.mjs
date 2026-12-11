import { fixtures } from '../src/fixtures.mjs';
import { analyzeNote } from '../src/rules.mjs';
import { draftRequest } from '../src/draft.mjs';

const inputs = Object.fromEntries(Object.entries(fixtures).map(([audience, text]) => {
  const ids = analyzeNote({ audience, text }).requests.map(({ id }) => id);
  return [audience, draftRequest(audience, ids)];
}));
process.stdout.write(JSON.stringify(inputs));
