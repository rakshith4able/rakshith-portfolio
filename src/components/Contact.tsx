"use client";

import { useRef, useState } from "react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { profile } from "@/data";
import { useCue } from "@/lib/stage";

export default function Contact() {
  const view = useRef<HTMLDivElement>(null);
  const root = useCue<HTMLElement>("mark", "contact", { view });
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  }

  const quiet = "action justify-center bg-white/12 hover:bg-white/22";

  return (
    <footer
      ref={root}
      id="contact"
      data-window
      className="relative flex min-h-svh flex-col text-white md:h-svh md:min-h-[680px] md:justify-center"
    >
      <div
        ref={view}
        aria-hidden="true"
        className="mt-6 min-h-[200px] flex-1 md:hidden"
      />
      <div className="gutter pt-4 md:pt-0">
        <h2 className="display text-[clamp(2.5rem,5.6vw,6rem)] md:max-w-[11ch]">
          Let’s talk about platforms, cloud or software
        </h2>
        <p className="mt-6 md:mt-10">
          <a
            href={`mailto:${profile.email}`}
            className="-my-2.5 inline-block py-2.5 text-[clamp(1.2rem,2.2vw,1.9rem)] font-medium underline decoration-white/40 decoration-2 underline-offset-8 transition-colors hover:decoration-white"
          >
            {profile.email}
          </a>
        </p>
        <div className="mt-7 grid grid-cols-2 gap-3 md:mt-8 md:flex">
          <button
            type="button"
            onClick={copyEmail}
            className="action justify-center bg-white text-ink hover:bg-[#c9d4ff] max-md:col-span-2"
          >
            <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
          </button>
          <a
            href={profile.linkedin}
            target="_blank"
            rel="noreferrer"
            className={quiet}
          >
            <FaLinkedin aria-hidden="true" /> LinkedIn
          </a>
          <a
            href={profile.github}
            target="_blank"
            rel="noreferrer"
            className={quiet}
          >
            <FaGithub aria-hidden="true" /> GitHub
          </a>
        </div>
      </div>
      <p className="gutter pt-8 pb-7 text-white/75 md:absolute md:inset-x-0 md:bottom-0 md:pt-0">
        {profile.name}, {profile.location}
      </p>
    </footer>
  );
}
