"use client";

import { useState } from "react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { profile } from "@/data";
import { useCue } from "@/lib/stage";

export default function Contact() {
  const root = useCue<HTMLElement>("mark", "contact");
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

  const quiet = "action bg-white/12 hover:bg-white/22";

  return (
    <footer
      ref={root}
      id="contact"
      data-window
      className="relative flex h-svh min-h-[680px] flex-col justify-end text-white md:justify-center"
    >
      <div className="gutter pb-24 md:pb-0">
        <h2 className="display text-[clamp(2.5rem,5.6vw,6rem)] md:max-w-[11ch]">
          Let’s talk about platforms, cloud or software
        </h2>
        <p className="mt-7 md:mt-10">
          <a
            href={`mailto:${profile.email}`}
            className="text-[clamp(1.2rem,2.2vw,1.9rem)] font-medium underline decoration-white/40 decoration-2 underline-offset-8 transition-colors hover:decoration-white"
          >
            {profile.email}
          </a>
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={copyEmail}
            className="action bg-white text-ink hover:bg-[#c9d4ff]"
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
      <p className="gutter absolute inset-x-0 bottom-7 text-white/75">
        {profile.name}, {profile.location}
      </p>
    </footer>
  );
}
