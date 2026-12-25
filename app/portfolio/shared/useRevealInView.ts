"use client";

import { useEffect, useState, type RefObject } from "react";

// Bulletproof scroll-reveal hook that handles normal scrolling, instant #anchor jumps,
// and short mobile/tablet viewports without leaving Framer Motion elements stuck at opacity: 0.
export function useRevealInView(ref: RefObject<HTMLElement | null>): boolean {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || revealed) return;

    const checkVisible = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.15 && rect.bottom > -40) {
        setRevealed(true);
        return true;
      }
      return false;
    };

    if (checkVisible()) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "40px 0px 40px 0px" },
    );
    io.observe(el);

    const onScroll = () => {
      if (checkVisible()) io.disconnect();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref, revealed]);

  return revealed;
}
