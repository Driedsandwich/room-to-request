import {
  CreateWebWorkerMLCEngine,
  prebuiltAppConfig,
  type ChatCompletionMessageParam,
  type InitProgressCallback,
} from '@mlc-ai/web-llm';

export const modelId = 'Qwen3-0.6B-q4f16_1-MLC';

export async function startLocalAI(onProgress: InitProgressCallback) {
  const model = prebuiltAppConfig.model_list.find(({ model_id }) => model_id === modelId);
  if (!model) throw new Error('The WebLLM catalog entry is unavailable.');
  const worker = new Worker(new URL('./model-worker.ts', import.meta.url), { type: 'module' });
  try {
    const failed = new Promise<never>((_, reject) => {
      worker.addEventListener('error', () => reject(new Error('The model worker could not start.')), { once: true });
    });
    const loaded = CreateWebWorkerMLCEngine(worker, modelId, {
      appConfig: { ...prebuiltAppConfig, model_list: [model] },
      initProgressCallback: onProgress,
      logLevel: 'ERROR',
    }, { context_window_size: 2048 });
    const engine = await Promise.race([loaded, failed]);

    return {
      async write(messages: ChatCompletionMessageParam[], schema: object) {
        const reply = await engine.chat.completions.create({
          messages,
          response_format: { type: 'json_object', schema: JSON.stringify(schema) },
          extra_body: { enable_thinking: false },
          temperature: 0,
          max_tokens: 300,
        });
        return reply.choices[0]?.message.content ?? '';
      },
      interrupt() { engine.interruptGenerate(); },
    };
  } catch (error) {
    worker.terminate();
    throw error;
  }
}
