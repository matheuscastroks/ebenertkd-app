// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { normalizeLogo, InvalidLogo } from "./logo-service";
import { GET } from "@/app/api/academia/logo/route";

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  identity: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("./config-service", () => ({ getAcademyIdentity: mocks.identity }));
vi.mock("@/lib/appwrite/server", () => ({
  createAppwriteAdminClient: () => ({ storage: { getFileDownload: mocks.download } })
}));

describe("logo pública da academia", () => {
  it("valida o conteúdo e limita as dimensões sem distorcer a marca", async () => {
    const png = await sharp({ create: { width: 1024, height: 512, channels: 4, background: "navy" } }).png().toBuffer();
    const logo = await normalizeLogo(new File([new Uint8Array(png)], "marca.png"));
    expect(await sharp(logo).metadata()).toMatchObject({ format: "webp", width: 512, height: 256 });
    await expect(normalizeLogo(new File(["<svg/>"], "falsa.png", { type: "image/png" }))).rejects.toThrow(InvalidLogo);
  });

  it("não aceita identificadores de arquivos particulares na URL ou na configuração", async () => {
    mocks.identity.mockResolvedValue({ logo_file_id: "contrato-privado" });
    const result = await GET(new Request("https://localhost/api/academia/logo?v=outro"));
    expect(result.headers.get("Location")).toBe("/api/academia/icone?size=96&dobok=1");
    expect(mocks.download).not.toHaveBeenCalled();
  });

  it("serve apenas a logo ativa e revalida o cache pelo conteúdo", async () => {
    const fileId = "logo-" + "a".repeat(30);
    mocks.identity.mockResolvedValue({ logo_file_id: fileId });
    mocks.download.mockResolvedValue(new ArrayBuffer(1));
    const url = "https://localhost/api/academia/logo?v=outro";
    const response = await GET(new Request(url));
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(mocks.download).toHaveBeenCalledWith(expect.objectContaining({ fileId }));
    const cached = await GET(new Request(url, { headers: { "if-none-match": response.headers.get("ETag")! } }));
    expect(cached.status).toBe(304);
    expect(mocks.download).toHaveBeenCalledTimes(1);
  });
});
