"use client";

import { ScrollArea as ScrollAreaPrimitive } from "radix-ui";
import type React from "react";
import { cn } from "@/lib/utils";

export const ScrollArea = (
  props: React.ComponentProps<typeof ScrollAreaPrimitive.Root> & { viewportProps?: React.ComponentProps<typeof ScrollAreaPrimitive.Viewport> }
) => {
  const { className, children, viewportProps, ...rest } = props;

  return (
    <ScrollAreaPrimitive.Root
      className={cn("cn-scroll-area relative flex flex-col", className)}
      data-slot="scroll-area"
      {...rest}
    >
      <ScrollAreaPrimitive.Viewport
        className="cn-scroll-area-viewport size-full min-h-0 rounded-md outline-none transition-[color,box-shadow] focus-visible:outline-1 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        data-slot="scroll-area-viewport"
        {...viewportProps}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
};

export const ScrollBar = (
  props: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
) => {
  const { className, orientation = "vertical", ...rest } = props;

  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      className={cn(
        "data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:border-t data-[orientation=horizontal]:border-t-transparent data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2.5 data-[orientation=vertical]:border-s data-[orientation=vertical]:border-s-transparent flex touch-none select-none p-px transition-colors",
        className
      )}
      data-orientation={orientation}
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      {...rest}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        className="rounded-full relative flex-1 bg-border"
        data-slot="scroll-area-thumb"
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  );
};
