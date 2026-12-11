# Room to Request

**Women's Health & Wellness**

When menopause disrupts a meeting, a woman may find it hard to ask for a practical change without explaining private health details. Room to Request gives her a private place to turn everyday needs such as sitting near a door, using a fan or speaking earlier into a note for her manager. Students can use the same workflow to draft a request for a teacher. The app is free.

## Try it in 30 seconds

1. Press **Try a sample**. The page brings the draft into view and shows how many requests are in it. On desktop, the private note and the manager-facing draft appear side by side.
2. Look for the struck-through health term under **Left out of the draft**. Uncheck **Use a small fan** and watch that sentence disappear from the draft.
3. Select **School** for the teacher-facing sample. **Clear note** removes the note, exclusions, checked adjustments and draft from the tab.

## Draft a request on your device

Choose **Work** or **School** and describe the practical changes in English. Click **Review suggested requests**, check the items you want and add any supported changes the rules missed. Click **Enable local AI**, then **Write draft** when the model is ready. Review the draft before copying it. You decide where to paste it.

In **Sample mode**, you can try a sample draft or review suggested requests from your own note right away. Enable local AI to write a new draft from your own note on this device. The first model download is about 350 MB, including MLC model shards totaling 335,372,288 bytes. The page stays in Sample mode while the model loads and when the browser lacks compatible WebGPU. Live drafting requires secure-context WebGPU with `shader-f16`.

## Where AI fits

- Deterministic rules extract a checklist from the English note and show matched health terms kept out of the draft. They run in the browser, Node CLI, and MCP server. They give people control over which of the seven supported adjustment types to request.
- WebLLM runs the text model in a browser worker. The model receives only the selected neutral adjustments, approved wording options and a work or school setting. It chooses an opening, a sentence per selected adjustment, and a closing. A schema constrains decoding and a second exact match validates the result before rendering.
- Selected WebLLM 0.2.89 preset `Qwen3-0.6B-q4f16_1-MLC` (0.6B parameters, 1,403.34 MB catalog-estimated VRAM) for instruction following with a compact footprint. Passed over `Qwen2.5-0.5B-Instruct-q4f16_1-MLC` (smaller, older instruct model) and `Qwen3-0.6B-q4f32_1-MLC` (1,924.98 MB catalog estimate). [Published WebLLM package](https://www.npmjs.com/package/@mlc-ai/web-llm/v/0.2.89), [Qwen model card](https://huggingface.co/Qwen/Qwen3-0.6B), [MLC package](https://huggingface.co/mlc-ai/Qwen3-0.6B-q4f16_1-MLC).

No account, server inference, key, tracking, ad, or remote font is used. Apart from loading the static site, the app contacts outside hosts only when fetching model artifacts after you enable local AI. Model artifacts may be cached in your browser. The note and the draft stay on your device and clear from the app when you reload or close the tab. **Copy draft** puts the subject and message on your device’s clipboard. Nothing is sent to the recipient.

## How the samples were made

The two answers in `src/sample-drafts.json` were generated on an Intel N100 CPU from the official Qwen/Qwen3-0.6B checkpoint, the same upstream model identified by the MLC model card. The CPU run used FP32 and greedy decoding in non-thinking mode, constrained to the same allowed sentences as browser decoding. The quantized browser model can make other valid choices. Unchecking an item in a sample reassembles only the stored model sentences that apply. [Pinned CPU checkpoint](https://huggingface.co/Qwen/Qwen3-0.6B/tree/c1899de289a04d12100db370d81485cdf75e47ca).

From the project root, install the Node dependencies with `npm ci`. Use Python 3.12 and uv to reproduce the samples, and keep the downloaded checkpoint outside the repo.

```sh
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python --torch-backend cpu "torch==2.11.0" "transformers==4.57.6"
.venv/bin/hf download Qwen/Qwen3-0.6B config.json generation_config.json model.safetensors tokenizer.json tokenizer_config.json \
  --revision c1899de289a04d12100db370d81485cdf75e47ca --local-dir ../qwen3-cpu
HF_HUB_OFFLINE=1 .venv/bin/python scripts/generate-samples.py ../qwen3-cpu
npm run build
```

## Build and host

The app uses Vite, TypeScript, browser-native controls and CSS, and a separate WebLLM worker loaded on request. The Vite base is relative, so the same `dist/` can be served at a site root or at `/<repo>/`.

```sh
npm ci
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

`npm run build` type-checks the TypeScript (`tsc --noEmit`) before Vite builds the site.

Use Node 22.13+ or a newer supported Node release. For development, start Vite with `npm run dev`. The Playwright suite serves the built files under `/room-to-request/`. To preview an existing build, run `node tests/serve-dist.mjs` and open `http://127.0.0.1:4173/room-to-request/`. A machine with an installed Chromium can set `CHROMIUM_EXECUTABLE` when running the browser tests.

After you review and upload the project, choose **GitHub Actions** as the source in the repository’s **Settings → Pages**. Run **Deploy Room to Request to Pages** from the Actions tab. The included workflow builds and uploads only `dist/` when manually dispatched. It reports the public site URL on successful deployment. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Local agent tools

The page head links to [llms.txt](./public/llms.txt) and [agent.json](./public/agent.json). They are served at the site's root path, including under `/<repo>/`. Both Node interfaces import `src/rules.mjs` directly. Their JSON output contains request IDs and labels and any matched terms. Use sample text when testing an agent client.

```sh
node scripts/cli.mjs <<'JSON'
{"text":"Could I use a small fan at my seat?","audience":"work"}
JSON
```

For MCP, install dependencies with `npm ci` and launch the server over stdio from the repository root. In a client that starts subprocesses from a different directory, use the absolute path to the script.

```json
{
  "mcpServers": {
    "room-to-request": {
      "command": "node",
      "args": ["/absolute/path/to/room-to-request/scripts/mcp.mjs"]
    }
  }
}
```

Call `analyze_adjustments` with the same JSON fields. The server returns `audience`, `requests`, and `removedTerms`.

## Scope and limits

This is a writing aid for everyday requests. It offers no diagnoses, medical or legal advice, or guarantees of safety, approval or other outcomes. The rule vocabulary covers seven request types and can miss English phrasing or recognize it in the wrong context. The excluded-terms list only shows known matches. The draft always uses approved neutral wording and you should review it before sharing.

## AI disclosure and licenses

AI tools assisted with the code, visual concepts and documentation. The design boards were created with a built-in image generation tool. The sample request bodies were generated with Qwen3 as described above.

| Component | License |
| --- | --- |
| Room to Request source | [MIT](./LICENSE) |
| Qwen3-0.6B source and its MLC quantization | [Apache-2.0](https://huggingface.co/Qwen/Qwen3-0.6B/blob/main/LICENSE) |
| WebLLM and its MLC runtime | [Apache-2.0](./public/web-llm-LICENSE.txt) |
| MCP TypeScript SDK and Zod | [MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE), [MIT](https://github.com/colinhacks/zod/blob/main/LICENSE) |
| Vite | [MIT](https://github.com/vitejs/vite/blob/main/LICENSE.md) |
| TypeScript and Playwright | [Apache-2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt), [Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE) |
| CPU sample tooling, Transformers and PyTorch | [Apache-2.0](https://github.com/huggingface/transformers/blob/main/LICENSE), [BSD-3-Clause](https://github.com/pytorch/pytorch/blob/main/LICENSE) |

## Submission description

**Room to Request** helps women navigating menopause at work and students asking for a change in class turn private notes into practical requests. Try a sample note to see which health terms stay behind, choose adjustments such as seating or airflow, and get a short draft addressed to a manager or teacher. The free app runs its checklist and language model on the device. The rules are also available through a local CLI and MCP tool.

**Category** — Women's Health & Wellness. **AI disclosure** — AI tools assisted development and design. A small Qwen3 model drafts the wording locally.
