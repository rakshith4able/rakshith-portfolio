"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { contexts, toolGroups, type Context } from "@/data";

type Filter = Context | "all";
const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  ...contexts,
];

export default function Tools() {
  const [filter, setFilter] = useState<Filter>("all");

  return (
    <section id="tools" className="bg-ground py-16 md:py-36">
      <div className="gutter">
        <div className="contents justify-between gap-8 lg:flex lg:items-end">
          <h2 className="display max-w-[14ch] text-[clamp(2.5rem,5vw,5rem)]">
            Tools, and where I used them
          </h2>
          <div
            role="group"
            aria-label="Show tools used at"
            className="sticky top-0 z-10 -mx-1.5 mt-5 flex flex-wrap bg-ground py-1.5 font-medium sm:-mx-3 sm:text-lg lg:static lg:mt-0 lg:py-0"
          >
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={`relative h-12 px-1.5 sm:px-3 transition-colors ${
                  filter === item.id ? "" : "text-soft hover:text-text"
                }`}
              >
                {item.label}
                {filter === item.id && (
                  <motion.span
                    layoutId="tool-filter"
                    className="absolute inset-x-1.5 sm:inset-x-3 bottom-1.5 h-0.5 bg-link"
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        <dl className="mt-3 lg:mt-16">
          {toolGroups.map((group) => (
            <div
              key={group.title}
              className="grid gap-x-12 gap-y-2 border-t border-line py-6 lg:gap-y-3 lg:grid-cols-[260px_1fr] lg:py-9"
            >
              <dt className="text-soft lg:pt-2">{group.title}</dt>
              <dd>
                <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[1.25rem] leading-normal tracking-[-0.015em] lg:gap-x-9 lg:gap-y-1.5 lg:text-[1.9rem]">
                  {group.tools.map((tool) => {
                    const match =
                      filter === "all" || tool.used.includes(filter);
                    return (
                      <li
                        key={tool.name}
                        className={`transition-opacity duration-500 ${match ? "" : "opacity-25"}`}
                      >
                        {tool.name}
                        {filter !== "all" && !match && (
                          <span className="sr-only"> (not used there)</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
