import { expect, it } from "vitest";
import { brandPalette, brandStyles } from "./brand-theme";
import { logoColors } from "./logo-colors";
import { contrastRatio } from "./validators";

it.each(["#f59300", "#002663", "#a00828", "#119773", "#ffffff", "#000000", "#888888"])(
  "mantém texto e botões legíveis com %s",
  (hex) => {
    for (const dark of [false, true]) {
      const palette = brandPalette(hex, dark);
      for (const bg of [palette["--primary"], palette["--primary-hover"]]) {
        expect(contrastRatio(bg, palette["--primary-foreground"])).toBeGreaterThanOrEqual(4.5);
      }
      const surface = dark ? "#303036" : "#ecebea";
      expect(contrastRatio(palette["--primary-text"], surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette["--ring"], surface)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(brandPalette(hex, dark, true)["--primary-text"], surface)).toBeGreaterThanOrEqual(7);
    }
  }
);

it("altera a cor da interface sem alterar as cores semânticas", () => {
  expect(brandStyles("#1245af")).toContain("--primary:#1245af");
  expect(brandStyles("#1245af")).not.toContain("--danger");
  expect(() => brandStyles("#ffffff}body{")).toThrow();
});

it("agrupa tons próximos e ignora o fundo branco e a transparência", () => {
  expect(logoColors(new Uint8ClampedArray([
    255, 255, 255, 255, 0, 0, 0, 0, 0, 40, 160, 255, 2, 42, 162, 255, 220, 20, 30, 255
  ]))).toEqual(["#0129a1", "#dc141e"]);
  expect(logoColors(new Uint8ClampedArray([255, 255, 255, 255]))).toEqual([]);
});
