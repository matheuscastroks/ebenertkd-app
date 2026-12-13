import { contrastRatio, isHexColor } from "./validators";

const black = "#000000";
const white = "#ffffff";

function mix(hex: string, target: string, fraction: number) {
  return "#" + [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16);
    const end = parseInt(target.slice(i, i + 2), 16);
    return Math.round(channel + (end - channel) * fraction).toString(16).padStart(2, "0");
  }).join("");
}

function legible(hex: string, surface: string, target: string, minimum: number) {
  for (let step = 0; step < 50; step++) {
    const color = mix(hex, target, step / 50);
    if (contrastRatio(color, surface) >= minimum) return color;
  }
  return target;
}

export function brandPalette(hex: string, dark: boolean, highContrast = false) {
  if (!isHexColor(hex)) throw new Error("Cor da academia inválida");
  const surface = dark ? "#303036" : "#ecebea";
  const target = dark ? white : black;
  const primary = legible(hex, surface, target, 1.65);
  const foreground = contrastRatio(primary, black) > contrastRatio(primary, white) ? black : white;
  const hover = mix(primary, foreground === black ? white : black, 0.12);
  const text = legible(hex, surface, target, highContrast ? 7 : 5);
  const ring = legible(hex, surface, target, highContrast ? 5 : 3);
  return {
    "--primary": primary,
    "--primary-foreground": foreground,
    "--primary-hover": hover,
    "--primary-text": text,
    "--primary-border": ring,
    "--ring": ring,
    "--sidebar-primary": primary,
    "--sidebar-primary-foreground": foreground,
    "--sidebar-ring": ring,
  };
}

export function brandStyles(hex: string) {
  const rules = (highContrast: boolean) => [false, true].map((dark) => {
    const selector = dark ? 'html:root[data-theme="dark"]' : 'html:root:not([data-theme="dark"])';
    const declarations = Object.entries(brandPalette(hex, dark, highContrast))
      .map(([name, color]) => name + ":" + color).join(";");
    return selector + "{" + declarations + "}";
  }).join("");
  return rules(false) + "@media (prefers-contrast: more){" + rules(true) + "}";
}
