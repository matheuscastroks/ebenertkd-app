import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { AlertCircle, Clock, MapPin } from "./icons";
import * as icons from "./icons";

it("permite ícones dentro de texto sem produzir blocos inválidos e erros de hidratação", () => {
  const { container } = render(<><p><Clock aria-hidden="true" />Horário</p><p><MapPin aria-hidden="true" />Local</p><p><AlertCircle aria-hidden="true" />Confira os dados</p></>);
  expect(container.querySelectorAll("p svg")).toHaveLength(3);
  expect(container.querySelector("p div")).toBeNull();
});

it("mantém todos os ícones exportados seguros para uso em textos e rótulos", () => {
  const components = [...new Set(Object.values(icons))];
  const { container } = render(<>{components.map((Icon, index) => <p key={index}><Icon aria-hidden="true" />Descrição</p>)}</>);
  expect(container.querySelectorAll("p svg")).toHaveLength(components.length);
  expect(container.querySelector("p div")).toBeNull();
});
