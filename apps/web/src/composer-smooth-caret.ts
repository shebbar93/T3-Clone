import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

import { caretLineDirection } from "@t3tools/client-runtime/composer-editor/text-direction";
import { observeResize } from "~/lib/observeResize";
import "./composer-smooth-caret.css";

interface CaretFont {
  readonly "font-family": string;
  readonly "font-size": string;
  readonly "font-weight": string;
  readonly "font-style": string;
  readonly "font-stretch": string;
  readonly "font-feature-settings": string;
  readonly "font-variant-ligatures": string;
  readonly "letter-spacing": string;
  readonly "font-kerning": string;
  readonly "font-variation-settings": string;
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

type Caret<B> =
  | { readonly kind: "bar"; readonly box: B }
  | {
      readonly kind: "shown";
      readonly box: B;
      readonly grapheme: string;
      readonly font: CaretFont;
    };

type Located = Caret<DOMRect>;

type CaretTarget = { readonly kind: "hidden" } | Caret<Box>;

type Motion = "glide" | "snap";

interface Origin {
  readonly left: number;
  readonly top: number;
}

interface Scrollport extends Origin {
  readonly right: number;
  readonly bottom: number;
}

interface Measurement {
  readonly located: Located;
  readonly origin: Origin;
  readonly scrollport: Scrollport;
  readonly pixelRatio: number;
  readonly rtl: boolean;
}

interface ViewPosition {
  readonly view: EditorView;
  readonly pos: number;
}

interface Paint {
  readonly style: Readonly<Record<string, string>>;
  readonly text: string;
}

const BLINK_CYCLES = 1500;
const BLINK_PERIOD_MS = 1200;
const BLINK_FPS = 30;
const BLINK_FRAMES = (BLINK_PERIOD_MS * BLINK_FPS) / 1000;
const BLINK_KEYFRAMES = Array.from({ length: BLINK_FRAMES + 1 }, (_, frame) => ({
  offset: frame / BLINK_FRAMES,
  opacity: 0.5 + 0.5 * Math.cos((2 * Math.PI * frame) / BLINK_FRAMES),
  easing: "steps(1, end)",
})) satisfies Keyframe[];
const BLINK = {
  delay: 450,
  duration: BLINK_PERIOD_MS,
  iterations: BLINK_CYCLES,
} satisfies KeyframeAnimationOptions;
const IDLE_CARET_ATTRIBUTE = "data-idle-caret";
const BAR_WIDTH_PX = 2;
const BLOCK_WIDTH_EM = 0.6;
const GRAPHEME_SLICE_LENGTH = 32;
const HIDDEN: CaretTarget = { kind: "hidden" };
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function paintedWidthOf(located: Located): number {
  switch (located.kind) {
    case "bar":
      return BAR_WIDTH_PX;
    case "shown": {
      if (located.box.width > 0) return located.box.width;
      const size = parseFloat(located.font["font-size"]);
      return Number.isFinite(size) ? BLOCK_WIDTH_EM * size : 0;
    }
    default: {
      const _exhaustive: never = located;
      return _exhaustive;
    }
  }
}

function toTarget({ located, origin, scrollport, pixelRatio, rtl }: Measurement): CaretTarget {
  const { box } = located;
  if (box.top < scrollport.top || box.bottom > scrollport.bottom) return HIDDEN;
  const toDevice = ({ round, value }: { round: (value: number) => number; value: number }) =>
    round(value * pixelRatio) / pixelRatio;
  const width = paintedWidthOf(located);
  const left = rtl && located.kind === "shown" && box.width === 0 ? box.left - width : box.left;
  const x = Math.max(
    toDevice({ round: Math.ceil, value: scrollport.left - origin.left }),
    Math.min(
      toDevice({ round: Math.round, value: left - origin.left }),
      toDevice({ round: Math.floor, value: scrollport.right - origin.left - width }),
    ),
  );
  const y = toDevice({ round: Math.round, value: box.top - origin.top });
  return { ...located, box: { x, y, width, height: box.height } };
}

function sameBox({ a, b }: { a: Box; b: Box }): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

function sameTarget({ a, b }: { a: CaretTarget; b: CaretTarget }): boolean {
  switch (a.kind) {
    case "hidden":
      return b.kind === "hidden";
    case "bar":
      return b.kind === "bar" && sameBox({ a: a.box, b: b.box });
    case "shown":
      return (
        b.kind === "shown" &&
        sameBox({ a: a.box, b: b.box }) &&
        a.grapheme === b.grapheme &&
        a.font === b.font
      );
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

function placement({ x, y, width, height }: Box) {
  return {
    transform: `translate3d(${x}px, ${y}px, 0)`,
    width: `${width}px`,
    height: `${height}px`,
  };
}

function paintOf(target: CaretTarget): Paint | null {
  switch (target.kind) {
    case "hidden":
      return null;
    case "bar":
      return { style: placement(target.box), text: "" };
    case "shown":
      return {
        style: {
          ...placement(target.box),
          "line-height": `${target.box.height}px`,
          ...target.font,
        },
        text: target.grapheme,
      };
    default: {
      const _exhaustive: never = target;
      return _exhaustive;
    }
  }
}

function applyTarget({
  caret,
  previous,
  target,
  motion,
}: {
  caret: HTMLElement;
  previous: Paint | null;
  target: CaretTarget;
  motion: Motion;
}): Paint | null {
  const next = paintOf(target);
  if (next === null) {
    caret.hidden = true;
    return null;
  }
  caret.hidden = false;
  if (caret.dataset.motion !== motion) caret.dataset.motion = motion;
  for (const [name, value] of Object.entries(next.style)) {
    if (previous?.style[name] !== value) caret.style.setProperty(name, value);
  }
  if (previous?.text !== next.text) caret.textContent = next.text;
  return next;
}

function caretRect({ view, pos }: ViewPosition) {
  const { left, top, bottom } = view.coordsAtPos(pos);
  return new DOMRect(left, top, 0, bottom - top);
}

function textAfter({ view, pos }: ViewPosition) {
  const { node, offset } = view.domAtPos(pos, 1);
  if (node instanceof Text) return { text: node, offset };
  const child = node.childNodes.item(offset);
  return child instanceof Text ? { text: child, offset: 0 } : null;
}

function glyphAfter({ range, text, offset }: { range: Range; text: Text; offset: number }) {
  const grapheme = graphemes
    .segment(text.data.slice(offset, offset + GRAPHEME_SLICE_LENGTH))
    .containing(0)?.segment;
  if (!grapheme) return null;
  range.setStart(text, offset);
  range.setEnd(text, offset + grapheme.length);
  const rect = range.getClientRects().item(0);
  return rect ? { rect, text: grapheme } : null;
}

function ownerAt({ view, pos }: ViewPosition) {
  const { node } = view.domAtPos(pos);
  return node instanceof Element ? node : node.parentElement;
}

function isChip(node: ProseMirrorNode | null) {
  return (
    node !== null && node.isInline && node.isAtom && !node.isText && node.type.name !== "hardBreak"
  );
}

function locateCaret({
  view,
  range,
  fontOf,
}: {
  view: EditorView;
  range: Range;
  fontOf: (element: Element) => CaretFont;
}): Located | null {
  const { $head, head } = view.state.selection;
  const at = { view, pos: head };
  if (isChip($head.nodeAfter)) return { kind: "bar", box: caretRect(at) };
  const found = textAfter(at);
  const glyph = found && glyphAfter({ range, ...found });
  const owner = found ? found.text.parentElement : ownerAt(at);
  if (!owner) return null;
  return {
    kind: "shown",
    box: glyph ? glyph.rect : caretRect(at),
    grapheme: glyph ? glyph.text : "",
    font: fontOf(owner),
  };
}

function readFont(element: Element): CaretFont {
  const style = getComputedStyle(element);
  const read = (property: keyof CaretFont) => style.getPropertyValue(property);
  return {
    "font-family": read("font-family"),
    "font-size": read("font-size"),
    "font-weight": read("font-weight"),
    "font-style": read("font-style"),
    "font-stretch": read("font-stretch"),
    "font-feature-settings": read("font-feature-settings"),
    "font-variant-ligatures": read("font-variant-ligatures"),
    "letter-spacing": read("letter-spacing"),
    "font-kerning": read("font-kerning"),
    "font-variation-settings": read("font-variation-settings"),
  };
}

function paddingOrigin(element: Element): Origin {
  const rect = element.getBoundingClientRect();
  return { left: rect.left + element.clientLeft, top: rect.top + element.clientTop };
}

function mountSmoothCaret(view: EditorView) {
  const host = view.dom.parentElement;
  if (!host) return {};
  const caret = document.createElement("div");
  caret.className = "composer-smooth-caret";
  caret.setAttribute("aria-hidden", "true");
  caret.hidden = true;
  // A sibling, not a child: ProseMirror reads a node inside its root as a document edit.
  host.append(caret);

  const abort = new AbortController();
  const range = document.createRange();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let focused = view.hasFocus();
  let motion: Motion = "glide";
  let fonts = new WeakMap<Element, CaretFont>();
  let applied: CaretTarget = HIDDEN;
  let paint: Paint | null = null;
  let frame = 0;
  const blink = caret.animate(BLINK_KEYFRAMES, BLINK);
  blink.cancel();

  const fontOf = (element: Element) => {
    let font = fonts.get(element);
    if (font === undefined) {
      font = readFont(element);
      fonts.set(element, font);
    }
    return font;
  };

  const syncMode = () => {
    const mode = view.composing ? "composing" : "active";
    if (view.dom.dataset.smoothCaret !== mode) view.dom.dataset.smoothCaret = mode;
  };

  const restartBlink = () => {
    blink.cancel();
    if (applied.kind === "hidden" || reducedMotion.matches) return;
    if (view.dom.hasAttribute(IDLE_CARET_ATTRIBUTE)) return;
    blink.play();
  };

  const measure = () => {
    const { selection } = view.state;
    if (!focused || !view.editable || view.composing) return HIDDEN;
    if (!(selection instanceof TextSelection) || !selection.empty) return HIDDEN;
    const originElement = view.dom.offsetParent;
    if (!originElement) return HIDDEN;
    const located = locateCaret({ view, range, fontOf });
    if (!located) return HIDDEN;
    const scroller = paddingOrigin(view.dom);
    return toTarget({
      located,
      origin: paddingOrigin(originElement),
      scrollport: {
        ...scroller,
        right: scroller.left + view.dom.clientWidth,
        bottom: scroller.top + view.dom.clientHeight,
      },
      pixelRatio: window.devicePixelRatio,
      rtl: caretLineDirection(view.state) === "rtl",
    });
  };

  const render = () => {
    frame = 0;
    const target = measure();
    syncMode();
    const next = applied.kind === "hidden" || reducedMotion.matches ? "snap" : motion;
    motion = "glide";
    if (sameTarget({ a: applied, b: target })) return;
    paint = applyTarget({ caret, previous: paint, target, motion: next });
    applied = target;
    if (target.kind === "hidden") blink.cancel();
    else restartBlink();
  };

  const schedule = () => {
    if (frame === 0) frame = window.requestAnimationFrame(render);
  };

  const snap = () => {
    motion = "snap";
    schedule();
  };

  const resync = () => {
    fonts = new WeakMap();
    snap();
  };

  const syncReducedMotion = () => {
    if (applied.kind !== "hidden") restartBlink();
  };

  syncMode();
  const idleObserver = new MutationObserver(restartBlink);
  idleObserver.observe(view.dom, { attributes: true, attributeFilter: [IDLE_CARET_ATTRIBUTE] });
  const { signal } = abort;
  view.dom.addEventListener(
    "focus",
    () => {
      focused = true;
      resync();
    },
    { signal },
  );
  view.dom.addEventListener(
    "blur",
    () => {
      focused = false;
      schedule();
    },
    { signal },
  );
  view.dom.addEventListener("compositionstart", schedule, { signal });
  view.dom.addEventListener("compositionend", schedule, { signal });
  view.dom.addEventListener("scroll", snap, { signal, passive: true });
  document.fonts.addEventListener("loadingdone", resync, { signal });
  reducedMotion.addEventListener("change", syncReducedMotion, { signal });
  const stopObservingSize = observeResize(view.dom, () => {
    fonts = new WeakMap();
    schedule();
  });
  schedule();

  return {
    update: schedule,
    destroy() {
      abort.abort();
      idleObserver.disconnect();
      stopObservingSize();
      window.cancelAnimationFrame(frame);
      blink.cancel();
      caret.remove();
      delete view.dom.dataset.smoothCaret;
    },
  };
}

export const ComposerSmoothCaretExtension = Extension.create({
  name: "composer-smooth-caret",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("composer-smooth-caret"),
        view: mountSmoothCaret,
      }),
    ];
  },
});
