"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePrefersReducedMotion } from "@/lib/motion";
import { useStage } from "@/lib/stage";
import { createTouch } from "@/lib/touch";

const SkillSculpture = dynamic(() => import("./SkillSculpture"), {
  ssr: false,
});

/** Empty areas of the page where the strands can be dragged and clicked. */
function isOpen(target: EventTarget | null) {
  return (
    target instanceof Element &&
    !!target.closest("[data-window]") &&
    !target.closest("[data-solid], h1, h2, h3, p, a, button")
  );
}

/** The fixed backdrop. Sections without a background let it show through. */
export default function Stage() {
  const { shape, place, visible, view, reel } = useStage();
  const still = usePrefersReducedMotion();
  const touchRef = useRef(createTouch());
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    // Decided after hydration, so the server and browser agree at first.
    const frame = requestAnimationFrame(() =>
      setSupported(!!canvas.getContext("webgl2")),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (still) return;
    const touch = touchRef.current;
    const drag = { x: 0, time: 0, moved: 0 };
    const place = (event: PointerEvent) => ({
      x: (event.clientX / window.innerWidth) * 2 - 1,
      y: 1 - (event.clientY / window.innerHeight) * 2,
    });

    function down(event: PointerEvent) {
      if (event.button !== 0 || !isOpen(event.target)) return;
      Object.assign(drag, {
        x: event.clientX,
        time: event.timeStamp,
        moved: 0,
      });
      touch.dragging = true;
      touch.spinSpeed = 0;
      document.documentElement.classList.add("dragging");
    }
    function move(event: PointerEvent) {
      Object.assign(touch, place(event));
      touch.over = event.pointerType === "mouse";
      if (!touch.dragging) return;
      const distance = event.clientX - drag.x;
      const seconds = (event.timeStamp - drag.time) / 1000;
      const turn = distance * 0.006;
      touch.spin += turn;
      if (seconds > 0) {
        touch.spinSpeed = Math.max(-5, Math.min(5, turn / seconds));
      }
      drag.moved += Math.abs(distance);
      drag.x = event.clientX;
      drag.time = event.timeStamp;
    }
    function release() {
      touch.dragging = false;
      document.documentElement.classList.remove("dragging");
    }
    function up(event: PointerEvent) {
      if (touch.dragging && drag.moved <= 6) {
        const { x, y } = place(event);
        Object.assign(touch, { rippleX: x, rippleY: y, rippleAge: 0 });
      }
      release();
    }
    function leave() {
      touch.over = false;
    }

    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", release);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", release);
      document.documentElement.removeEventListener("pointerleave", leave);
      release();
    };
  }, [still]);

  return (
    <div
      aria-hidden="true"
      className="stage-ground fixed inset-x-0 top-0 h-lvh"
      data-place={place}
    >
      {supported && (
        <SkillSculpture
          shape={shape}
          place={place}
          view={view}
          reel={reel}
          running={visible}
          touchRef={touchRef}
          still={still}
        />
      )}
    </div>
  );
}
