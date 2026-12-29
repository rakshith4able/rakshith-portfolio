"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { jobs, type Job } from "@/data";
import { useReel } from "@/lib/reel";
import { useCue, type Reel, type Shape } from "@/lib/stage";
import ReelSteps from "./ReelSteps";

/**
 * How a job is laid out. These match the variants in globals.css.
 * `cards` is for phones and tablets: the page scrolls freely, the duties are
 * swiped sideways and the strands change with them.
 * `wide` pins the list beside the strands and opens one duty at a time.
 * `flow` is a plain list on a wide screen, for reduced motion or little height.
 */
const CARDS = "(max-width: 1023px)";
const WIDE =
  "(min-width: 1024px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)";
type Mode = "cards" | "wide" | "flow";

function useMode(): Mode {
  return useSyncExternalStore<Mode>(
    (onChange) => {
      const queries = [CARDS, WIDE].map((query) => window.matchMedia(query));
      queries.forEach((query) => query.addEventListener("change", onChange));
      return () =>
        queries.forEach((query) =>
          query.removeEventListener("change", onChange),
        );
    },
    () =>
      window.matchMedia(CARDS).matches
        ? "cards"
        : window.matchMedia(WIDE).matches
          ? "wide"
          : "flow",
    () => "flow",
  );
}

/** Pinned: an invisible stretch of scrolling that selects one duty. */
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
  const top = index === 0 ? "0px" : `calc(50svh + var(--step) * ${index})`;
  const bottom =
    index === count - 1
      ? "0px"
      : `calc(50svh + var(--step) * ${count - index - 1})`;
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 hidden pinned:block"
      style={{ top, bottom }}
    />
  );
}

/** In a plain list the strands fill the background. */
function Backdrop({ shape }: { shape: Shape }) {
  const ref = useCue<HTMLDivElement>(shape, "work");
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="absolute inset-0 hidden lg:block pinned:hidden"
    />
  );
}

function JobPanel({
  job,
  id,
  hint,
}: {
  job: Job;
  id: string;
  /** Shown over the first card on phones, in place of a caption. */
  hint?: string;
}) {
  const mode = useMode();
  const [step, setStep] = useState(0);
  const article = useRef<HTMLElement>(null);
  const count = job.duties.length;

  // On phones the introduction is the first card and the duties follow it.
  const cards = useRef<Reel>({
    shapes: [job.shape, ...job.duties.map((duty) => duty.shape)],
    at: 0,
  });
  const view = useRef<HTMLDivElement>(null);
  const cue = useCue<HTMLSpanElement>(job.shape, "work", { view, reel: cards });
  const { track, active: card, show } = useReel<HTMLOListElement>(cards);

  const active = mode === "cards" ? card - 1 : step;
  const opening =
    hint ?? job.duties.find((duty) => duty.shape === job.shape)?.caption;
  const caption = job.duties[active]?.caption ?? opening;

  // The strands turn with a finger, and a swipe across them moves the cards.
  const press = useRef(0);
  const down = (event: PointerEvent) => {
    press.current = event.clientX;
  };
  const up = (event: PointerEvent) => {
    const distance = event.clientX - press.current;
    if (Math.abs(distance) < 36) return;
    const next = card - Math.sign(distance);
    if (next >= 0 && next <= count) show(next);
  };

  // A pinned job fades as it leaves, so its text never crosses the menu bar.
  const { scrollYProgress } = useScroll({
    target: article,
    offset: ["end end", "end 45%"],
  });
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0]);
  const fade = mode === "wide" ? { opacity } : undefined;

  return (
    <article
      ref={article}
      data-window
      className="job relative text-white max-lg:flex max-lg:min-h-svh max-lg:flex-col max-lg:pt-4 max-lg:pb-2"
      style={{ "--count": count } as React.CSSProperties}
    >
      {job.duties.map((duty, index) => (
        <span key={duty.title} className="contents">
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

      <span
        ref={cue}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 lg:hidden"
      />
      <div
        ref={view}
        aria-hidden="true"
        onPointerDown={down}
        onPointerUp={up}
        className="min-h-[200px] flex-1 lg:hidden"
      />

      <div className="job-panel">
        <motion.div
          style={fade}
          className="gutter pinned:flex pinned:h-full pinned:flex-col pinned:justify-center pinned:pt-16"
        >
          <div data-solid className="relative lg:w-[54%] lg:max-w-[620px]">
            <p
              key={active}
              aria-hidden="true"
              className="fade-swap mb-3 text-center text-sm text-white/75 lg:hidden"
            >
              {caption}
            </p>
            <h3 className="display text-[1.85rem] lg:text-[clamp(2.75rem,4.2vw,4.25rem)]">
              {job.company}
            </h3>
            <p className="mt-1.5 text-[15px] text-white/85 lg:hidden">
              <span className="font-semibold text-white">{job.title}</span>,{" "}
              {job.period}
            </p>
            <div className="hidden text-lg lg:block">
              <p className="mt-4">
                <span className="font-semibold">{job.title}</span>
                {job.via && ` (${job.via})`}
                <span className="block text-white/75">
                  {job.period}, {job.place}
                </span>
              </p>
              <p className="mt-4 max-w-[54ch] leading-normal text-white/85">
                {job.summary}
              </p>
            </div>

            <ol
              ref={track}
              className="reel mt-3.5 lg:mt-10 lg:space-y-9 pinned:mt-[clamp(1.5rem,4.5vh,3rem)] pinned:space-y-0"
            >
              <li className="reel-card flex flex-col justify-between gap-3 bg-white/[0.09] p-5 lg:hidden">
                <p className="text-[1.2rem] leading-[1.35] font-medium tracking-[-0.01em]">
                  {job.summary}
                </p>
                <p className="text-[15px] text-white/75 first-letter:uppercase">
                  {[job.via, job.place].filter(Boolean).join(", ")}
                </p>
              </li>
              {job.duties.map((duty, index) => {
                const current = mode !== "wide" || index === active;
                return (
                  <li
                    key={duty.title}
                    onClick={
                      mode === "cards" ? () => show(index + 1) : undefined
                    }
                    className="reel-card bg-white/[0.09] p-5 lg:bg-transparent lg:p-0"
                  >
                    <h4
                      className={`text-[1.3rem] leading-[1.2] font-semibold tracking-[-0.015em] transition-colors duration-500 lg:text-2xl lg:leading-[1.15] lg:tracking-normal ${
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
                      className="mt-2 grid transition-[grid-template-rows,opacity] duration-700 ease-(--ease-out-strong) pinned:mt-0 pinned:grid-rows-[0fr] pinned:opacity-0 pinned:data-[active=true]:grid-rows-[1fr] pinned:data-[active=true]:opacity-100"
                    >
                      <p className="max-w-[56ch] overflow-hidden text-base leading-[1.45] text-white/85 lg:text-[17px] lg:leading-normal">
                        {duty.body}
                        <span className="hidden h-3 pinned:block" />
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <ReelSteps
              labels={["Introduction", ...job.duties.map(({ title }) => title)]}
              active={card}
              onShow={show}
            />
          </div>
        </motion.div>

        <motion.div
          style={fade}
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
        <JobPanel
          key={job.company}
          job={job}
          id={`job-${index + 1}`}
          hint={
            index === 0 ? "Swipe the cards and the strands follow." : undefined
          }
        />
      ))}
    </section>
  );
}
