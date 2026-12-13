import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { EnrollmentStepper } from "./enrollment-stepper";
it("informa passo atual e progresso acessível", () => {
  render(<EnrollmentStepper current={2} steps={[
    { id: "identificacao", title: "Identificação", isValid: true },
    { id: "contato", title: "Contato", isValid: true },
    { id: "endereco", title: "Endereço", isValid: false },
    { id: "saude", title: "Saúde", isValid: false },
    { id: "treino", title: "Treino", isValid: false },
    { id: "documentos", title: "Documentos", isValid: false },
  ]} />);
  expect(screen.getByText("Passo 3 de 6 · Endereço")).toBeInTheDocument();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
});
