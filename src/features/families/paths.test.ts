import { expect, it } from "vitest";
import { dependentSegments } from "./paths";

it("oferece certificados no menu do dependente preservando sua identidade", () => {
  expect(dependentSegments("child")).toContainEqual({ label: "Certificados", href: "/responsavel/dependentes/child/certificados" });
});
