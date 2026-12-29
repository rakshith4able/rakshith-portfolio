"use client";

import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

/**
 * The strands sit behind the whole page. Sections say what they should show
 * with `useCue`; the Stage component reads it with `useStage`.
 */

/** Every shape the strands can take, in the order the shader draws them. */
export const shapes = [
  "gateway",
  "cluster",
  "monitoring",
  "loop",
  "code",
  "fleet",
  "mark",
  "hello",
  "network",
] as const;
export type Shape = (typeof shapes)[number];

/** Which part of the page the shape belongs to. */
export type Place = "hero" | "work" | "contact";

/** Cards swiped by hand. The strands change shape in step with the thumb. */
export type Reel = {
  shapes: Shape[];
  /** The card in front. Halfway between the first two cards is 0.5. */
  at: number;
};

/** What a section can add to its cue, for phones and tablets. */
type Extras = {
  /** An empty box the strands fit into and scroll along with. */
  view?: RefObject<HTMLElement | null>;
  reel?: RefObject<Reel>;
};

type StageState = {
  shape: Shape;
  place: Place;
  visible: boolean;
  view: HTMLElement | null;
  reel: RefObject<Reel> | null;
};

const initial: StageState = {
  shape: "gateway",
  place: "hero",
  visible: true,
  view: null,
  reel: null,
};
let state = initial;
const listeners = new Set<() => void>();
const onScreen = new Set<Element>();

function update(change: Partial<StageState>) {
  const next = { ...state, ...change };
  const keys = Object.keys(next) as (keyof StageState)[];
  if (keys.every((key) => next[key] === state[key])) return;
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useStage = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );

/** How much of each view is on screen, in pixels, and what it asks for. */
const views = new Map<
  HTMLElement,
  { seen: number; cue: Partial<StageState> }
>();
/** A new view has to be this much larger, so the strands never flicker. */
const LEAD = 30;

function showLargestView() {
  let best = state.view ? views.get(state.view) : undefined;
  for (const entry of views.values()) {
    if (entry.seen > (best ? best.seen + LEAD : 0)) best = entry;
  }
  if (best && best.seen > 0) update(best.cue);
}

/**
 * Shows a shape while the returned ref's element crosses mid-screen or, where
 * the section has a view, while that view is the largest one on screen.
 */
export function useCue<T extends HTMLElement>(
  shape: Shape,
  place: Place,
  { view, reel }: Extras = {},
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const box = view?.current ?? null;
    const cue = { shape, place, view: box, reel: reel ?? null };

    const middle = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !box?.offsetHeight) {
          update({ ...cue, view: null, reel: null });
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    const anywhere = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) onScreen.add(element);
      else onScreen.delete(element);
      update({ visible: onScreen.size > 0 });
    });
    const largest = new IntersectionObserver(
      ([entry]) => {
        if (!box) return;
        views.set(box, { seen: entry.intersectionRect.height, cue });
        showLargestView();
      },
      { threshold: Array.from({ length: 21 }, (_, index) => index / 20) },
    );
    middle.observe(element);
    anywhere.observe(element);
    if (box) largest.observe(box);
    return () => {
      middle.disconnect();
      anywhere.disconnect();
      largest.disconnect();
      onScreen.delete(element);
      if (box) views.delete(box);
    };
  }, [shape, place, view, reel]);

  return ref;
}
