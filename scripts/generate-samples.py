"""Generate the two fictional drafts entirely on CPU from an official Qwen snapshot."""
import argparse
import itertools
import json
from pathlib import Path
import subprocess
import time

import torch
import transformers


def generate(model, tokenizer, request):
    # Constrain decoding to the same allowed sentence combinations as the browser.
    # The model scores every allowed next token. There are no preselected sentences.
    inputs = tokenizer.apply_chat_template(
        request["messages"], tokenize=True, return_dict=True, return_tensors="pt",
        add_generation_prompt=True, enable_thinking=False,
    )
    start = inputs["input_ids"].shape[1]
    options = request["options"]
    trie = {}
    for sentences in itertools.product(*options.values()):
        reply = json.dumps(dict(zip(options, sentences)), ensure_ascii=False, separators=(",", ":"))
        tokens = tokenizer.encode(reply, add_special_tokens=False)
        node = trie
        for token in [*tokens, tokenizer.eos_token_id]:
            node = node.setdefault(token, {})

    def allowed_tokens(_batch, tokens):
        node = trie
        for token in tokens[start:].tolist():
            node = node[token]
        return list(node)

    with torch.inference_mode():
        result = model.generate(
            **inputs, max_new_tokens=256, do_sample=False, prefix_allowed_tokens_fn=allowed_tokens,
            pad_token_id=tokenizer.eos_token_id,
        )
    raw = tokenizer.decode(result[0, start:], skip_special_tokens=True)
    return json.loads(raw)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model_dir", type=Path, help="Local Qwen/Qwen3-0.6B snapshot directory")
    parser.add_argument("--output", type=Path, default=Path("src/sample-drafts.json"))
    parser.add_argument("--threads", type=int, default=4)
    args = parser.parse_args()
    torch.set_num_threads(args.threads)
    requests = json.loads(subprocess.check_output(["node", "scripts/sample-inputs.mjs"]))
    started = time.monotonic()
    tokenizer = transformers.AutoTokenizer.from_pretrained(args.model_dir, local_files_only=True)
    model = transformers.AutoModelForCausalLM.from_pretrained(
        args.model_dir, local_files_only=True, dtype=torch.float32,
    ).to("cpu").eval()
    print(f"Weights ready on CPU after {time.monotonic() - started:.2f} s", flush=True)
    drafts = {}
    for audience, request in requests.items():
        started = time.monotonic()
        drafts[audience] = generate(model, tokenizer, request)
        print(f"{audience} draft generated in {time.monotonic() - started:.2f} s", flush=True)
    args.output.write_text(json.dumps(drafts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
