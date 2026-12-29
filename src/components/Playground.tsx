"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import {
  evaluate,
  initialState,
  QUOTA_LIMIT,
  QUOTA_WINDOW_MS,
  stations,
  type TokenState,
  type Verdict,
} from "@/lib/gateway";
import { gsap, usePrefersReducedMotion } from "@/lib/motion";

type LogEntry = Verdict & { id: number };

const BURST = 5;
const BURST_GAP_S = 0.13;
const ORANGE = "#ff7430";
const tokenOptions: { id: TokenState; label: string }[] = [
  { id: "valid", label: "Valid" },
  { id: "expired", label: "Expired" },
  { id: "missing", label: "Missing" },
];

/** Half of a tilted ring. The request passes between the back and front halves. */
function Ring({
  side,
  className,
}: {
  side: "back" | "front";
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 160 60"
      aria-hidden="true"
      data-ring
      className={`absolute inset-0 h-full w-full overflow-visible transition-colors duration-500 ${className} ${
        side === "front" ? "z-20" : "opacity-55"
      }`}
    >
      <path
        d={
          side === "front"
            ? "M4 30a76 24 0 0 0 152 0"
            : "M4 30a76 24 0 0 1 152 0"
        }
        transform="rotate(-6 80 30)"
        fill="none"
        stroke="currentColor"
        strokeWidth={side === "front" ? 3 : 2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function Playground() {
  const track = useRef<HTMLOListElement>(null);
  const gateway = useRef(initialState());
  const nextId = useRef(1);
  const reduced = usePrefersReducedMotion();
  const [certificate, setCertificate] = useState(true);
  const [token, setToken] = useState<TokenState>("valid");
  const [log, setLog] = useState<LogEntry[]>([]);
  const [quotaUsed, setQuotaUsed] = useState(0);
  const latest = log[0];

  const finish = (entry: LogEntry) =>
    setLog((entries) => [entry, ...entries].slice(0, 7));

  function animate(entry: LogEntry) {
    const host = track.current;
    if (!host || reduced) return finish(entry);

    const light = document.createElement("span");
    light.className = "request z-10";
    host.querySelector("[data-lane]")?.appendChild(light);

    const stop = stations.findIndex(({ id }) => id === entry.stoppedAt);
    const step = host.offsetHeight / stations.length;
    const at = (index: number) => step * (index + 0.5);
    const passed = entry.status === 200;
    const timeline = gsap.timeline({ onComplete: () => light.remove() });
    timeline.fromTo(
      light,
      { y: 0, autoAlpha: 0 },
      { y: at(0), autoAlpha: 1, duration: 0.45, ease: "power1.in" },
    );
    for (let index = 1; index <= stop; index++) {
      timeline.to(light, { y: at(index), duration: 0.3, ease: "none" });
    }
    timeline.call(() => finish(entry));
    if (passed) {
      timeline.to(light, {
        scaleY: 0,
        autoAlpha: 0,
        duration: 0.35,
        transformOrigin: "50% 100%",
      });
    } else {
      // Refused requests peel away, like the orange strands in the hero.
      timeline
        .set(light, {
          color: ORANGE,
          filter: `drop-shadow(0 0 10px ${ORANGE})`,
        })
        .to(light, {
          x: -90,
          y: at(stop) + 46,
          rotation: 62,
          autoAlpha: 0,
          duration: 0.8,
          ease: "power2.out",
        });
    }
  }

  function sendOne() {
    const result = evaluate(gateway.current, {
      certificate,
      token,
      at: performance.now(),
    });
    gateway.current = result.state;
    const expired =
      performance.now() - result.state.windowStart >= QUOTA_WINDOW_MS;
    setQuotaUsed(expired ? 0 : result.state.quotaUsed);
    animate({ ...result.verdict, id: nextId.current++ });
  }

  function sendBurst() {
    for (let index = 0; index < BURST; index++) {
      gsap.delayedCall(index * BURST_GAP_S, sendOne);
    }
  }

  function reset() {
    gateway.current = initialState();
    setQuotaUsed(0);
    setLog([]);
  }

  return (
    <section id="gateway" className="bg-ground py-16 md:py-36">
      <div className="gutter grid gap-x-12 lg:grid-cols-[1fr_220px_minmax(0,1.3fr)] lg:grid-rows-[1fr_auto]">
        {/* On phones the checks sit right above the buttons, in view of both. */}
        <div className="max-lg:contents lg:col-span-2">
          <h2 className="display text-[clamp(2.1rem,4.3vw,4rem)]">
            Send a request through the gateway
          </h2>
          <p className="mt-4 max-w-[48ch] text-soft lg:mt-6 lg:text-lg">
            This is the kind of policy chain I build in Apigee. Break something,
            send a request, and see which check stops it.
          </p>

          <div className="mt-4 grid gap-3 max-lg:order-3 lg:mt-10 lg:flex lg:flex-wrap lg:gap-x-10 lg:gap-y-6">
            <div className="max-lg:flex max-lg:items-center max-lg:justify-between">
              <p id="cert-label" className="text-soft lg:mb-2">
                Client certificate
              </p>
              <button
                type="button"
                role="switch"
                aria-checked={certificate}
                aria-labelledby="cert-label"
                onClick={() => setCertificate(!certificate)}
                className="flex h-12 items-center gap-3 rounded-[10px] bg-field pr-5 pl-3 font-medium"
              >
                <span
                  className={`flex h-7 w-12 rounded-full p-1 transition-colors duration-300 ${
                    certificate
                      ? "justify-end bg-blue"
                      : "justify-start bg-soft"
                  }`}
                >
                  <motion.span
                    layout
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="h-5 w-5 rounded-full bg-white"
                  />
                </span>
                <span className="w-16 text-left">
                  {certificate ? "Sent" : "Not sent"}
                </span>
              </button>
            </div>

            <fieldset className="max-lg:flex max-lg:items-center max-lg:justify-between">
              <legend className="text-soft max-lg:sr-only lg:mb-2">
                Access token
              </legend>
              <span aria-hidden="true" className="text-soft lg:hidden">
                Token
              </span>
              <div className="flex h-12 rounded-[10px] bg-field p-1">
                {tokenOptions.map((option) => (
                  <label
                    key={option.id}
                    className={`relative flex cursor-pointer items-center rounded-[7px] px-4 font-medium transition-colors has-focus-visible:outline-3 has-focus-visible:outline-orange sm:px-5 ${
                      token === option.id ? "text-white" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="token"
                      value={option.id}
                      checked={token === option.id}
                      onChange={() => setToken(option.id)}
                      className="sr-only"
                    />
                    {token === option.id && (
                      <motion.span
                        layoutId="token-active"
                        className="absolute inset-0 rounded-[7px] bg-blue"
                        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}
                    <span className="relative">{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 max-lg:order-4 lg:mt-7 lg:flex">
            <button
              type="button"
              onClick={sendOne}
              className="action justify-center bg-solid text-on-solid hover:bg-blue hover:text-white"
            >
              Send request
            </button>
            <button
              type="button"
              onClick={sendBurst}
              className="action justify-center bg-field hover:bg-blue hover:text-white"
            >
              Send {BURST} at once
            </button>
          </div>
        </div>
        <div
          role="log"
          aria-label="Gateway responses"
          className="mt-3 max-lg:order-2 lg:row-start-2 lg:mt-14 lg:min-h-[150px]"
        >
          <motion.p
            key={latest?.id ?? 0}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="flex min-h-12 items-center gap-4 lg:block"
          >
            <span
              className={`display text-[2.6rem] tabular-nums lg:block lg:text-[5.5rem] ${
                !latest
                  ? "text-line"
                  : latest.status === 200
                    ? ""
                    : "text-[#d9480f] in-data-[theme=dark]:text-orange"
              }`}
            >
              {latest?.status ?? "000"}
            </span>
            <span className="leading-snug lg:mt-2 lg:block lg:text-lg">
              {latest?.message ?? "Waiting for the first request"}
            </span>
          </motion.p>
        </div>
        <div className="mt-8 max-lg:order-5 lg:row-start-2 lg:mt-14">
          <p className="text-soft">Quota this minute</p>
          <p className="mt-1 text-2xl font-medium tabular-nums">
            {quotaUsed} of {QUOTA_LIMIT}
          </p>
          <div className="mt-3 flex gap-1" aria-hidden="true">
            {Array.from({ length: QUOTA_LIMIT }, (_, index) => (
              <span
                key={index}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  index >= quotaUsed
                    ? "bg-line"
                    : quotaUsed === QUOTA_LIMIT
                      ? "bg-orange"
                      : "bg-blue"
                }`}
              />
            ))}
          </div>
          <p className="mt-4 text-[15px] leading-snug text-soft">
            A simulation in your browser. No real API is called.{" "}
            <button
              type="button"
              onClick={reset}
              className="-my-3 inline-block py-3 font-semibold text-link underline underline-offset-4"
            >
              Reset it
            </button>
          </p>
        </div>

        <ol
          ref={track}
          className="relative self-center max-lg:order-1 max-lg:mt-5 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:pl-6"
        >
          <li
            data-lane
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-[92px] sm:w-[190px] lg:left-6 lg:w-[150px] xl:w-[190px]"
          >
            <span className="absolute inset-y-0 left-1/2 w-px bg-line" />
          </li>
          {stations.map((station) => {
            const hit = latest?.stoppedAt === station.id;
            const failed = hit && latest.status !== 200;
            const tone = failed
              ? "text-orange"
              : hit
                ? "text-link"
                : "text-soft";
            return (
              <li
                key={station.id}
                className="flex h-[58px] items-center gap-5 sm:h-[104px] sm:gap-10 lg:h-[112px] lg:gap-7 xl:h-[126px]"
              >
                <span className="relative h-[34px] w-[92px] shrink-0 sm:h-[71px] sm:w-[190px] lg:h-[56px] lg:w-[150px] xl:h-[71px] xl:w-[190px]">
                  <Ring side="back" className={tone} />
                  <Ring side="front" className={tone} />
                  {station.id === "target" && (
                    <span
                      className={`absolute top-1/2 left-1/2 h-4 w-4 -translate-1/2 rounded-full transition-colors duration-500 ${
                        hit ? "bg-link" : "bg-soft"
                      }`}
                    />
                  )}
                </span>
                <span>
                  <span className="block text-[17px] leading-tight font-semibold sm:text-2xl">
                    {station.name}
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-soft sm:max-w-[24ch] sm:text-[17px]">
                    {station.detail}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
