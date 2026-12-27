"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../gradient-descent/_figures/plot";

/**
 * Numbers that glide to wherever they are next set, rather than jumping
 * there: the heights of some bars, say, when another token is chosen. With
 * reduced motion they arrive at once.
 */
export function useGlide(target: readonly number[], duration = 380): readonly number[] {
  const [shown, setShown] = useState(target);
  // Where the numbers are on screen right now, for the next glide to leave from.
  const current = useRef(target);
  const key = target.join(" ");

  useEffect(() => {
    const to = key.split(" ").map(Number);
    const from = current.current;
    if (from.join(" ") === key) return;

    const span = prefersReducedMotion() || from.length !== to.length ? 0 : duration;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = span === 0 ? 1 : Math.min(1, Math.max(0, (now - began) / span));
      const eased = 1 - (1 - progress) ** 3;
      const next =
        progress === 1 ? to : to.map((value, i) => from[i] + (value - from[i]) * eased);
      current.current = next;
      setShown(next);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [key, duration]);

  return shown;
}
