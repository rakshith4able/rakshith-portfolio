"use client";

import { useRef } from "react";
import { profile } from "@/data";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useCue } from "@/lib/stage";

export default function Hero() {
  const copy = useRef<HTMLDivElement>(null);
  const root = useCue<HTMLElement>("gateway", "hero");

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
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
      className="relative h-svh min-h-[620px] overflow-hidden text-white"
    >
      <div
        ref={copy}
        className="gutter flex h-full flex-col justify-start pt-24 md:justify-center md:pt-14"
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
            <div className="mt-6 flex w-fit flex-wrap gap-3 md:mt-9">
              <a
                href="#work"
                className="action bg-white text-ink hover:bg-[#c9d4ff]"
              >
                See my work
              </a>
              <a
                href="#contact"
                className="action bg-white/12 hover:bg-white/22"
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
