import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Calendar } from "./calendar";

it("navega por mês e ano com os selects do calendário sem enviar o formulário", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  const onMonthChange = vi.fn();
  render(
    <form onSubmit={onSubmit}>
      <Calendar
        captionLayout="dropdown"
        defaultMonth={new Date(2026, 0, 1)}
        startMonth={new Date(2026, 0, 1)}
        endMonth={new Date(2027, 5, 1)}
        onMonthChange={onMonthChange}
      />
    </form>
  );

  const [month, year] = screen.getAllByRole("combobox");
  expect(month).toHaveAttribute("data-slot", "select-trigger");
  await user.click(year);
  await user.click(await screen.findByRole("option", { name: "2027" }));
  expect(onMonthChange).toHaveBeenLastCalledWith(new Date(2027, 0, 1));
  await user.click(screen.getAllByRole("combobox")[0]);
  expect(screen.getAllByRole("option")[6]).toHaveAttribute("aria-disabled", "true");
  await user.keyboard("{ArrowDown}{Enter}");
  expect(onMonthChange).toHaveBeenLastCalledWith(new Date(2027, 1, 1));
  expect(onSubmit).not.toHaveBeenCalled();
});
