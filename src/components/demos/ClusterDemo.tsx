"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

type Pod = { id: number; node: number };

const NODES = ["worker 1", "worker 2", "worker 3"];
const RESCHEDULE_MS = 900;
const initialPods: Pod[] = Array.from({ length: 9 }, (_, id) => ({
  id,
  node: id % NODES.length,
}));

/** Delete a pod and the controller schedules a replacement on the emptiest node. */
export default function ClusterDemo() {
  const [pods, setPods] = useState(initialPods);
  const nextId = useRef(initialPods.length);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  function remove(id: number) {
    setPods((current) => current.filter((pod) => pod.id !== id));
    const replacement = nextId.current++;
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      setPods((current) => {
        const load = NODES.map(
          (_, node) => current.filter((pod) => pod.node === node).length,
        );
        return [
          ...current,
          { id: replacement, node: load.indexOf(Math.min(...load)) },
        ];
      });
    }, RESCHEDULE_MS);
    timers.current.add(timer);
  }

  const missing = initialPods.length - pods.length;

  return (
    <div className="flex h-full flex-col p-5 lg:p-8">
      <p className="text-lg font-semibold">
        Delete a pod. The cluster brings it back.
      </p>
      <div className="mt-4 grid flex-1 grid-cols-3 gap-2.5 lg:mt-5 lg:gap-3">
        {NODES.map((name, node) => (
          <div
            key={name}
            className="flex flex-col rounded-xl bg-white/6 p-3 lg:p-4"
          >
            <div className="grid flex-1 content-start justify-items-center gap-2 lg:grid-cols-2">
              <AnimatePresence mode="popLayout">
                {pods
                  .filter((pod) => pod.node === node)
                  .map((pod) => (
                    <motion.button
                      key={pod.id}
                      layout
                      type="button"
                      aria-label={`Delete a pod on ${name}`}
                      onClick={() => remove(pod.id)}
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{
                        scale: 0.6,
                        opacity: 0,
                        backgroundColor: "#ff7430",
                      }}
                      whileHover={{ backgroundColor: "#ff7430" }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="h-13 w-13 rounded-[10px] bg-[#4567f2] lg:h-16 lg:w-16"
                    />
                  ))}
              </AnimatePresence>
            </div>
            <span className="text-center text-sm whitespace-nowrap text-white/75 lg:text-left lg:text-[17px]">
              {name}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-4 font-mono text-[15px]" aria-live="polite">
        {pods.length}/{initialPods.length} running
        {missing > 0 && `, ${missing} starting`}
      </p>
    </div>
  );
}
