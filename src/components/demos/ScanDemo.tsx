"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, usePrefersReducedMotion } from "@/lib/motion";

const COLUMNS = 8;
const SIZE = COLUMNS * 7;
const NEEDLE = [..."system"].map((letter) => letter.charCodeAt(0));
const NEEDLE_AT = 33;

// Fixed pseudo-random bytes, so the server and browser render the same grid.
const bytes = Array.from({ length: SIZE }, (_, index) => {
  const offset = index - NEEDLE_AT;
  if (offset >= 0 && offset < NEEDLE.length) return NEEDLE[offset];
  return (index * 73 + ((index * index) % 97) * 31 + 17) % 256;
});
const isMatch = (index: number) =>
  index >= NEEDLE_AT && index < NEEDLE_AT + NEEDLE.length;
const hex = (byte: number) => byte.toString(16).padStart(2, "0");

/** Scans a block of bytes for the name of a risky function. */
export default function ScanDemo() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [found, setFound] = useState(false);
  const { contextSafe } = useGSAP({ scope: root });

  const scan = contextSafe(() => {
    if (reduced) return setFound(true);
    setFound(false);
    gsap.killTweensOf("[data-byte]");
    gsap.fromTo(
      "[data-byte]",
      { backgroundColor: "rgba(69,103,242,1)", color: "#ffffff" },
      {
        backgroundColor: "rgba(69,103,242,0)",
        color: "#aab4dd",
        duration: 0.5,
        stagger: 0.022,
        clearProps: "backgroundColor,color",
        onComplete: () => setFound(true),
      },
    );
  });

  return (
    <div ref={root} className="flex h-full flex-col p-5 lg:p-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-lg leading-snug font-semibold">
          Find the risky call in these bytes
        </p>
        <button
          type="button"
          onClick={scan}
          className="h-11 min-w-24 shrink-0 rounded-[10px] bg-white px-5 font-semibold text-ink transition-colors hover:bg-[#c9d4ff]"
        >
          {found ? "Rescan" : "Scan"}
        </button>
      </div>
      <div
        aria-hidden="true"
        className="mt-4 grid flex-1 grid-cols-8 font-mono text-[15px] text-[#aab4dd] lg:text-lg"
      >
        {bytes.map((byte, index) => (
          <span
            key={index}
            data-byte
            className={`flex items-center justify-center ${
              found && isMatch(index) ? "bg-orange font-bold text-ink" : ""
            }`}
          >
            {found && isMatch(index) ? String.fromCharCode(byte) : hex(byte)}
          </span>
        ))}
      </div>
      <p className="mt-4 min-h-[3.1em]" aria-live="polite">
        {found
          ? "Found system(). If user input reaches it, an attacker can run commands."
          : "Compiled programs hide function names in plain sight."}
      </p>
    </div>
  );
}
