// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { GET } from "@/app/api/academia/icone/route";
import manifest from "@/app/manifest";
import { appIconSizes, appIconUrl } from "./app-icon";

const mocks = vi.hoisted(() => ({ download: vi.fn(), identity: vi.fn() }));
vi.mock("./config-service", () => ({ getAcademyIdentity: mocks.identity }));
vi.mock("@/lib/appwrite/server", () => ({
  createAppwriteAdminClient: () => ({ storage: { getFileDownload: mocks.download } })
}));

const academy = { theme_color: "#264B82", logo_file_id: null };
const fileId = "logo-" + "a".repeat(30);
const fetchIcon = (url: string) => GET(new Request("https://localhost" + url));

describe("ícone da instalação", () => {
  it("gera o dobok em todos os tamanhos permitidos e usa a cor da academia", async () => {
    mocks.identity.mockResolvedValue(academy);
    for (const size of appIconSizes) {
      const response = await fetchIcon(appIconUrl(academy, size));
      const image = sharp(Buffer.from(await response.arrayBuffer()));
      expect(await image.metadata()).toMatchObject({ width: size, height: size, format: "png" });
      const pixels = await image.removeAlpha().raw().toBuffer();
      expect([...pixels.subarray(0, 3)]).toEqual([38, 75, 130]);
      expect(new Set(pixels).size).toBeGreaterThan(3);
    }
  });

  it("compõe somente a logo ativa, mesmo quando a URL pede outro arquivo", async () => {
    mocks.identity.mockResolvedValue({ ...academy, logo_file_id: fileId });
    const logo = await sharp({ create: { width: 100, height: 50, channels: 4, background: "#ef5951" } }).webp({ lossless: true }).toBuffer();
    mocks.download.mockResolvedValue(logo);
    const response = await fetchIcon("/api/academia/icone?size=192&maskable=1&v=outro");
    expect(mocks.download).toHaveBeenCalledWith(expect.objectContaining({ fileId }));
    const image = sharp(Buffer.from(await response.arrayBuffer()));
    expect(await image.metadata()).toMatchObject({ width: 192, height: 192, format: "png" });
    const pixels = await image.removeAlpha().raw().toBuffer();
    const at = (x: number, y: number) => [...pixels.subarray((192*y+x)*3, (192*y+x)*3+3)];
    expect(at(0, 0)).toEqual([38, 75, 130]);
    expect(at(96, 96)).toEqual([239, 89, 81]);
    expect(at(96, 60)).not.toEqual(at(96, 96));
  });

  it("rejeita tamanhos arbitrários e troca a versão ao mudar cor ou logo", async () => {
    expect((await fetchIcon("/api/academia/icone?size=10000")).status).toBe(400);
    mocks.identity.mockResolvedValue(academy);
    const original = (await manifest()).icons!;
    expect(original.filter((item) => item.purpose === "maskable")).toHaveLength(2);
    mocks.identity.mockResolvedValue({ ...academy, theme_color: "#ff0000" });
    expect((await manifest()).icons![0].src).not.toBe(original[0].src);
    mocks.identity.mockResolvedValue({ ...academy, logo_file_id: fileId });
    expect((await manifest()).icons![0].src).not.toBe(original[0].src);
  });
});
