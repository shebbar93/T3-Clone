import {
  createStreamPacer,
  INSTANT_REVEAL_LENGTH,
  type StreamPacer,
} from "@t3tools/client-runtime/stream-reveal";
import { useEffect, useLayoutEffect, useState } from "react";
import { useOwnerWindow } from "~/lib/ownerWindow";
import { createWordFade, type WordFade } from "./streamWordFade";

interface StreamReveal {
  readonly pacer: StreamPacer;
  readonly fade: WordFade;
}

interface RevealSource {
  readonly id: string;
  readonly text: string;
  readonly live: boolean;
}

interface RevealSlot extends Pick<RevealSource, "id" | "live"> {
  readonly reveal: StreamReveal | null;
}

const MAX_REVEALS = 8;
const reveals = new Map<string, StreamReveal>();

const detached = () => () => {};

function acquireReveal({ id, text, live }: RevealSource): StreamReveal | null {
  const existing = reveals.get(id);
  if (existing) return existing;
  if (!live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const reveal: StreamReveal = {
    pacer: createStreamPacer({ text, now: performance.now() / 1000 }),
    fade: createWordFade({ fadeFirst: text.length <= INSTANT_REVEAL_LENGTH }),
  };
  reveals.set(id, reveal);
  for (const [oldId, old] of reveals) {
    if (reveals.size <= MAX_REVEALS) break;
    reveals.delete(oldId);
    old.fade.dispose();
  }
  return reveal;
}

function releaseReveal({ id, reveal }: { readonly id: string; readonly reveal: StreamReveal }) {
  if (reveals.get(id) === reveal) reveals.delete(id);
  reveal.fade.finish();
}

export function useStreamReveal({
  id,
  text,
  live,
  instant,
}: RevealSource & { readonly instant: boolean }) {
  const view = useOwnerWindow();
  const [slot, setSlot] = useState<RevealSlot>(() => ({
    id,
    live,
    reveal: acquireReveal({ id, text, live }),
  }));
  const { reveal } = slot;
  const [shown, setShown] = useState(() => reveal?.pacer.shown() ?? text.length);
  if (slot.id !== id || (live && !slot.live)) {
    const next = acquireReveal({ id, text, live });
    setSlot({ id, live, reveal: next });
    setShown(next?.pacer.shown() ?? text.length);
  }
  if (reveal && instant && shown !== text.length) setShown(text.length);
  const visible = reveal && !instant ? Math.min(shown, text.length) : text.length;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Paces streamed text on the window's animation frames, outside React's render.
  useEffect(() => {
    if (!reveal) return;
    let frame = 0;
    const tick = () => {
      setShown(reveal.pacer.step(text, live, performance.now() / 1000, instant));
      if (!reveal.pacer.settled()) frame = view.requestAnimationFrame(tick);
      else if (!live) releaseReveal({ id, reveal });
    };
    if (instant) tick();
    else frame = view.requestAnimationFrame(tick);
    return () => view.cancelAnimationFrame(frame);
  }, [id, reveal, text, live, instant, view]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Fades the new words in the DOM before the browser paints them.
  useLayoutEffect(() => {
    reveal?.fade.commit(performance.now(), instant);
  });

  return {
    text: visible < text.length ? text.slice(0, visible) : text,
    revealing: visible < text.length,
    attach: reveal ? reveal.fade.attach : detached,
  };
}
