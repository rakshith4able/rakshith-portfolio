"use client";

import { useState } from "react";

const examples = [
  { label: "Normal", value: "42" },
  { label: "Always true", value: "0' OR '1'='1" },
  { label: "Comment", value: "42' -- " },
];

/** Shows why unescaped input is dangerous. No query is run. */
export default function InjectionDemo() {
  const [value, setValue] = useState(examples[1].value);
  const quote = value.indexOf("'");
  const injected = quote >= 0;

  return (
    <div className="flex h-full flex-col p-5 lg:p-8">
      <label htmlFor="injection-input" className="text-lg font-semibold">
        Type a user ID, or something sneakier
      </label>
      <input
        id="injection-input"
        value={value}
        maxLength={36}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => setValue(event.target.value)}
        className="mt-4 h-13 w-full rounded-[10px] bg-white/10 px-4 font-mono text-base"
      />
      <div className="mt-3 flex flex-wrap gap-1.5 text-sm font-semibold lg:gap-2 lg:text-[15px]">
        {examples.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => setValue(example.value)}
            className="h-11 rounded-[10px] bg-white/10 px-2.5 transition-colors lg:px-4 hover:bg-white/20"
          >
            {example.label}
          </button>
        ))}
      </div>
      <p className="mt-auto font-mono text-[15px] leading-relaxed break-words lg:text-xl lg:leading-relaxed">
        SELECT * FROM users WHERE id = &apos;
        {injected ? value.slice(0, quote) : value}
        {injected && (
          <mark className="rounded bg-orange px-1 whitespace-pre-wrap text-ink">
            {value.slice(quote)}
          </mark>
        )}
        &apos;
      </p>
      <p className="mt-3 min-h-[3.1em]" aria-live="polite">
        {injected
          ? "The quote closes the string early, so the database would run the rest as code."
          : "The input stays inside the quotes, so the query does what it should."}
      </p>
    </div>
  );
}
