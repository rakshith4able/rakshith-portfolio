"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { jobs, type Job } from "@/data";
import { useCue, type Shape } from "@/lib/stage";

/**
 * How a job is laid out. These match the variants in globals.css.
 * `wide` pins the list beside the strands and opens one duty at a time.
 * `pocket` pins one duty at a time below the strands, for phones and tablets.
 * `flow` is a plain page, for reduced motion and very short screens.
 */
const MOTION = "(prefers-reduced-motion: no-preference)";
const WIDE = `(min-width: 1024px) and (min-height: 720px) and ${MOTION}`;
const POCKET = `(max-width: 1023px) and (min-height: 540px) and ${MOTION}`;
type Mode = "wide" | "pocket" | "flow";

function useMode(): Mode {
  return useSyncExternalStore<Mode>(
    (onChange) => {
      const queries = [WIDE, POCKET].map((query) => window.matchMedia(query));
      queries.forEach((query) => query.addEventListener("change", onChange));
      return () =>
        queries.forEach((query) =>
          query.removeEventListener("change", onChange),
        );
    },
    () =>
      window.matchMedia(WIDE).matches
        ? "wide"
        : window.matchMedia(POCKET).matches
          ? "pocket"
          : "flow",
    () => "flow",
  );
}

/** The job's introduction, which has a step of its own on phones. */
const INTRO = -1;

/** An invisible stretch of scrolling that selects one duty and its shape. */
function Step({
  index,
  count,
  shape,
  onEnter,
}: {
  index: number;
  count: number;
  shape: Shape;
  onEnter: (index: number) => void;
}) {
  const ref = useCue<HTMLSpanElement>(shape, "work");
  const enter = useRef(onEnter);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && enter.current(index),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [index, ref]);

  // The first step also covers the way in, and the last one the way out.
  // `--lead` is 1 where the introduction takes the first step, otherwise 0.
  const top =
    index === INTRO
      ? "0px"
      : index === 0
        ? "calc((50svh + var(--step)) * var(--lead))"
        : `calc(50svh + var(--step) * (${index} + var(--lead)))`;
  const bottom =
    index === count - 1
      ? "0px"
      : `calc(50svh + var(--step) * ${count - index - 1})`;
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 hidden pocket:block ${
        index === INTRO ? "" : "pinned:block"
      }`}
      style={{ top, bottom }}
    />
  );
}

/** In a plain page: a clear strip for the strands, or the whole background. */
function Backdrop({ shape }: { shape: Shape }) {
  const ref = useCue<HTMLDivElement>(shape, "work");
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="h-[52svh] lg:absolute lg:inset-0 lg:h-auto pinned:hidden pocket:hidden"
    />
  );
}

function JobPanel({ job, id }: { job: Job; id: string }) {
  const mode = useMode();
  const [step, setStep] = useState(0);
  const active = mode === "pocket" ? step : Math.max(0, step);
  const article = useRef<HTMLElement>(null);
  const count = job.duties.length;

  // A pinned job fades as it leaves, so its text never crosses the menu bar.
  const { scrollYProgress } = useScroll({
    target: article,
    offset: ["end end", "end 45%"],
  });
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0]);

  const slide = (index: number) =>
    index === active ? "active" : index < active ? "past" : "next";

  return (
    <article
      ref={article}
      data-window
      className="job relative text-white"
      style={{ "--count": count } as React.CSSProperties}
    >
      <Step index={INTRO} count={count} shape={job.shape} onEnter={setStep} />
      {job.duties.map((duty, index) => (
        <span key={duty.title}>
          <Step
            index={index}
            count={count}
            shape={duty.shape}
            onEnter={setStep}
          />
          <span
            id={`${id}-${index + 1}`}
            className="absolute"
            style={{ top: `calc(var(--step) * ${index} + 4svh)` }}
          />
        </span>
      ))}
      <Backdrop shape={job.shape} />

      <div className="job-panel">
        <motion.div
          style={mode === "flow" ? undefined : { opacity }}
          className="gutter pinned:flex pinned:h-full pinned:flex-col pinned:justify-center pinned:pt-16 pocket:absolute pocket:inset-x-0 pocket:top-[49svh]"
        >
          <div
            aria-hidden="true"
            className="mb-5 hidden items-center gap-4 text-[15px] pocket:flex"
          >
            <span
              className={`transition-opacity duration-300 ${active === INTRO ? "opacity-0" : "text-white/75"}`}
            >
              {job.company}
            </span>
            <span
              className={`flex flex-1 gap-1.5 transition-opacity duration-300 ${active === INTRO ? "opacity-0" : ""}`}
            >
              {job.duties.map((duty, index) => (
                <span
                  key={duty.title}
                  className={`h-0.5 flex-1 rounded-full transition-colors duration-500 ${
                    index <= active ? "bg-white" : "bg-white/25"
                  }`}
                />
              ))}
            </span>
          </div>

          <div data-solid className="relative lg:w-[54%] lg:max-w-[620px]">
            <div className="slide pocket:-mt-10" data-slide={slide(INTRO)}>
              <h3 className="display text-[clamp(2.75rem,4.2vw,4.25rem)]">
                {job.company}
              </h3>
              <p className="mt-4 text-lg">
                <span className="font-semibold">{job.title}</span>
                {job.via && ` (${job.via})`}
                <span className="block text-white/75">
                  {job.period}, {job.place}
                </span>
              </p>
              <p className="mt-4 max-w-[54ch] text-lg leading-normal text-white/85">
                {job.summary}
              </p>
            </div>
            <ol className="mt-10 space-y-9 pinned:mt-[clamp(1.5rem,4.5vh,3rem)] pinned:space-y-0 pocket:m-0 pocket:space-y-0">
              {job.duties.map((duty, index) => {
                const current = mode !== "wide" || index === active;
                return (
                  <li
                    key={duty.title}
                    className="slide"
                    data-slide={slide(index)}
                  >
                    <h4
                      className={`text-[1.65rem] leading-[1.15] font-semibold tracking-[-0.02em] transition-colors duration-500 lg:text-2xl lg:tracking-normal ${
                        current ? "" : "text-white/55 hover:text-white"
                      }`}
                    >
                      {mode === "wide" ? (
                        <a
                          href={`#${id}-${index + 1}`}
                          aria-current={current ? "step" : undefined}
                          className="block py-[clamp(5px,0.9vh,10px)]"
                        >
                          {duty.title}
                        </a>
                      ) : (
                        duty.title
                      )}
                    </h4>
                    <div
                      data-active={index === active}
                      className="mt-3 grid transition-[grid-template-rows,opacity] duration-700 ease-(--ease-out-strong) lg:mt-2 pinned:mt-0 pinned:grid-rows-[0fr] pinned:opacity-0 pinned:data-[active=true]:grid-rows-[1fr] pinned:data-[active=true]:opacity-100"
                    >
                      <p className="max-w-[56ch] overflow-hidden text-[17px] leading-normal text-white/85">
                        {duty.body}
                        <span className="hidden h-3 pinned:block" />
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </motion.div>

        <motion.div
          style={mode === "flow" ? undefined : { opacity }}
          className="job-caption gutter pointer-events-none absolute hidden text-white/75"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={active}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
            >
              {job.duties[active]?.caption}
            </motion.p>
          </AnimatePresence>
        </motion.div>
      </div>
    </article>
  );
}

export default function Work() {
  return (
    <section id="work">
      <h2 className="sr-only">Work</h2>
      {jobs.map((job, index) => (
        <JobPanel key={job.company} job={job} id={`job-${index + 1}`} />
      ))}
    </section>
  );
}
