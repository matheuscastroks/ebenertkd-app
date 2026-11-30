import { createCipheriv, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  assertEmptyTarget,
  assertSafeRestoreTarget,
  assertStorageCapacity,
  decryptAndVerify,
  rowData,
  sha256,
  assertEventMediaRestoreReferences,
  restoreFileTargets
} from "./restore-rules";

function encrypt(value: string, key: Buffer) {
  const plaintext = Buffer.from(value);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return Buffer.from(JSON.stringify({
    version: 1,
    algorithm: "aes-256-gcm",
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    plaintextSha256: sha256(plaintext),
    data: data.toString("base64")
  }));
}

describe("guardas de restauração", () => {
  it("autentica e valida os hashes do objeto", () => {
    const key = Buffer.alloc(32, 7);
    const envelope = encrypt("conteúdo íntegro", key);
    expect(decryptAndVerify(envelope, {
      name: "objeto.enc",
      plaintextSha256: sha256("conteúdo íntegro"),
      ciphertextSha256: sha256(envelope)
    }, key).toString()).toBe("conteúdo íntegro");
  });

  it("rejeita conteúdo cifrado adulterado", () => {
    const key = Buffer.alloc(32, 7);
    const envelope = encrypt("conteúdo", key);
    expect(() => decryptAndVerify(Buffer.concat([envelope, Buffer.from("x")]), {
      name: "objeto.enc",
      plaintextSha256: sha256("conteúdo"),
      ciphertextSha256: sha256(envelope)
    }, key)).toThrow("Hash cifrado inválido");
  });

  it("bloqueia produção e exige confirmação literal no modo apply", () => {
    expect(() => assertSafeRestoreTarget({ sourceProjectId: "origem", productionProjectId: "producao", targetProjectId: "producao", apply: true, confirmedProjectId: "producao" })).toThrow("produção");
    expect(() => assertSafeRestoreTarget({ sourceProjectId: "origem", targetProjectId: "teste", apply: true, confirmedProjectId: "outro" })).toThrow("--confirm-target");
  });

  it("exige destino vazio e cota suficiente", () => {
    expect(() => assertEmptyTarget({ users: 1, rows: 0, files: 0 })).toThrow("destino precisa estar vazio");
    expect(() => assertStorageCapacity(11, 10)).toThrow("excedem a cota");
  });

  it("remove metadados Appwrite antes de criar uma linha", () => {
    expect(rowData({ $id: "row", $permissions: [], name: "Ana" })).toEqual({ name: "Ana" });
  });
});

describe("arquivos do álbum na restauração", () => {
  const descriptor = (fileId: string, bucketId?: string) => ({
    kind: "file" as const, name: fileId + ".enc", bytes: 10,
    plaintextSha256: "0", ciphertextSha256: "0", metadata: { fileId, bucketId }
  });

  it("mantém o bucket antigo como padrão e direciona mídias ao bucket do álbum", () => {
    const legacy = descriptor("doc");
    const origin = descriptor("doc-configurado", "bucket-origem");
    const album = descriptor("foto", "event-media");
    const files = restoreFileTargets([legacy, origin, album], "bucket-origem", "bucket-destino");
    expect(files.map(({ bucketId }) => bucketId)).toEqual(["bucket-destino", "bucket-destino", "event-media"]);
    expect(() => assertEventMediaRestoreReferences([{ file_id: "foto" }], files)).not.toThrow();
    expect(() => assertEventMediaRestoreReferences([{ file_id: "doc" }], files)).toThrow("arquivo do álbum ausente");
  });

  it("recusa bucket fora do esquema e dois arquivos para o mesmo destino", () => {
    expect(() => restoreFileTargets([descriptor("arquivo", "inesperado")], "origem", "destino")).toThrow("Bucket de origem inesperado");
    expect(() => restoreFileTargets([descriptor("doc"), descriptor("doc", "origem")], "origem", "destino")).toThrow("Arquivo duplicado");
  });
});
