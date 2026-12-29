"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FiMoon, FiSun } from "react-icons/fi";
import Mark from "@/components/Mark";
import { navItems, profile } from "@/data";
import { setTheme, useTheme } from "@/lib/theme";

const allItems = [...navItems, { name: "Contact", href: "#contact" }];

export default function Nav() {
  const [active, setActive] = useState("#top");
  const [open, setOpen] = useState(false);
  const theme = useTheme();
  const otherTheme = theme === "dark" ? "light" : "dark";
  // Over the dark stage the bar goes clear and white. In the work section that
  // is only while the text is pinned: otherwise it scrolls beneath the bar.
  const bar =
    open || !["#top", "#work", "#contact"].includes(active)
      ? "bg-ground text-text"
      : active === "#work"
        ? "bg-ground text-text pinned:nav-clear pinned:bg-transparent pinned:text-white pocket:nav-clear pocket:bg-transparent pocket:text-white"
        : "nav-clear text-white";

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
        }
      },
      { rootMargin: "-30px 0px -95% 0px" },
    );
    document
      .querySelectorAll("section[id], footer[id]")
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 text-base font-medium transition-colors duration-300 ${bar}`}
    >
      <nav aria-label="Main" className="gutter">
        <div className="flex h-[68px] items-center justify-between">
          <a
            href="#top"
            className="group flex h-11 items-center gap-3 font-semibold"
          >
            <Mark className="h-9 w-9" />
            {profile.name}
          </a>
          <div className="flex items-center">
            <ul className="mr-3 hidden items-center lg:flex">
              {allItems.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={active === item.href ? "location" : undefined}
                    className="group/link relative flex h-11 items-center px-4"
                  >
                    {item.name}
                    {active === item.href ? (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-x-4 bottom-1.5 h-0.5 bg-current"
                        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      />
                    ) : (
                      <span className="absolute inset-x-4 bottom-1.5 h-0.5 origin-left scale-x-0 bg-current opacity-50 transition-transform duration-300 group-hover/link:scale-x-100" />
                    )}
                  </a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              aria-label={`Switch to ${otherTheme} mode`}
              title={`Switch to ${otherTheme} mode`}
              onClick={() => setTheme(otherTheme)}
              className="flex h-11 w-11 items-center justify-center rounded-[10px] text-lg transition-colors hover:bg-current/12"
            >
              {theme === "dark" ? (
                <FiSun aria-hidden="true" />
              ) : (
                <FiMoon aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen(!open)}
              className="-mr-3 h-11 px-3 font-semibold lg:hidden"
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.ul
              id="mobile-menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden lg:hidden"
            >
              {allItems.map((item) => (
                <li key={item.href} className="last:pb-6">
                  <a
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="display flex h-14 items-center text-3xl"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
