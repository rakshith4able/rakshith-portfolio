"use client";

import { useEffect, useState } from "react";

const encoder = new TextEncoder();
const SALT = encoder.encode("portfolio-demo");
// A fixed IV keeps the output steady while you type. Real use needs a random one.
const IV = new Uint8Array(16);

async function encrypt(message: string, password: string) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: SALT, iterations: 20_000, hash: "SHA-256" },
    material,
    { name: "AES-CBC", length: 128 },
    false,
    ["encrypt"],
  );
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-CBC", iv: IV },
    key,
    encoder.encode(message),
  );
  return Array.from(new Uint8Array(encrypted), (byte) =>
    byte.toString(16).padStart(2, "0"),
  );
}

/** Real AES-128, using the browser's own crypto. */
export default function CipherDemo() {
  const [message, setMessage] = useState("Hello from Canada");
  const [password, setPassword] = useState("change me");
  const [output, setOutput] = useState<string[]>([]);

  useEffect(() => {
    let current = true;
    // crypto.subtle only exists on https and localhost.
    if (!globalThis.crypto?.subtle) return;
    encrypt(message, password)
      .then((result) => current && setOutput(result))
      .catch(() => current && setOutput([]));
    return () => {
      current = false;
    };
  }, [message, password]);

  const field =
    "mt-1.5 h-12 w-full rounded-[10px] bg-white/10 px-3 text-base font-normal lg:px-4 lg:font-semibold";

  return (
    <div className="flex h-full flex-col p-5 lg:p-8">
      <div className="grid grid-cols-[1.5fr_1fr] gap-3 font-semibold">
        <label>
          Message
          <input
            className={field}
            value={message}
            maxLength={31}
            autoComplete="off"
            onChange={(event) => setMessage(event.target.value)}
          />
        </label>
        <label>
          Key phrase
          <input
            className={field}
            value={password}
            maxLength={24}
            autoComplete="off"
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
      </div>
      <div
        aria-hidden="true"
        className="mt-5 grid flex-1 content-center gap-1.5 font-mono text-[13px] font-medium lg:text-[15px]"
        style={{ gridTemplateColumns: "repeat(8, minmax(0, 1fr))" }}
      >
        {output.map((byte, index) => (
          <span
            key={index}
            className="flex h-10 items-center justify-center rounded-[8px] lg:h-14 transition-colors duration-500"
            style={{
              backgroundColor: `color-mix(in oklab, #4567f2, #131b40 ${(parseInt(byte, 16) / 255) * 100}%)`,
            }}
          >
            {byte}
          </span>
        ))}
      </div>
      <p className="mt-4">Change one letter and its whole block changes.</p>
    </div>
  );
}
