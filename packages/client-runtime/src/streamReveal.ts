const DRAIN_SECONDS = 0.09;
const STALL_SECONDS = 0.25;
const MAX_STEP_SECONDS = 0.14;
const FRAME_SECONDS = 1 / 60;
const MAX_CATCH_UP_SECONDS = 0.26;
export const INSTANT_REVEAL_LENGTH = 256;
const WORD_SNAP_LIMIT = 16;
const SEED_WORD_LIMIT = 18;

export const WORD_FADE_MS = 180;
const WORD_STAGGER_MS = 20;
const WORD_STAGGER_BURST_MS = 5.5;
const WORD_STAGGER_BURST_COUNT = 24;

type PacerPhase =
  | { readonly kind: "streaming" }
  | { readonly kind: "draining"; readonly startedAt: number; readonly from: number }
  | { readonly kind: "done" };

export interface StreamPacer {
  readonly shown: () => number;
  readonly settled: () => boolean;
  readonly step: (text: string, live: boolean, now: number, instant: boolean) => number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const isWhitespace = (code: number) => code === 32 || code === 9 || code === 10 || code === 13;

const isWordSeparator = (code: number) =>
  isWhitespace(code) ||
  code === 46 ||
  code === 44 ||
  code === 33 ||
  code === 63 ||
  code === 59 ||
  code === 58 ||
  code === 41 ||
  code === 93;

const isLowSurrogate = (code: number) => code >= 0xdc00 && code <= 0xdfff;

const BARE_BLOCK_MARKERS = new Set(["-", "*", "+", ">", "|", "---", "***", "___"]);

function isBareBlockPrefix(line: string): boolean {
  if (line.length === 0 || BARE_BLOCK_MARKERS.has(line)) return true;
  if (/^(?:#+|`+|~+)$/.test(line)) return true;
  if (/^\d{1,4}[.)]?$/.test(line)) return true;
  if (line.startsWith("|") && /^[|\-: ]+$/.test(line)) return true;
  return (line.startsWith("```") || line.startsWith("~~~")) && !line.includes(" ");
}

function snapStreamText(text: string, target: number): number {
  let end = clamp(target, 0, text.length);
  if (end > 0 && end < text.length && isLowSurrogate(text.charCodeAt(end))) end -= 1;
  if (end < text.length && !isWhitespace(text.charCodeAt(end))) {
    let start = end;
    for (let index = 0; index < WORD_SNAP_LIMIT; index += 1) {
      if (start === 0 || isWordSeparator(text.charCodeAt(start - 1))) break;
      start -= 1;
    }
    if (start > 0 && end - start < WORD_SNAP_LIMIT) end = start;
  }
  for (;;) {
    let trimmed = end;
    while (trimmed > 0 && (text[trimmed - 1] === " " || text[trimmed - 1] === "\t")) trimmed -= 1;
    if (trimmed === 0) return 0;
    const lineStart = text.lastIndexOf("\n", trimmed - 1) + 1;
    if (!isBareBlockPrefix(text.slice(lineStart, trimmed).trim())) return end;
    if (lineStart === 0) return 0;
    end = lineStart - 1;
  }
}

function initialStreamSeed(text: string): number {
  let index = 0;
  while (index < text.length && isWhitespace(text.charCodeAt(index))) index += 1;
  while (index < text.length && "#-*+>0123456789.)".includes(text[index]!)) index += 1;
  while (index < text.length && (text[index] === " " || text[index] === "\t")) index += 1;
  const limit = Math.min(index + SEED_WORD_LIMIT, text.length);
  while (index < limit && !isWhitespace(text.charCodeAt(index))) index += 1;
  return snapStreamText(text, index);
}

export function createStreamPacer({
  text,
  now,
}: {
  readonly text: string;
  readonly now: number;
}): StreamPacer {
  const initialRate = clamp(text.length / 0.08, 90, 420);
  let cursor = text.length > INSTANT_REVEAL_LENGTH ? text.length : initialStreamSeed(text);
  let shown = cursor;
  let rate = initialRate;
  let arrivalRate = initialRate;
  let lastLength = text.length;
  let lastArrival = now;
  let batchSeconds = 0.065;
  let lastTick = now;
  let phase: PacerPhase = { kind: "streaming" };

  const advance = (length: number, at: number, dt: number) => {
    const quietSeconds = clamp(at - lastArrival - batchSeconds * 1.25, 0, Math.max(0, dt));
    if (quietSeconds > 0) arrivalRate = Math.max(24, arrivalRate * Math.exp(-quietSeconds / 0.45));
    const backlog = length - cursor;
    const catchUpSeconds = clamp(batchSeconds * 1.45, 0.075, MAX_CATCH_UP_SECONDS);
    const desiredBacklog = arrivalRate * clamp(batchSeconds * 0.65, 0.025, 0.14);
    const targetRate =
      backlog >= desiredBacklog
        ? arrivalRate + (backlog - desiredBacklog) / catchUpSeconds
        : Math.max(
            arrivalRate * (backlog / Math.max(desiredBacklog, 8)),
            backlog / catchUpSeconds,
            18,
          );
    const smoothing = targetRate > rate ? 0.065 : 0.14;
    rate += (targetRate - rate) * (1 - Math.exp(-dt / smoothing));
    cursor = Math.min(length, cursor + rate * dt);
  };

  const nextPhase = (length: number, live: boolean, now: number, stalled: boolean): PacerPhase => {
    if (stalled && shown < length) return { kind: "draining", startedAt: now, from: shown };
    if (phase.kind === "draining" && shown < length) return phase;
    if (live) return { kind: "streaming" };
    if (phase.kind === "streaming" && shown < length) {
      return { kind: "draining", startedAt: now, from: shown };
    }
    return { kind: "done" };
  };

  return {
    shown: () => shown,
    settled: () => phase.kind === "done" || (phase.kind === "streaming" && cursor >= lastLength),
    step: (text, live, now, instant) => {
      const length = text.length;
      if (instant || length < lastLength) {
        cursor = shown = lastLength = length;
        lastArrival = lastTick = now;
        phase = live ? { kind: "streaming" } : { kind: "done" };
        return shown;
      }
      const behind =
        (phase.kind === "streaming" && cursor < lastLength) ||
        (phase.kind === "draining" && shown < lastLength);
      const stalled = behind && now - lastTick > STALL_SECONDS;
      if (length > lastLength) {
        const gap = clamp(now - lastArrival, 0.016, 0.35);
        const arrival = clamp((length - lastLength) / gap, 24, 2400);
        arrivalRate += (arrival - arrivalRate) * (1 - Math.exp(-gap / 0.28));
        batchSeconds = batchSeconds * 0.65 + gap * 0.35;
        lastArrival = now;
        lastLength = length;
      }
      phase = nextPhase(length, live, now, stalled);
      const dt = behind ? clamp(now - lastTick, 0, MAX_STEP_SECONDS) : FRAME_SECONDS;
      lastTick = now;
      switch (phase.kind) {
        case "streaming":
          if (cursor < length) advance(length, now, dt);
          break;
        case "draining": {
          const drained = clamp((now - phase.startedAt) / DRAIN_SECONDS, 0, 1);
          cursor = Math.min(length, Math.max(cursor, phase.from + (length - phase.from) * drained));
          break;
        }
        case "done":
          cursor = length;
          break;
        default: {
          const _exhaustive: never = phase;
          return _exhaustive;
        }
      }
      const target = Math.floor(cursor);
      shown =
        target >= length && phase.kind !== "streaming"
          ? length
          : Math.max(Math.min(shown, length), snapStreamText(text, target));
      if (shown >= length) phase = live ? { kind: "streaming" } : { kind: "done" };
      return shown;
    },
  };
}

export function wordFadeStagger(pending: number, added: number, queuedMs: number): number {
  const burst = clamp(pending / WORD_STAGGER_BURST_COUNT, 0, 1);
  const stagger = WORD_STAGGER_MS + (WORD_STAGGER_BURST_MS - WORD_STAGGER_MS) * burst;
  return Math.min(stagger, Math.max(0, MAX_CATCH_UP_SECONDS * 1000 - queuedMs) / added);
}

export function wordFadeOpacity(elapsedMs: number): number {
  const progress = clamp(elapsedMs / WORD_FADE_MS, 0, 1);
  return 1 - (1 - progress) ** 3;
}
