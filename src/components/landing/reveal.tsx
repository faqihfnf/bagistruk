"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/components/ui/cn";

interface RevealProps {
  as?: "div" | "li";
  /** Stagger for siblings, in ms, so a row of cards comes in one after another. */
  delay?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Rises and fades its content in the first time it scrolls into view. The server renders it
 * visible; only an element still below the fold is hidden, and only once the script runs, so
 * there is no flash, no hidden content without JavaScript, and a link to #section shows at once.
 * Reduced motion leaves everything as rendered.
 */
export function Reveal({ as: Tag = "div", delay = 0, className, children }: RevealProps) {
  const ref = useRef<HTMLDivElement & HTMLLIElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.reveal = "hidden";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.dataset.reveal = "shown";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const style: CSSProperties | undefined = delay ? { transitionDelay: `${delay}ms` } : undefined;
  return (
    <Tag
      ref={ref}
      style={style}
      className={cn(
        "transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none",
        "data-[reveal=hidden]:translate-y-6 data-[reveal=hidden]:opacity-0",
        className
      )}
    >
      {children}
    </Tag>
  );
}
