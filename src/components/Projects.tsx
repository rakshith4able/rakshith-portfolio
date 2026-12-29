"use client";

import { useState, type ComponentType } from "react";
import { projects, type Project } from "@/data";
import CipherDemo from "./demos/CipherDemo";
import ClusterDemo from "./demos/ClusterDemo";
import InjectionDemo from "./demos/InjectionDemo";
import ScanDemo from "./demos/ScanDemo";

const demos: Record<Project["id"], ComponentType> = {
  kubernetes: ClusterDemo,
  pentest: InjectionDemo,
  ghidra: ScanDemo,
  cipher: CipherDemo,
};

/** A list of projects that opens one at a time, with its demo alongside. */
export default function Projects() {
  const [active, setActive] = useState(0);

  return (
    <section id="projects" className="bg-ground py-24 md:py-36">
      <div className="gutter">
        <h2 className="display text-[clamp(2.5rem,5vw,5rem)]">
          Projects you can poke at
        </h2>
        <p className="mt-6 max-w-[52ch] text-lg text-soft">
          Things I built to understand how systems run and how they break. Each
          one has a small demo of the idea behind it.
        </p>

        <ul className="relative mt-12 border-t border-line lg:mt-16 lg:min-h-[560px]">
          {projects.map((project, index) => {
            const Demo = demos[project.id];
            const open = index === active;
            return (
              <li
                key={project.id}
                className="border-b border-line lg:w-[42%] lg:border-0"
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`${project.id}-panel`}
                    onClick={() => setActive(index)}
                    className={`w-full py-6 text-left transition-colors duration-300 lg:pb-2 ${
                      open ? "" : "text-soft hover:text-text"
                    }`}
                  >
                    <span className="block text-[1.6rem] leading-[1.15] font-medium tracking-[-0.02em] lg:text-[2rem]">
                      {project.title}
                    </span>
                    <span className="mt-2 block text-base text-soft">
                      {project.stack.join(", ")}
                    </span>
                  </button>
                </h3>
                <div
                  id={`${project.id}-panel`}
                  inert={!open}
                  className={`grid transition-[grid-template-rows,opacity] duration-600 ease-(--ease-out-strong) ${
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-[48ch] pb-5 text-[17px] lg:pt-1 lg:pb-4">
                      {project.body}
                    </p>
                    <div
                      className={`mb-7 h-[440px] overflow-hidden rounded-[18px] bg-panel text-white transition-opacity duration-500 lg:absolute lg:top-8 lg:right-0 lg:mb-0 lg:h-[528px] lg:w-[53%] ${
                        open ? "" : "lg:pointer-events-none lg:opacity-0"
                      }`}
                    >
                      <Demo />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
