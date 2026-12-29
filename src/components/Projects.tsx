"use client";

import type { ComponentType } from "react";
import { projects, type Project } from "@/data";
import { useReel } from "@/lib/reel";
import ReelSteps from "./ReelSteps";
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

/**
 * On wide screens, a list that opens one project at a time with its demo
 * alongside. On phones and tablets, cards to swipe.
 */
export default function Projects() {
  const { track, active, show } = useReel<HTMLUListElement>();

  return (
    <section id="projects" className="overflow-hidden bg-ground py-16 md:py-36">
      <div className="gutter">
        <h2 className="display text-[clamp(2.5rem,5vw,5rem)]">
          Projects you can poke at
        </h2>
        <p className="mt-4 max-w-[52ch] text-soft lg:mt-6 lg:text-lg">
          Things I built to understand how systems run and how they break. Each
          one has a small demo of the idea behind it.
        </p>

        <ul
          ref={track}
          className="reel relative mt-7 lg:mt-16 lg:min-h-[560px] lg:border-t lg:border-line"
        >
          {projects.map((project, index) => {
            const Demo = demos[project.id];
            const open = index === active;
            return (
              <li
                key={project.id}
                className="reel-card flex flex-col bg-panel text-white lg:block lg:w-[42%] lg:bg-transparent lg:text-text"
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`${project.id}-panel`}
                    onClick={() => show(index)}
                    className={`w-full px-5 pt-5 pb-3 text-left transition-colors duration-300 lg:px-0 lg:pt-6 lg:pb-2 ${
                      open ? "" : "lg:text-soft lg:hover:text-text"
                    }`}
                  >
                    <span className="block text-[1.4rem] leading-[1.15] font-medium tracking-[-0.02em] lg:text-[2rem]">
                      {project.title}
                    </span>
                    <span className="mt-2 block text-[15px] text-white/70 lg:text-base lg:text-soft">
                      {project.stack.join(", ")}
                    </span>
                  </button>
                </h3>
                <div
                  id={`${project.id}-panel`}
                  inert={!open}
                  className={`grid flex-1 transition-[grid-template-rows,opacity] duration-600 ease-(--ease-out-strong) ${
                    open
                      ? "grid-rows-[1fr]"
                      : "grid-rows-[1fr] lg:grid-rows-[0fr] lg:opacity-0"
                  }`}
                >
                  <div className="flex flex-col overflow-hidden lg:block">
                    <p className="max-w-[48ch] px-5 text-base leading-[1.45] text-white/85 lg:px-0 lg:pt-1 lg:pb-4 lg:text-[17px] lg:leading-normal lg:text-text">
                      {project.body}
                    </p>
                    <div
                      className={`mt-auto h-[400px] overflow-hidden text-white transition-opacity duration-500 lg:absolute lg:top-8 lg:right-0 lg:mt-0 lg:h-[528px] lg:w-[53%] lg:rounded-[18px] lg:bg-panel ${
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
        <ReelSteps
          labels={projects.map(({ title }) => title)}
          active={active}
          onShow={show}
        />
      </div>
    </section>
  );
}
