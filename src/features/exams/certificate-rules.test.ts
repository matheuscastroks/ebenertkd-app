import { expect, it } from "vitest";
import { certificateTransition } from "./certificate-rules";

it("requires review before issuing and issuance before delivery", () => {
  expect(() => certificateTransition(undefined, "issued")).toThrow();
  expect(() => certificateTransition("verified", "delivered")).toThrow();
  expect(certificateTransition(undefined, "verified")).toBe("verified");
  expect(certificateTransition("verified", "issued")).toBe("issued");
  expect(certificateTransition("issued", "delivered")).toBe("delivered");
});
