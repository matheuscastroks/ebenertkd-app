"use client";

import type { Transition } from "motion/react";
import { motion, useAnimation, useReducedMotion } from "motion/react";
import type { HTMLAttributes } from "react";
import { forwardRef, useCallback, useImperativeHandle, useRef } from "react";

import { cn } from "@/lib/utils";
import { useParentHoverAnimation } from "@/lib/use-parent-hover-animation";

export interface ChevronsUpDownIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface ChevronsUpDownIconProps extends HTMLAttributes<HTMLSpanElement> {
  size?: number;
  strokeWidth?: number;
}

const DEFAULT_TRANSITION: Transition = {
  type: "spring",
  stiffness: 250,
  damping: 25,
};

const ChevronsUpDownIcon = forwardRef<
  ChevronsUpDownIconHandle,
  ChevronsUpDownIconProps
>(({ onMouseEnter, onMouseLeave, className, size = 16, strokeWidth = 2, "aria-hidden": ariaHidden, ...props }, ref) => {
  const controls = useAnimation();
  const shouldReduceMotion = useReducedMotion();
  const isControlledRef = useRef(false);
  const resolvedAriaHidden = props["aria-label"] ? undefined : (ariaHidden ?? true);

  const start = useCallback(() => {
    if (!shouldReduceMotion) controls.start("animate");
  }, [controls, shouldReduceMotion]);

  const stop = useCallback(() => {
    controls.start("normal");
  }, [controls]);

  const { containerRef, hasInteractiveParentRef } = useParentHoverAnimation<HTMLSpanElement>(
    isControlledRef,
    start,
    stop
  );

  useImperativeHandle(ref, () => {
    isControlledRef.current = true;

    return {
      startAnimation: () => {
        if (!shouldReduceMotion) controls.start("animate");
      },
      stopAnimation: () => controls.start("normal"),
    };
  });

  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<HTMLSpanElement>) => {
      if (isControlledRef.current) {
        onMouseEnter?.(e);
      } else if (!hasInteractiveParentRef.current) {
        start();
      }
    },
    [hasInteractiveParentRef, onMouseEnter, start]
  );

  const handleMouseLeave = useCallback(
    (e: React.MouseEvent<HTMLSpanElement>) => {
      if (isControlledRef.current) {
        onMouseLeave?.(e);
      } else if (!hasInteractiveParentRef.current) {
        stop();
      }
    },
    [hasInteractiveParentRef, onMouseLeave, stop]
  );

  return (
    <span
      ref={containerRef}
      aria-hidden={resolvedAriaHidden}
      className={cn("inline-flex shrink-0 items-center justify-center [&>svg]:size-full", className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      <svg
        aria-hidden={props["aria-label"] ? true : resolvedAriaHidden}
        fill="none"
        height={size}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={strokeWidth}
        viewBox="0 0 24 24"
        width={size}
        xmlns="http://www.w3.org/2000/svg"
      >
        <motion.path
          animate={controls}
          d="m7 15 5 5 5-5"
          initial="normal"
          transition={DEFAULT_TRANSITION}
          variants={{
            normal: { translateY: "0%" },
            animate: { translateY: "2px" },
          }}
        />
        <motion.path
          animate={controls}
          d="m7 9 5-5 5 5"
          initial="normal"
          transition={DEFAULT_TRANSITION}
          variants={{
            normal: { translateY: "0%" },
            animate: { translateY: "-2px" },
          }}
        />
      </svg>
    </span>
  );
});

ChevronsUpDownIcon.displayName = "ChevronsUpDownIcon";

export { ChevronsUpDownIcon };
