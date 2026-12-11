import './style.css';
import { analyzeNote, audiences, catalog } from './rules.mjs';
import { draftRequest, renderDraft, validateDraft } from './draft.mjs';
import { fixtures } from './fixtures.mjs';
import cpuDrafts from './sample-drafts.json';
import type { startLocalAI } from './local-ai';

type Audience = keyof typeof audiences;
type RequestId = keyof typeof catalog;
type Analysis = ReturnType<typeof analyzeNote>;
type AI = Awaited<ReturnType<typeof startLocalAI>>;
type Draft = { body: string; source: 'sample' | 'live' };

function element<T extends HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

const note = element<HTMLTextAreaElement>('note');
const trySample = element<HTMLButtonElement>('try-sample');
const reviewButton = element<HTMLButtonElement>('review-button');
const clearButton = element<HTMLButtonElement>('clear');
const writeButton = element<HTMLButtonElement>('write-draft');
const copyButton = element<HTMLButtonElement>('copy');
const enableButton = element<HTMLButtonElement>('enable-ai');
const progress = element<HTMLProgressElement>('model-progress');
const modelError = element('model-error');
const chips = element('removed-terms');
const adjustList = element('adjustment-list');
const moreList = element('more-list');
const moreDetails = element<HTMLDetailsElement>('more-adjustments');
const output = element('draft-content');
const outputCard = element('output-card');
const sampleSummary = element('sample-summary');
const mode = element('mode');
const modeLabel = element('mode-label');
const status = element('announcement');
const draftSource = element('draft-source');
const reviewMessage = element('review-message');

const allIds = Object.keys(catalog) as RequestId[];
const selected = new Set<RequestId>();
const audienceControls = document.querySelectorAll<HTMLInputElement>('input[name="audience"]');
let audience: Audience = 'work';
let fictional = false;
let analysis: Analysis | undefined;
let draft: Draft | undefined;
let ai: AI | undefined;
let loading = false;
let generating = false;
let revision = 0;

function clearDraft() {
  draft = undefined;
  revision += 1;
  if (generating) ai?.interrupt();
}

function getSelection() {
  return allIds.filter((id) => selected.has(id));
}

function showDraft() {
  const message = generating ? 'Writing on this device…'
    : fictional && !getSelection().length ? 'Select an adjustment to see the sample draft.'
    : fictional ? 'Sample draft unavailable.'
    : 'Your request will appear here.';
  element('recipient').textContent = audience === 'work' ? 'To your manager' : 'To your teacher';
  element('subject').textContent = audiences[audience].subject;
  element('empty-message').textContent = message;
  element('draft-empty').hidden = Boolean(draft);
  output.hidden = !draft;
  output.textContent = draft?.body ?? '';
  outputCard.setAttribute('aria-busy', String(generating));
  copyButton.disabled = !draft;
  const sampleCount = draft?.source === 'sample' ? selected.size : 0;
  sampleSummary.hidden = !sampleCount;
  sampleSummary.textContent = sampleCount
    ? `${sampleCount} request${sampleCount === 1 ? '' : 's'} in the sample draft below.`
    : '';
  draftSource.textContent = draft?.source === 'sample' ? 'Fictional sample · generated on CPU'
    : draft?.source === 'live' ? 'Generated on this device · review before sharing'
    : fictional && getSelection().length ? 'CPU sample generation is required.'
    : '';
  draftSource.hidden = !draftSource.textContent;
}

function showControls() {
  reviewButton.disabled = !note.value.trim() || Boolean(analysis);
  reviewButton.hidden = Boolean(analysis);
  clearButton.disabled = !note.value;
  element('note-origin').hidden = !fictional;
  element('count').textContent = `${note.value.length} / 1,000`;
  writeButton.hidden = !analysis || fictional;
  element('write-note').hidden = writeButton.hidden;
  writeButton.disabled = !selected.size || !ai || generating;
  const guidance = analysis && !fictional && !ai
    ? 'Enable local AI to write a draft from your choices.'
    : '';
  reviewMessage.hidden = !guidance;
  reviewMessage.textContent = guidance;
}

function applySampleDraft() {
  const ids = getSelection();
  const stored = (cpuDrafts as Partial<Record<Audience, Record<string, string>>>)[audience];
  draft = stored && ids.length ? { body: renderDraft(audience, ids, stored), source: 'sample' } : undefined;
}

function makeOption(id: RequestId) {
  const label = document.createElement('label');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = selected.has(id);
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) selected.add(id);
    else selected.delete(id);
    clearDraft();
    if (fictional) applySampleDraft();
    showControls();
    showDraft();
  });
  const text = document.createElement('span');
  text.textContent = catalog[id].label;
  label.append(checkbox, text);
  return label;
}

function showAnalysis() {
  element('review').hidden = !analysis;
  const terms = analysis?.removedTerms ?? [];
  element('redaction').hidden = !terms.length;
  chips.replaceChildren(...terms.map((term) => {
    const chip = document.createElement('li');
    const strike = document.createElement('s');
    strike.textContent = term;
    chip.append(strike);
    return chip;
  }));

  const proposed = allIds.filter((id) => selected.has(id));
  adjustList.replaceChildren(...proposed.map(makeOption));
  if (!proposed.length && analysis) {
    const empty = document.createElement('p');
    empty.textContent = 'No suggested adjustment. Choose what would help.';
    adjustList.append(empty);
  }
  moreDetails.open = Boolean(analysis && !proposed.length);
  moreDetails.hidden = fictional || !analysis;
  moreList.replaceChildren(...allIds.filter((id) => !selected.has(id)).map(makeOption));
}

function review() {
  analysis = analyzeNote({ text: note.value, audience });
  selected.clear();
  for (const request of analysis.requests) selected.add(request.id as RequestId);
  showAnalysis();
  showControls();
}

function loadSample(scroll: boolean) {
  clearDraft();
  fictional = true;
  note.value = fixtures[audience];
  review();
  applySampleDraft();
  showDraft();
  status.textContent = sampleSummary.textContent || 'Fictional sample loaded.';
  if (scroll) {
    element('output-title').focus({ preventScroll: true });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    outputCard.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
  }
}

trySample.addEventListener('click', () => loadSample(true));
note.addEventListener('input', () => {
  fictional = false;
  analysis = undefined;
  selected.clear();
  clearDraft();
  showAnalysis();
  showControls();
  showDraft();
});
reviewButton.addEventListener('click', () => {
  review();
  const firstChoice = document.querySelector<HTMLInputElement>('#adjustment-list input, #more-list input');
  firstChoice?.focus();
  status.textContent = `${selected.size} suggested adjustment${selected.size === 1 ? '' : 's'}. Review the checklist.`;
});

for (const control of audienceControls) {
  control.addEventListener('change', () => {
    if (!control.checked) return;
    audience = control.value as Audience;
    clearDraft();
    if (fictional) {
      loadSample(false);
    } else {
      showControls();
      showDraft();
    }
  });
}

clearButton.addEventListener('click', () => {
  note.value = '';
  note.dispatchEvent(new Event('input'));
  note.focus();
  status.textContent = 'Private note and draft cleared.';
});

enableButton.addEventListener('click', async () => {
  if (loading || ai) return;
  loading = true;
  enableButton.disabled = true;
  modelError.hidden = true;
  modeLabel.textContent = 'Sample mode · loading';
  progress.hidden = false;
  progress.removeAttribute('value');
  status.textContent = 'Loading the local model. Sample mode is available.';
  try {
    if (!navigator.gpu) throw new Error('WebGPU is unavailable');
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error('WebGPU adapter is unavailable');
    if (!adapter.features.has('shader-f16')) throw new Error('WebGPU shader-f16 is unavailable');
    const { startLocalAI } = await import('./local-ai');
    ai = await startLocalAI((report) => {
      if (report.progress > 0) progress.value = report.progress;
      const percent = Math.min(99, Math.floor(report.progress * 100));
      modeLabel.textContent = percent > 0 ? `Sample mode · loading ${percent}%` : 'Sample mode · loading';
    });
    mode.dataset.ready = 'true';
    modeLabel.textContent = 'Local AI ready';
    enableButton.hidden = true;
    element('download-note').hidden = true;
    element('mode-note').textContent = 'Write a draft from your own note on this device.';
    status.textContent = 'Local AI is ready.';
  } catch {
    modeLabel.textContent = 'Sample mode';
    modelError.hidden = false;
    enableButton.textContent = 'Retry local AI';
    enableButton.disabled = false;
    status.textContent = 'Local AI could not load. Sample mode is available.';
  } finally {
    loading = false;
    progress.hidden = true;
    showControls();
  }
});

writeButton.addEventListener('click', async () => {
  const ids = getSelection();
  if (!ai || generating || !ids.length || !analysis || fictional) return;
  clearDraft();
  const job = revision;
  const target = audience;
  generating = true;
  showControls();
  showDraft();
  status.textContent = 'Writing your draft on this device.';
  let failed = false;
  try {
    const { messages, schema, options } = draftRequest(target, ids);
    const reply = await ai.write(messages as Parameters<AI['write']>[0], schema);
    const lines = validateDraft(reply, options);
    if (job === revision) {
      draft = { body: renderDraft(target, ids, lines), source: 'live' };
      status.textContent = 'Shareable draft ready.';
    }
  } catch {
    failed = job === revision;
  } finally {
    generating = false;
    showControls();
    showDraft();
    if (failed) {
      reviewMessage.textContent = 'The draft couldn’t be completed. Try writing it again.';
      reviewMessage.hidden = false;
      status.textContent = reviewMessage.textContent;
    }
  }
});

copyButton.addEventListener('click', async () => {
  if (!draft) return;
  const job = revision;
  try {
    await navigator.clipboard.writeText(`Subject: ${audiences[audience].subject}\n\n${draft.body}`);
    if (job !== revision) return;
    draftSource.textContent = 'Draft copied. Review it before sharing.';
  } catch {
    if (job !== revision) return;
    const range = document.createRange();
    range.selectNodeContents(output);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    draftSource.textContent = 'Draft selected. Copy it with your device’s copy command.';
  }
  status.textContent = draftSource.textContent;
});

window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    note.value = '';
    note.dispatchEvent(new Event('input'));
  }
});
