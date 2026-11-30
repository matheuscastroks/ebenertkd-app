import { describe, expect, it } from "vitest";
import { canAccessEventMedia, validateEventMediaBytes } from "./event-media-rules";

describe("acesso ao álbum", () => {
  it("libera ao professor e aos participantes autorizados", () => {
    expect(canAccessEventMedia("admin", "draft", false)).toBe(true);
    expect(canAccessEventMedia("adult_student", "published", true)).toBe(true);
    expect(canAccessEventMedia("guardian", "completed", true)).toBe(true);
    expect(canAccessEventMedia("guardian", "published", false)).toBe(false);
    expect(canAccessEventMedia("minor_student", "draft", true)).toBe(false);
  });
});

describe("arquivo de mídia", () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const mp4 = Uint8Array.from([0, 0, 0, 16, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0]);
  const webm = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x87, 0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d]);

  it("aceita imagens e vídeos com seus formatos correspondentes e rejeita MIME incompatível", () => {
    expect(validateEventMediaBytes("image/png", png)).toBe(true);
    expect(validateEventMediaBytes("video/mp4", mp4)).toBe(true);
    expect(validateEventMediaBytes("video/webm", webm)).toBe(true);
    expect(validateEventMediaBytes("video/mp4", png)).toBe(false);
    expect(validateEventMediaBytes("image/svg+xml", new TextEncoder().encode("<svg></svg>"))).toBe(false);
    expect(validateEventMediaBytes("video/webm", Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3]))).toBe(false);
  });
});
