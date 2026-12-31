import { cleanup, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { WhatsappButton } from "@/features/contact/WhatsappButton.tsx";
import { ElevatorPanel } from "@/features/tour/ElevatorPanel.tsx";
import { FloorCard } from "@/features/tour/FloorCard.tsx";
import { chapters, stops } from "@/features/tour/itinerary.ts";
import { useTour } from "@/features/tour/tour-store.ts";
import { supportDialogs } from "./dialogs.ts";

const studios = chapters.find(({ id }) => id === "pisos-6-y-7")!;
const firstStudioStop = stops.findIndex(({ unit }) => unit === "estudio-1");

beforeAll(() => {
  configure({ reactStrictMode: true });
  supportDialogs();
});
beforeEach(() => useTour.setState({ stop: firstStudioStop, chosen: null, direction: 1, active: true }));
afterEach(cleanup);

const selectedTab = (): string | null => screen.getByRole("tab", { selected: true }).textContent;
const visiblePanel = (): string | null => screen.getByRole("tabpanel").textContent;

describe("ficha de piso", () => {
  it("muestra la unidad que propone el recorrido", () => {
    render(<FloorCard chapter={studios} />);
    expect(selectedTab()).toBe("Tipo 1");
    expect(visiblePanel()).toContain("28,86");
  });

  it("cambia de unidad con un clic y con las flechas", () => {
    render(<FloorCard chapter={studios} />);
    fireEvent.click(screen.getByRole("tab", { name: "Tipo 3" }));
    expect(visiblePanel()).toContain("39,33");
    fireEvent.keyDown(screen.getByRole("tab", { name: "Tipo 3" }), { key: "ArrowLeft" });
    expect(selectedTab()).toBe("Tipo 2");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Tipo 2" }));
  });

  it("olvida la elección al pasar a otra parada", () => {
    useTour.getState().choose("estudio-3");
    useTour.getState().setStop(firstStudioStop + 1);
    render(<FloorCard chapter={studios} />);
    expect(selectedTab()).toBe("Tipo 2");
  });

  it("abre y cierra el plano de la unidad", async () => {
    render(<FloorCard chapter={studios} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver plano" }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByRole("dialog", { name: "Plano: Apartaestudio Tipo 1, 28,86 m²" }).textContent).toContain(
      "No incluye parqueadero",
    );
    fireEvent.click(screen.getByRole("button", { name: "Cerrar plano" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("botonera del ascensor", () => {
  it("marca el piso actual y lleva a la primera parada del que se elija", () => {
    const go = vi.fn<(stop: number) => void>();
    render(<ElevatorPanel onSelect={go} />);
    expect(screen.getByRole("button", { name: "Piso 6" }).getAttribute("aria-current")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Piso 8" }));
    expect(stops[go.mock.calls[0]![0]]?.level).toBe(8);
  });

  it("se retira en la portada y en el cierre", () => {
    useTour.setState({ stop: 0 });
    const { container, rerender } = render(<ElevatorPanel onSelect={() => {}} />);
    expect(container.querySelector("nav")?.hasAttribute("inert")).toBe(true);
    useTour.setState({ stop: stops.length - 1 });
    rerender(<ElevatorPanel onSelect={() => {}} />);
    expect(container.querySelector("nav")?.hasAttribute("inert")).toBe(true);
  });
});

describe("botón de WhatsApp", () => {
  const message = (): string | null =>
    new URL(screen.getByRole<HTMLAnchorElement>("link", { name: "Escríbenos por WhatsApp" }).href).searchParams.get(
      "text",
    );

  it("menciona la unidad que se está viendo", () => {
    render(<WhatsappButton />);
    expect(message()).toBe("Hola, quiero información del apartaestudio Tipo 1 (28,86 m²) en Toscana Imperial.");
  });

  it("vuelve al saludo general fuera del recorrido", () => {
    useTour.setState({ active: false });
    render(<WhatsappButton />);
    expect(message()).toBe("Hola, vi la página de Toscana Imperial y quiero más información.");
  });
});
