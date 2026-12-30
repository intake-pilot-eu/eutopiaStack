import { useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { useRef, useState } from "react";

/**
 * For a section whose panel stays in place while the visitor scrolls through it. Returns how far along that is, and
 * the number of the last mark that has been passed.
 */
export function usePinnedStep(marks: readonly number[]) {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (value) => {
    setStep(
      Math.max(
        0,
        marks.findLastIndex((mark) => value >= mark),
      ),
    );
  });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, restDelta: 0.001 });
  return { ref, step, progress };
}
