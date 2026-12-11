import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { analyzeNote, MAX_NOTE_LENGTH } from '../src/rules.mjs';

const server = new McpServer({ name: 'room-to-request', version: '1.0.0' });
const audience = z.enum(['work', 'school']);
server.registerTool('analyze_adjustments', {
  description: 'Find suggested English workplace or classroom adjustments and list matched health terms. Run locally with deterministic rules.',
  inputSchema: { text: z.string().max(MAX_NOTE_LENGTH), audience },
  outputSchema: {
    audience,
    requests: z.array(z.object({ id: z.string(), label: z.string() })),
    removedTerms: z.array(z.string()),
  },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}, (input) => {
  const result = analyzeNote(input);
  return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result };
});

await server.connect(new StdioServerTransport());
