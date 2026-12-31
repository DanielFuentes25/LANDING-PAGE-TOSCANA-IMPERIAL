import { cleanup, configure, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { CallButton } from "@/features/contact/CallButton.tsx";
import { CallDialog } from "@/features/contact/CallDialog.tsx";
import { supportDialogs } from "./dialogs.ts";

beforeAll(() => {
  configure({ reactStrictMode: true });
  supportDialogs();
});
afterEach(cleanup);

describe("botón de llamada", () => {
  it("abre una ventana para escoger a cuál de los dos números llamar", () => {
    render(
      <>
        <CallButton />
        <CallDialog />
      </>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Llámanos" }));
    const dialog = screen.getByRole("dialog", { name: "¿A qué número quieres llamar?" });
    const numbers = within(dialog).getAllByRole("link");
    expect(numbers.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["302 252 3160", "tel:+573022523160"],
      ["301 648 7564", "tel:+573016487564"],
    ]);
    fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("cierra la ventana al tocar afuera, pero no al tocar dentro", () => {
    render(
      <>
        <CallButton />
        <CallDialog />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Llámanos" }));
    fireEvent.click(screen.getByRole("heading", { name: "¿A qué número quieres llamar?" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
