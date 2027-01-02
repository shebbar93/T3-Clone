import {
  WORD_FADE_MS,
  wordFadeOpacity,
  wordFadeStagger,
} from "@t3tools/client-runtime/stream-reveal";

const LEVEL_COUNT = 10;
const HIGHLIGHT_PREFIX = "t3-stream-reveal-";
const INK_PROPERTY = "--stream-reveal-ink";
const MARKDOWN_SELECTOR = ".chat-markdown";
const SKIP_SELECTOR =
  "a, code, pre, kbd, table, svg, math, [data-markdown-math], .chat-markdown-shiki, .chat-markdown-mermaid";
const TEXT_BLOCK_SELECTOR = "p, ul, ol, blockquote, h1, h2, h3, h4, h5, h6";

interface TextSegment {
  readonly node: Text;
  readonly start: number;
}

interface FadingWord {
  readonly start: number;
  readonly at: number;
  range: Range | null;
  level: number;
}

export interface WordFade {
  readonly attach: (root: HTMLElement) => () => void;
  readonly commit: (now: number, instant: boolean) => void;
  readonly finish: () => void;
  readonly dispose: () => void;
}

type OwnerView = NonNullable<Document["defaultView"]>;

let levels: ReadonlyArray<Highlight> | null = null;
const registries = new WeakSet<HighlightRegistry>();

function highlightLevels(view: OwnerView): ReadonlyArray<Highlight> | null {
  if (typeof Highlight === "undefined" || !("highlights" in view.CSS)) return null;
  levels ??= Array.from({ length: LEVEL_COUNT }, () => {
    const highlight = new Highlight();
    highlight.priority = -3;
    return highlight;
  });
  const registry = view.CSS.highlights;
  if (!registries.has(registry)) {
    levels.forEach((highlight, level) => registry.set(`${HIGHLIGHT_PREFIX}${level}`, highlight));
    registries.add(registry);
  }
  return levels;
}

const isText = (node: Node): node is Text => node.nodeType === Node.TEXT_NODE;

const isSpace = (code: number) =>
  code === 32 || code === 9 || code === 10 || code === 13 || code === 12;

const isWordStart = (data: string, index: number) =>
  !isSpace(data.charCodeAt(index)) && (index === 0 || isSpace(data.charCodeAt(index - 1)));

function wordEnd(data: string, index: number): number {
  for (let next = index + 1; next < data.length; next += 1) {
    if (isWordStart(data, next)) return next;
  }
  return data.length;
}

function commonPrefixLength(previous: string, next: string): number {
  if (next.startsWith(previous)) return previous.length;
  const limit = Math.min(previous.length, next.length);
  let index = 0;
  while (index < limit && previous.charCodeAt(index) === next.charCodeAt(index)) index += 1;
  return index;
}

function fadesText(parent: Element, ink: string, view: OwnerView): boolean {
  if (parent.closest(SKIP_SELECTOR)) return false;
  const markdown = parent.closest(MARKDOWN_SELECTOR);
  if (!markdown) return false;
  let block = parent;
  while (block.parentElement && block.parentElement !== markdown) block = block.parentElement;
  if (block.parentElement !== markdown || !block.matches(TEXT_BLOCK_SELECTOR)) return false;
  return view.getComputedStyle(parent).color === ink;
}

function collectSegments(
  root: HTMLElement,
  total: number,
  from: number,
  ink: string,
  view: OwnerView,
): TextSegment[] {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const fades = new Map<Element, boolean>();
  const segments: TextSegment[] = [];
  let end = total;
  for (let node = walker.lastChild(); node && end > from; node = walker.previousNode()) {
    if (!isText(node)) continue;
    const start = end - node.length;
    const parent = node.parentElement;
    if (parent && node.length > 0) {
      let fading = fades.get(parent);
      if (fading === undefined) {
        fading = fadesText(parent, ink, view);
        fades.set(parent, fading);
      }
      if (fading) segments.push({ node, start });
    }
    end = start;
  }
  return segments.reverse();
}

export function createWordFade({ fadeFirst }: { readonly fadeFirst: boolean }): WordFade {
  let root: HTMLElement | null = null;
  let previous: string | null = null;
  let placedRoot: HTMLElement | null = null;
  let words: FadingWord[] = [];
  let frame = 0;
  let finishing = false;
  let disposed = false;

  const view = () => root?.ownerDocument.defaultView ?? null;

  const unpaint = (word: FadingWord) => {
    if (word.range && word.level >= 0) levels?.[word.level]?.delete(word.range);
    word.range = null;
    word.level = -1;
  };

  const detach = () => {
    for (const word of words) unpaint(word);
    view()?.cancelAnimationFrame(frame);
    frame = 0;
    if (root) {
      delete root.dataset.streamReveal;
      root.style.removeProperty(INK_PROPERTY);
    }
    root = null;
    placedRoot = null;
  };

  const release = () => {
    disposed = true;
    detach();
    words = [];
  };

  const paint = (now: number) => {
    const owner = view();
    const painted = owner ? highlightLevels(owner) : null;
    if (!painted) return;
    words = words.filter((word) => {
      const opacity = wordFadeOpacity(now - word.at);
      if (opacity >= 1) {
        unpaint(word);
        return false;
      }
      const level = Math.min(LEVEL_COUNT - 1, Math.floor(opacity * LEVEL_COUNT));
      if (word.range && level !== word.level) {
        if (word.level >= 0) painted[word.level]?.delete(word.range);
        painted[level]?.add(word.range);
        word.level = level;
      }
      return true;
    });
    if (words.length === 0 && finishing) release();
  };

  const tick = () => {
    frame = 0;
    paint(performance.now());
    schedule();
  };

  const schedule = () => {
    const owner = view();
    if (!owner || frame || words.length === 0) return;
    frame = owner.requestAnimationFrame(tick);
  };

  const place = (segments: ReadonlyArray<TextSegment>, doc: Document) => {
    let index = 0;
    for (const word of words) {
      unpaint(word);
      while (index < segments.length) {
        const segment = segments[index]!;
        if (word.start < segment.start + segment.node.length) break;
        index += 1;
      }
      const segment = segments[index];
      if (!segment || word.start < segment.start) continue;
      const offset = word.start - segment.start;
      const range = doc.createRange();
      range.setStart(segment.node, offset);
      range.setEnd(segment.node, wordEnd(segment.node.data, offset));
      word.range = range;
    }
  };

  return {
    attach: (element) => {
      const owner = element.ownerDocument.defaultView;
      if (disposed || !owner || !highlightLevels(owner)) return () => {};
      if (root !== element) {
        detach();
        root = element;
        element.dataset.streamReveal = "";
      }
      return () => {
        if (root === element) detach();
      };
    },
    commit: (now, instant) => {
      const owner = view();
      if (!root || !owner || disposed || !highlightLevels(owner)) return;
      const text = root.textContent ?? "";
      if (instant) {
        for (const word of words) unpaint(word);
        words = [];
        previous = text;
        placedRoot = root;
        return;
      }
      if (text === previous && placedRoot === root) return;
      placedRoot = root;
      const last = previous;
      previous = text;
      const prefix = last === null ? 0 : commonPrefixLength(last, text);
      const from =
        last === null
          ? fadeFirst
            ? 0
            : text.length
          : Math.max(prefix, Math.min(last.length, text.length));
      words = words.filter((word) => {
        if (word.start < prefix && now - word.at < WORD_FADE_MS) return true;
        unpaint(word);
        return false;
      });
      const markdown = root.querySelector(MARKDOWN_SELECTOR);
      if (!markdown) return;
      const ink = owner.getComputedStyle(markdown).color;
      if (root.style.getPropertyValue(INK_PROPERTY) !== ink)
        root.style.setProperty(INK_PROPERTY, ink);
      const earliest = Math.min(from, words[0]?.start ?? from);
      if (earliest >= text.length && words.length === 0) return;
      const segments = collectSegments(root, text.length, earliest, ink, owner);
      const starts: number[] = [];
      for (const segment of segments) {
        const data = segment.node.data;
        for (let index = Math.max(0, from - segment.start); index < data.length; index += 1) {
          if (isWordStart(data, index)) starts.push(segment.start + index);
        }
      }
      if (starts.length > 0) {
        const newest = words.at(-1);
        const pending = words.filter((word) => word.at > now).length + starts.length;
        let at = newest ? Math.max(newest.at, now) : now;
        const stagger = wordFadeStagger(pending, starts.length, at - now);
        for (const start of starts) {
          words.push({ start, at, range: null, level: -1 });
          at += stagger;
        }
      }
      place(segments, root.ownerDocument);
      paint(now);
      schedule();
    },
    finish: () => {
      finishing = true;
      if (words.length === 0) release();
    },
    dispose: release,
  };
}
