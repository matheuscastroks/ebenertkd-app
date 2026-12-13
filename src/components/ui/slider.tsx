"use client";

import { Slider as SliderPrimitive } from "radix-ui";
import React from "react";
import { cn } from "@/lib/utils";
import { FieldLabel } from "@/components/ui/field";

type SliderProps = React.ComponentProps<typeof SliderPrimitive.Root> & {
  /** The text a screen reader announces for a thumb's value ("12 months"). */
  getAriaValueText?: (value: number, index: number) => string;
};

/**
 * Where a `SliderLabel` inside `Slider` hands up its `id`, for the slider
 * to pass to each thumb as `aria-labelledby`.
 */
const SliderLabelContext = React.createContext<React.Dispatch<
  React.SetStateAction<string | undefined>
> | null>(null);

/**
 * Radix names a thumb only when there are two or more ("Minimum",
 * "Maximum"); the slider's `aria-label` / `aria-labelledby` name each thumb
 * (the `role="slider"` element) instead of the root, which has no role.
 */
export const Slider = (props: SliderProps) => {
  const {
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    className,
    defaultValue,
    disabled,
    getAriaValueText,
    name,
    value,
    min = 0,
    max = 100,
    onValueChange,
    children,
    ...rest
  } = props;

  const [live, setLive] = React.useState(() =>
    Array.isArray(defaultValue) ? defaultValue : [min, max]
  );
  const [labelId, setLabelId] = React.useState<string>();
  const values = Array.isArray(value) ? value : live;
  const handleValueChange = (next: number[]) => {
    setLive(next);
    onValueChange?.(next);
  };
  // Only when set: Radix spreads a thumb's props over its own "Minimum" /
  // "Maximum", so even an undefined `aria-label` would erase them.
  const thumbLabel = ariaLabel === undefined ? {} : { "aria-label": ariaLabel };

  return (
    <SliderLabelContext.Provider value={setLabelId}>
      <SliderPrimitive.Root
        className={cn(
          "data-vertical:min-h-40 relative flex w-full touch-none select-none items-center data-vertical:h-full data-vertical:w-auto data-vertical:flex-col data-disabled:opacity-50",
          className
        )}
        data-slot="slider"
        defaultValue={defaultValue}
        disabled={disabled}
        max={max}
        min={min}
        // Radix doesn't disable the hidden inputs it submits through, so a
        // disabled slider loses its `name` instead and sends nothing.
        name={disabled ? undefined : name}
        onValueChange={handleValueChange}
        value={value}
        {...rest}
      >
        {children}
        <SliderPrimitive.Track
          className="bg-muted rounded-full data-[orientation=horizontal]:h-1.5 data-vertical:w-1 relative grow overflow-hidden data-vertical:h-full data-[orientation=horizontal]:w-full"
          data-slot="slider-track"
        >
          <SliderPrimitive.Range
            className="bg-primary absolute select-none data-horizontal:h-full data-vertical:w-full"
            data-slot="slider-range"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: values.length }, (_, index) => {
          const key = `slider-thumb-${index}`;

          return (
            <SliderPrimitive.Thumb
              {...thumbLabel}
              aria-labelledby={ariaLabelledBy ?? labelId}
              aria-valuetext={getAriaValueText?.(values[index] ?? min, index)}
              className="border-ring ring-ring/50 relative size-5 rounded-full border bg-white transition-[color,box-shadow] after:absolute after:-inset-2 hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden active:ring-3 block shrink-0 select-none disabled:pointer-events-none disabled:opacity-50"
              data-slot="slider-thumb"
              key={key}
            />
          );
        })}
      </SliderPrimitive.Root>
    </SliderLabelContext.Provider>
  );
};

/**
 * Inside `Slider`, names every thumb, as `aria-labelledby` would. Children
 * of `Slider` sit in the track's row, so a visible label goes above it
 * instead: give it an `id` and pass that to `Slider` as `aria-labelledby`.
 */
export const SliderLabel = (props: React.ComponentProps<typeof FieldLabel>) => {
  const { children, id, ...rest } = props;
  const generatedId = React.useId();
  const labelId = id ?? generatedId;
  const setLabelId = React.useContext(SliderLabelContext);

  React.useLayoutEffect(() => {
    if (!setLabelId) {
      return;
    }
    setLabelId(labelId);
    return () =>
      setLabelId((current) => (current === labelId ? undefined : current));
  }, [labelId, setLabelId]);

  return (
    <FieldLabel data-slot="slider-label" id={labelId} {...rest}>
      {children}
    </FieldLabel>
  );
};

export const SliderValue = (props: React.ComponentProps<"output">) => {
  const { className, ...rest } = props;

  return (
    <output
      className={cn("ms-auto tabular-nums", className)}
      data-slot="progress-value"
      {...rest}
    />
  );
};
