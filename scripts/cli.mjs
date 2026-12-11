import { readFileSync } from 'node:fs';
import { analyzeNote } from '../src/rules.mjs';

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const result = analyzeNote(input);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
} catch (error) {
  process.stderr.write(`Room to Request: ${error.message}\n`);
  process.exitCode = 1;
}
