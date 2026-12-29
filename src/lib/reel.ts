"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { Reel } from "@/lib/stage";

/**
 * A row of cards swiped sideways on phones and tablets. The browser does the
 * scrolling; this keeps track of the card in front. Style it with `reel`.
 */
export function useReel<T extends HTMLElement>(follow?: RefObject<Reel>) {
  const track = useRef<T>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const row = track.current;
    if (!row) return;
    function read() {
      const step = stepOf(row!);
      if (!step) return;
      const last = row!.children.length - 1;
      const at = Math.max(0, Math.min(last, row!.scrollLeft / step));
      if (follow) follow.current.at = at;
      setActive(Math.round(at));
    }
    // Browsers can still fling past a card that asks them to stop. While a finger
    // leads, only the cards next to the current one are places to stop.
    const touched = () => {
      const step = stepOf(row);
      if (step) stopNear(row, Math.round(row.scrollLeft / step));
    };
    const wheeled = () => stopNear(row);
    const passive = { passive: true };
    row.addEventListener("scroll", read, passive);
    row.addEventListener("touchstart", touched, passive);
    row.addEventListener("wheel", wheeled, passive);
    return () => {
      row.removeEventListener("scroll", read);
      row.removeEventListener("touchstart", touched);
      row.removeEventListener("wheel", wheeled);
    };
  }, [follow]);

  const show = useCallback((index: number) => {
    const row = track.current;
    if (!row) return;
    const step = stepOf(row);
    if (!step) return setActive(index);
    stopNear(row);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({
      left: index * step,
      behavior: calm ? "instant" : "smooth",
    });
  }, []);

  return { track, active, show };
}

/** The distance from one card to the next. Zero where they are a plain list. */
function stepOf(row: HTMLElement) {
  const [first, second] = row.children as unknown as HTMLElement[];
  return second ? second.offsetLeft - first.offsetLeft : 0;
}

/** Lets the row come to rest only next to a card, or at any card without one. */
function stopNear(row: HTMLElement, index?: number) {
  Array.from(row.children as HTMLCollectionOf<HTMLElement>, (card, i) => {
    const near = index === undefined || Math.abs(i - index) <= 1;
    card.style.scrollSnapAlign = near ? "" : "none";
  });
}
