"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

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

/** Where the shape sits. Only phones and the hero treat these differently. */
export type Place = "hero" | "work" | "contact";

type StageState = { shape: Shape; place: Place; visible: boolean };

const initial: StageState = { shape: "gateway", place: "hero", visible: true };
let state = initial;
const listeners = new Set<() => void>();
const onScreen = new Set<Element>();

function update(change: Partial<StageState>) {
  const next = { ...state, ...change };
  if (
    next.shape === state.shape &&
    next.place === state.place &&
    next.visible === state.visible
  ) {
    return;
  }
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

/** Shows a shape while the returned ref's element crosses mid-screen. */
export function useCue<T extends HTMLElement>(shape: Shape, place: Place) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const middle = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && update({ shape, place }),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    const anywhere = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) onScreen.add(element);
      else onScreen.delete(element);
      update({ visible: onScreen.size > 0 });
    });
    middle.observe(element);
    anywhere.observe(element);
    return () => {
      middle.disconnect();
      anywhere.disconnect();
      onScreen.delete(element);
    };
  }, [shape, place]);

  return ref;
}
