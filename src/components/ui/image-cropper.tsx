"use client";

import type { ComponentProps } from "react";
import { ImageCropper as Primitive, useImageCropper, useImageCropperContext } from "@ark-ui/react/image-cropper";
import { cn } from "@/lib/utils";

export { useImageCropper, useImageCropperContext };
export const ImageCropperRootProvider = Primitive.RootProvider;
export function ImageCropperViewport(props: ComponentProps<typeof Primitive.Viewport>) {
  return <Primitive.Viewport {...props} className={cn("relative isolate overflow-hidden rounded-lg", props.className)} />;
}
export function ImageCropper(props: ComponentProps<typeof Primitive.Root>) {
  return <Primitive.Root {...props} className={cn("relative w-full", props.className)} />;
}
export function ImageCropperImage(props: ComponentProps<typeof Primitive.Image>) {
  return <Primitive.Image {...props} className={cn("block w-full select-none", props.className)} />;
}
export function ImageCropperSelection(props: ComponentProps<typeof Primitive.Selection>) {
  return <Primitive.Selection {...props} className={cn("border-2 border-white shadow-[0_0_0_9999px_rgb(0_0_0/55%)] outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary", props.className)}>
    <Primitive.Grid className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
      {Array.from({ length: 9 }, (_, index) => <span key={index} className="border border-white/30" />)}
    </Primitive.Grid>
    {Primitive.handles.map((position) => <Primitive.Handle key={position} position={position} className="size-3 rounded-sm border border-black/40 bg-white" />)}
    {props.children}
  </Primitive.Selection>;
}
