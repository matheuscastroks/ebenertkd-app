import type { AcademyIdentity } from "./defaults";

export const appIconSizes = [32, 96, 180, 192, 512] as const;
export type IconSize = (typeof appIconSizes)[number];
export type IconIdentity = Pick<AcademyIdentity, "logo_file_id" | "theme_color">;

export function appIconUrl(identity: IconIdentity, size: IconSize, maskable = false) {
  const version = `${identity.theme_color.slice(1)}-${identity.logo_file_id ?? "dobok"}`;
  return `/api/academia/icone?size=${size}${maskable ? "&maskable=1" : ""}&v=${encodeURIComponent(version)}`;
}
