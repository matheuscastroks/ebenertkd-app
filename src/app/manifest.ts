import type { MetadataRoute } from "next";
import { getAcademyIdentity } from "@/features/academy/config-service";

import { appIconUrl } from "@/features/academy/app-icon";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const identity = await getAcademyIdentity();
  return {
    id: "/",
    name: identity.short_name,
    short_name: identity.short_name,
    description: "PWA de gestão para academia de taekwondo com área do aluno e painel admin.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f2f2f7",
    theme_color: identity.theme_color,
    lang: "pt-BR",
    icons: [
      ...([96, 192, 512] as const).map((size) => ({
        src: appIconUrl(identity, size), sizes: `${size}x${size}`, type: "image/png", purpose: "any" as const
      })),
      ...([192, 512] as const).map((size) => ({
        src: appIconUrl(identity, size, true), sizes: `${size}x${size}`, type: "image/png", purpose: "maskable" as const
      }))
    ]
  };
}
