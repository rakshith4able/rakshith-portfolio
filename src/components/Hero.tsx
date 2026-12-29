"use client";

import { useRef } from "react";
import { profile } from "@/data";
import { gsap, useGSAP } from "@/lib/motion";
import { useCue } from "@/lib/stage";

export default function Hero() {
  const copy = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const root = useCue<HTMLElement>("gateway", "hero", { view });

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      // On phones the text scrolls away by itself, as anything else would.
      const wide =
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
      media.add(wide, () => {
        gsap.to(copy.current, {
          autoAlpha: 0,
          y: -80,
          ease: "power1.in",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "75% top",
            scrub: 0.6,
          },
        });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="top"
      data-window
      className="relative flex min-h-svh flex-col overflow-hidden text-white md:block md:h-svh md:min-h-[620px]"
    >
      <div
        ref={view}
        aria-hidden="true"
        className="mt-15 min-h-[180px] flex-1 md:hidden"
      />
      <div
        ref={copy}
        className="gutter flex flex-col justify-center pb-8 md:h-full md:pt-14 md:pb-0"
      >
        <div>
          <p className="fade-in text-xl font-medium md:text-[1.7rem]">
            {profile.greeting}
          </p>
          <h1 className="display mt-3 max-w-[12ch] text-[clamp(2.75rem,6.3vw,6.1rem)] md:mt-5">
            {profile.headline.split(" ").map((word, index) => (
              <span key={index}>
                <span className="rise">
                  <span style={{ "--i": index } as React.CSSProperties}>
                    {word}
                  </span>
                </span>{" "}
              </span>
            ))}
          </h1>
          <div className="fade-in">
            <p className="mt-5 max-w-[46ch] text-[17px] text-white/85 md:mt-8 md:text-xl md:leading-normal">
              {profile.intro}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 md:mt-9 md:flex">
              <a
                href="#work"
                className="action justify-center bg-white text-ink hover:bg-[#c9d4ff]"
              >
                See my work
              </a>
              <a
                href="#contact"
                className="action justify-center bg-white/12 hover:bg-white/22"
              >
                Get in touch
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
