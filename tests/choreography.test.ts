import { describe, expect, it } from "vitest";
import { units } from "@/content/project.ts";
import { cameraPose, CUT_HEIGHT, floorPose, openLevel, travel } from "@/features/building/lib/choreography.ts";
import { ROOF_LEVEL, ZONE } from "@/features/building/lib/floors.ts";
import { insideOutline, zoneAt, zoneCenter, zonesOf } from "@/features/building/lib/zones.ts";
import { elevatorButtons, stops } from "@/features/tour/itinerary.ts";
import { frameAt, freeArea, progressAt } from "@/features/tour/scroll-map.ts";

describe("avance del recorrido", () => {
  const offsets = [0, 900, 2000, 2400];

  it("convierte el desplazamiento en paradas", () => {
    expect(progressAt(offsets, -50)).toBe(0);
    expect(progressAt(offsets, 450)).toBe(0.5);
    expect(progressAt(offsets, 2000)).toBe(2);
    expect(progressAt(offsets, 9999)).toBe(3);
    expect(progressAt([], 100)).toBe(0);
  });

  it("se detiene un momento en cada parada", () => {
    expect(travel(0.1)).toBe(0);
    expect(travel(0.5)).toBeCloseTo(0.5);
    expect(travel(0.9)).toBe(1);
  });

  it("empieza y termina con el edificio completo", () => {
    expect(openLevel(stops, 0)).toBe(ROOF_LEVEL);
    expect(openLevel(stops, stops.length - 1)).toBe(ROOF_LEVEL);
  });

  it("pasa por todos los pisos, y cada botón lleva al suyo", () => {
    expect(elevatorButtons.map(({ stop }) => stops[stop]?.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe("posición de los pisos", () => {
  it("abre el piso actual, oculta los de arriba y deja cerrados los de abajo", () => {
    expect(floorPose(3, 3)).toMatchObject({ lift: 0, fade: 1, cut: CUT_HEIGHT });
    expect(floorPose(4, 3).fade).toBe(0);
    expect(floorPose(2, 3)).toMatchObject({ lift: 0, fade: 1, cut: 99 });
  });

  it("no da saltos entre un piso y el siguiente", () => {
    for (let level = 1; level <= ROOF_LEVEL; level++) {
      for (let open = 1; open < ROOF_LEVEL; open += 0.01) {
        const a = floorPose(level, open);
        const b = floorPose(level, open + 0.01);
        expect(Math.abs(a.lift - b.lift)).toBeLessThan(0.2);
        expect(Math.abs(a.fade - b.fade)).toBeLessThan(0.04);
      }
    }
  });

  it("deja la cámara y el encuadre exactos al llegar a una parada", () => {
    const shots = stops.map(({ shot }) => shot);
    expect(cameraPose(shots, 2)).toMatchObject({
      azimuth: shots[2]!.azimuth,
      pitch: shots[2]!.pitch,
      width: shots[2]!.fit[0],
    });
    const frames = stops.map(({ layout }) => freeArea(layout, false));
    expect(frameAt(frames, 2)).toEqual(frames[2]);
    expect(frameAt(frames, stops.length - 1)).toEqual(frames.at(-1));
  });
});

describe("espacio libre para el edificio", () => {
  const obstacles = { copy: { top: 0.6, right: 0.45 }, panel: { left: 0.92, bottom: 0.8, row: false } };
  const onPhone = { ...obstacles, panel: { left: 0.05, bottom: 0.17, row: true } };

  it("queda entre la ficha y la botonera en pantallas anchas", () => {
    const [left, , right] = freeArea("card", false, obstacles);
    expect(left).toBeGreaterThan(obstacles.copy.right);
    expect(right).toBeLessThan(obstacles.panel.left);
  });

  it("queda debajo de la botonera y encima del texto en el celular", () => {
    const [, top, , bottom] = freeArea("card", true, onPhone);
    expect(top).toBeGreaterThan(onPhone.panel.bottom);
    expect(bottom).toBeCloseTo(obstacles.copy.top, 1);
    expect(freeArea("hero", true, onPhone)[3]).toBeLessThan(obstacles.copy.top);
  });

  it("no encoge el piso hasta perderlo cuando la ficha es muy alta", () => {
    const [, top, , bottom] = freeArea("card", true, { ...onPhone, copy: { top: 0.3, right: 1 } });
    expect(bottom - top).toBeGreaterThan(0.3);
  });
});

describe("unidades sobre el plano", () => {
  const areaOf = (outline: readonly (readonly [number, number])[]): number =>
    Math.abs(
      outline.reduce(
        (sum, [x, z], i) => sum + x * outline[(i + 1) % outline.length]![1] - outline[(i + 1) % outline.length]![0] * z,
        0,
      ),
    ) / 2;
  const drawn = (level: number, zone: number): number =>
    areaOf(zonesOf(level).find((area) => area.zone === zone)!.outline);

  it("respeta los tipos de la página 9: el Tipo 1 es el más pequeño", () => {
    expect(drawn(6, ZONE.studio1)).toBeLessThan(drawn(6, ZONE.studio3));
    expect(drawn(6, ZONE.studio1)).toBeLessThan(drawn(6, ZONE.studio2));
    expect(drawn(2, ZONE.family99)).toBeLessThan(drawn(2, ZONE.family115));
  });

  it("reconoce la unidad que hay en cada punto", () => {
    const inside = [2, 6, 8]
      .flatMap((level) => zonesOf(level).map((area) => ({ level, area, center: zoneCenter(area) })))
      .filter(({ area, center: [x, z] }) => insideOutline(area.outline, x, z));
    expect(inside.length).toBeGreaterThan(4);
    for (const { level, area, center } of inside) expect(zoneAt(level, center[0], center[1])).toBe(area.zone);
    expect(zoneAt(2, 500, 500)).toBeNull();
    expect(zoneAt(1, 0, 0)).toBeNull();
  });

  it("todas las unidades del recorrido existen en el piso donde se muestran", () => {
    const shown = stops.flatMap(({ level, unit }) => (unit ? [{ level, zone: units[unit].zone }] : []));
    expect(shown).toHaveLength(8);
    for (const { level, zone } of shown) expect(zonesOf(level).map((area) => area.zone)).toContain(zone);
  });
});
