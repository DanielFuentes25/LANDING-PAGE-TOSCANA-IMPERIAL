import { CLEAR, LOBBY, SLAB, mx, mz, streetY } from "./scale.ts";
import { type LayerId, type Rgb, type SurfaceStyle, type Vec2, type Vec3, Layer, ModuleMesh, hex } from "./mesh.ts";
import { type FloorPlan, type Rect, addCap, addRailing, buildWalls } from "./floor-grid.ts";
import { Furnisher } from "./furniture.ts";
import {
  CORE_OUTLINE,
  FAMILY_FLOOR,
  OUTLINE_115,
  OUTLINE_99,
  OUTLINE_SOCIAL,
  OUTLINE_STUDIO_1,
  OUTLINE_STUDIO_2,
  OUTLINE_STUDIO_3,
  OUTLINE_TERRACE,
  PLATE_OUTLINE,
  STUDIO_FLOOR,
  STUDIO_HALL_OUTLINE,
  TERRACE_FLOOR,
  TERRACE_HALL_OUTLINE,
  Unit,
  bx,
  by,
  cx,
  cy,
} from "./plans.ts";

const T = {
  plaster: hex("#efe8dc"),
  cream: hex("#eee3c6"),
  olive: hex("#b9ad74"),
  white: hex("#f4f0e8"),
  floor: hex("#dfd9cf"),
  tile: hex("#7d8b98"),
  balcony: hex("#d3c6b2"),
  deck: hex("#9a6b48"),
  ledge: hex("#dcd8d0"),
  dark: hex("#1b1e23"),
  void: hex("#12304f"),
  hall: hex("#d9d2c6"),
  stone: [1, 1, 1] as Rgb,
  paving: hex("#b9b3a8"),
  asphalt: hex("#5b5f66"),
  grass: hex("#5d7a49"),
  hedge: hex("#466b3d"),
  steel: hex("#aab0b6"),
  water: hex("#4fc3d4"),
};

const m = (outline: readonly Vec2[]): Vec2[] => outline.map(([x, y]) => [mx(x), mz(y)]);

function floorFinish(
  mesh: ModuleMesh,
  outline: readonly Vec2[],
  unit: number,
  tint: Rgb,
  layer: LayerId,
  y = 0,
  density = 13,
): void {
  mesh.polygon(
    m(outline).map(([x, z]): Vec3 => [x, y, z]),
    [0, 1, 0],
    { tint, layer, unit, density },
  );
}
const rectOutline = ([x0, y0, x1, y1]: Rect): Vec2[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

function overlay(mesh: ModuleMesh, rects: readonly Rect[], unit: number, tint: Rgb, layer: LayerId): void {
  for (const r of rects) floorFinish(mesh, rectOutline(r), unit, tint, layer, 0.004);
}

function slab(
  mesh: ModuleMesh,
  outline: readonly Vec2[],
  undersides: readonly { unit: number; outline: readonly Vec2[] }[],
  thickness = SLAB,
): void {
  mesh.prism(m(outline), -thickness, 0, { tint: T.plaster, density: 7, unit: 0 }, "tb");
  for (const u of undersides) {
    mesh.polygon(
      m(u.outline).map(([x, z]): Vec3 => [x, -thickness, z]),
      [0, -1, 0],
      { tint: T.white, density: 8, unit: u.unit, below: true },
    );
  }
}

function downlight(mesh: ModuleMesh, px: number, py: number, unit: number, y = -SLAB): void {
  const r = 0.075;
  const ring = Array.from({ length: 10 }, (_, i): Vec3 => {
    const a = (i / 10) * Math.PI * 2;
    return [mx(px) + Math.cos(a) * r, y - 0.008, mz(py) + Math.sin(a) * r];
  });
  mesh.polygon(ring, [0, -1, 0], { tint: hex("#ffe2b0"), unit, below: true, emissive: true, density: 1 });
}

function panelWithWindow(
  mesh: ModuleMesh,
  [x0, x1]: Vec2,
  [y0, y1]: Vec2,
  [z0, z1]: Vec2,
  hole: { x0: number; x1: number; y0: number; y1: number },
  style: SurfaceStyle,
): void {
  const b = (a: number, c: number, p: number, q: number, skip: string): void =>
    mesh.box(mx(a), mx(c), p, q, mz(z0), mz(z1), style, skip);
  b(x0, hole.x0, y0, y1, "tbk");
  b(hole.x1, x1, y0, y1, "tbk");
  b(hole.x0, hole.x1, y0, hole.y0, "blrk");
  b(hole.x0, hole.x1, hole.y1, y1, "tlrk");
}

const Y0 = -SLAB;
const Y1 = CLEAR;

function leftFacade(mesh: ModuleMesh): void {
  const u = Unit.family99;
  const light: SurfaceStyle = { tint: T.stone, layer: Layer.lightStone, unit: u, density: 8 };
  const dark: SurfaceStyle = { tint: T.stone, layer: Layer.darkStone, unit: u, density: 9 };
  const olive: SurfaceStyle = { tint: T.olive, unit: u, density: 9 };
  mesh.box(mx(79), mx(238), Y0, Y1, mz(491), mz(494.5), light, "tbk");
  mesh.box(mx(75.5), mx(79), Y0, Y1, mz(404), mz(494.5), light, "tbr");
  mesh.box(mx(238), mx(248), Y0, Y1, mz(484), mz(500), olive, "tb");
  mesh.box(mx(469), mx(481), Y0, Y1, mz(447), mz(518), olive, "tb");
  mesh.box(mx(303), mx(341), Y0, Y1, mz(447), mz(449.5), dark, "tbk");
  mesh.box(mx(413), mx(469), Y0, Y1, mz(447), mz(449.5), dark, "tbk");
  const cream = { tint: T.white, y0: -0.36, y1: 0.09 };
  addRailing(
    mesh,
    [
      [338, 449],
      [338, 512],
      [469, 512],
    ],
    { unit: u, y: 0.09, height: 0.95, fascia: cream },
  );
  addRailing(
    mesh,
    [
      [248, 487],
      [301, 487],
      [301, 449],
    ],
    { unit: u, y: 0.09, height: 0.95, fascia: cream },
  );
  downlight(mesh, 403, 482, u);
  downlight(mesh, 272, 462, u);
}

function stairStrip(mesh: ModuleMesh, unit: number): void {
  const light: SurfaceStyle = { tint: T.stone, layer: Layer.lightStone, unit, density: 8 };
  mesh.box(mx(481), mx(533), Y0, Y1, mz(447), mz(460.5), light, "tbkr");
  panelWithWindow(mesh, [533, 577], [Y0, Y1], [457, 460.5], { x0: 545, x1: 567, y0: 1.35, y1: 1.85 }, light);
}

function rightFacade(mesh: ModuleMesh, unitFront: number, unitCorner: number, unitSide: number): void {
  const olive: SurfaceStyle = { tint: T.olive, unit: unitFront, density: 9 };
  const dark: SurfaceStyle = { tint: T.stone, layer: Layer.darkStone, unit: unitFront, density: 9 };
  const beam: SurfaceStyle = { tint: T.cream, unit: unitCorner, density: 8 };
  mesh.box(mx(680), mx(693), Y0, Y1, mz(490), mz(532), olive, "tbk");
  panelWithWindow(mesh, [693, 844], [Y0, Y1], [525, 529], { x0: 764, x1: 832, y0: 0.5, y1: 2.3 }, dark);
  mesh.box(mx(844), mx(850), Y0, Y1, mz(476), mz(529), dark, "tbl");
  mesh.box(mx(848), mx(963), -0.36, 0.03, mz(519), mz(529), beam, "l");
  mesh.box(mx(954), mx(963), -0.36, 0.03, mz(494), mz(519), beam, "f");
  mesh.box(mx(957), mx(967), Y0, Y1, mz(279), mz(329), { ...olive, unit: unitCorner }, "tb");
  mesh.box(mx(912), mx(962), Y0, Y1, mz(104), mz(112), { tint: T.plaster, unit: unitSide, density: 8 }, "tbl");
  const cream = { tint: T.cream, y0: -0.36, y1: 0.09 };
  addRailing(
    mesh,
    [
      [902, 494],
      [963, 494],
      [963, 352],
    ],
    { unit: unitCorner, y: 0.09, height: 0.95, fascia: cream },
  );
  addRailing(
    mesh,
    [
      [960, 278],
      [960, 112],
    ],
    { unit: unitSide, y: 0.09, height: 0.95, fascia: cream },
  );
  downlight(mesh, 932, 415, unitCorner);
  downlight(mesh, 934, 150, unitSide);
  downlight(mesh, 934, 238, unitSide);
}

function slantedWall(mesh: ModuleMesh): void {
  const outline: Vec2[] = m([
    [27, 261],
    [32, 261],
    [20, 403],
    [15, 403],
  ]);
  mesh.prism(outline, 0, CLEAR, { tint: T.plaster, unit: Unit.family99, density: 9 }, "tb");
  addCap(mesh, outline);
}

function elevatorAndStairs(mesh: ModuleMesh): void {
  const steel: SurfaceStyle = { tint: T.steel, unit: 0, density: 9 };
  mesh.box(mx(443), mx(500), 0, 2.15, mz(283), mz(285.5), steel, "b");
  mesh.box(mx(471), mx(472), 0, 2.15, mz(282.4), mz(286), { tint: T.dark, unit: 0, density: 4 }, "b");
  floorFinish(mesh, rectOutline([436, 197, 505, 281]), 0, hex("#c8a565"), Layer.quartz, 0.006);
  mesh.lamp(mx(470), 2.4, mz(240), 0, 2.2, 0.3);
  const step: SurfaceStyle = { tint: T.hall, layer: Layer.porcelain, unit: 0, density: 9 };
  const rise = 0.085;
  for (let i = 0; i < 6; i++) {
    const a = 332 + 11 * i;
    mesh.box(mx(431), mx(470), 0, rise * (i + 1), mz(a), mz(a + 11), step, "bf");
    mesh.box(mx(472), mx(511), 0, rise * (14 - i), mz(a), mz(a + 11), step, "bk");
  }
  mesh.box(mx(431), mx(470), 0, rise * 7, mz(398), mz(442), step, "bf");
  mesh.box(mx(470), mx(511), 0, rise * 8, mz(398), mz(442), step, "bf");
  mesh.box(mx(469.4), mx(472.4), 0, 1.24, mz(332), mz(398), { tint: T.plaster, unit: 0, density: 9 }, "b");
  for (const [px, py] of [
    [470, 304],
    [470, 380],
  ] as const)
    mesh.lamp(mx(px), 2.55, mz(py), 0, 1.7, 0.25);
}

function furnish99(mesh: ModuleMesh): void {
  const u = Unit.family99;
  const f = new Furnisher(mesh, u);
  overlay(
    mesh,
    [
      [58, 176, 111, 261],
      [83, 402, 136, 487],
      [411, 62, 463, 163],
    ],
    u,
    T.tile,
    Layer.bathTile,
  );
  overlay(
    mesh,
    [
      [338, 447, 469, 512],
      [238, 415, 301, 488],
    ],
    u,
    T.balcony,
    Layer.porcelain,
  );
  f.rug([205, 100, 262, 196], hex("#d8ccb8"));
  f.bed([216, 90, 298, 137], "r", { accent: hex("#5e87a3") });
  f.bed([216, 156, 298, 204], "r", { accent: hex("#5e87a3") });
  f.nightstand([287, 138, 298, 155]);
  f.wardrobe([245, 50, 299, 70]);
  f.bed([75, 316, 157, 377], "r", { double: true, accent: hex("#17385a") });
  f.nightstand([146, 299, 158, 314]);
  f.nightstand([146, 379, 158, 394]);
  f.wardrobe([31, 268, 50, 340]);
  f.rug([196, 280, 280, 372], hex("#cfc1aa"));
  f.bed([207, 292, 297, 359], "r", { double: true, accent: hex("#b88d42") });
  f.nightstand([285, 274, 298, 290]);
  f.nightstand([285, 361, 298, 377]);
  f.tv([163, 305, 177, 367], "l");
  f.shelf([142, 462, 230, 484]);
  f.shelf([209, 427, 230, 462]);
  f.plant(284, 470, 0.9);
  f.rug([334, 356, 400, 434], hex("#d5c8b2"));
  f.sofa([305, 358, 335, 440], "l");
  f.armchair([334, 322, 364, 350], "k");
  f.coffeeTable([350, 374, 380, 418]);
  f.tv([412, 346, 426, 408], "r");
  f.plant(322, 296, 1.35);
  f.dining(
    [373, 194, 404, 256],
    [
      [[380, 178, 397, 193], "k"],
      [[380, 257, 397, 272], "f"],
      [[357, 203, 372, 220], "l"],
      [[357, 230, 372, 247], "l"],
      [[405, 203, 420, 220], "r"],
      [[405, 230, 420, 247], "r"],
    ],
  );
  f.counter([303, 50, 378, 70]);
  f.counter([303, 70, 327, 138]);
  f.sink([335, 52, 366, 68]);
  f.stove([305, 101, 326, 126]);
  f.fridge([380, 50, 405, 75]);
  f.bar(
    [303, 139, 355, 151],
    [
      [317, 162],
      [340, 162],
    ],
  );
  f.washer([435, 64, 462, 92]);
  f.laundrySink([434, 165, 463, 186]);
  f.shower([58, 176, 111, 209], [58, 209, 111, 209]);
  f.toilet([60, 214, 90, 232], "l");
  f.vanity([58, 238, 75, 259]);
  f.shower([83, 456, 136, 487], [83, 456, 136, 456]);
  f.toilet([84, 431, 115, 449], "l");
  f.vanity([83, 405, 101, 426]);
  f.roundTable(430, 484, 0.3);
  f.chair([402, 476, 418, 492], "l", hex("#8f8070"));
  f.chair([442, 476, 458, 492], "r", hex("#8f8070"));
  f.plant(352, 498, 0.9);
  f.ceilingLights([172, 50, 299, 208], 2, 2, 1.9);
  f.ceilingLights([34, 265, 159, 398], 2, 2, 1.8);
  f.ceilingLights([163, 257, 299, 400], 2, 2, 1.9);
  f.ceilingLights([143, 405, 230, 462], 1, 1, 1.7);
  f.ceilingLights([303, 74, 404, 250], 2, 2, 1.9);
  f.ceilingLights([303, 262, 413, 443], 2, 2, 2.0);
  f.ceilingLights([172, 212, 299, 253], 2, 1, 1.2);
  f.ceilingLights([58, 176, 111, 261], 1, 1, 2.0);
  f.ceilingLights([83, 402, 136, 487], 1, 1, 2.0);
  f.ceilingLights([411, 62, 463, 163], 1, 1, 1.9);
  f.ceilingLights([338, 450, 469, 512], 1, 1, 2.3);
  f.ceilingLights([240, 420, 301, 488], 1, 1, 1.8);
}

function furnish115(mesh: ModuleMesh): void {
  const u = Unit.family115;
  const f = new Furnisher(mesh, u);
  overlay(
    mesh,
    [
      [578, 50, 674, 113],
      [698, 50, 752, 153],
      [516, 347, 577, 453],
    ],
    u,
    T.tile,
    Layer.bathTile,
  );
  overlay(
    mesh,
    [
      [909, 114, 960, 278],
      [901, 330, 963, 494],
    ],
    u,
    T.balcony,
    Layer.porcelain,
  );
  f.rug([528, 140, 616, 230], hex("#cfc1aa"));
  f.bed([517, 151, 604, 217], "l", { double: true, accent: hex("#b88d42") });
  f.nightstand([517, 133, 529, 149]);
  f.nightstand([517, 219, 529, 235]);
  f.tv([659, 162, 673, 224], "r");
  f.wardrobe([491, 50, 543, 72]);
  f.shelf([471, 50, 490, 111]);
  f.shower([634, 50, 674, 113], [634, 50, 634, 113]);
  f.toilet([606, 50, 626, 82], "k");
  f.vanity([581, 50, 604, 67]);
  f.bed([812, 51, 872, 133], "k", { double: true, accent: hex("#17385a") });
  f.nightstand([796, 51, 811, 63]);
  f.nightstand([874, 51, 889, 63]);
  f.wardrobe([757, 50, 777, 128]);
  f.shower([698, 50, 752, 88], [698, 88, 752, 88]);
  f.toilet([718, 101, 752, 120], "r");
  f.vanity([735, 126, 752, 151]);
  f.rug([776, 236, 892, 292], hex("#d8ccb8"));
  f.bed([777, 246, 822, 328], "f", { accent: hex("#5e87a3") });
  f.bed([844, 246, 889, 328], "f", { accent: hex("#5e87a3") });
  f.nightstand([825, 315, 842, 328]);
  f.wardrobe([735, 253, 755, 329]);
  f.rug([744, 352, 876, 424], hex("#d5c8b2"));
  f.sofa([767, 335, 850, 368], "k");
  f.armchair([737, 379, 771, 418], "l");
  f.armchair([846, 379, 880, 418], "r");
  f.coffeeTable([789, 388, 830, 415]);
  f.dining(
    [733, 471, 795, 502],
    [
      [[744, 455, 761, 470], "k"],
      [[769, 455, 786, 470], "k"],
      [[744, 503, 761, 518], "f"],
      [[769, 503, 786, 518], "f"],
      [[717, 478, 732, 495], "l"],
      [[796, 478, 811, 495], "r"],
    ],
  );
  f.fridge([581, 381, 605, 407]);
  f.counter([581, 412, 601, 464]);
  f.counter([581, 464, 669, 486]);
  f.sink([583, 418, 599, 452]);
  f.stove([642, 465, 668, 485]);
  f.bar(
    [677, 402, 689, 454],
    [
      [699, 416],
      [699, 440],
    ],
  );
  f.washer([546, 381, 573, 408]);
  f.laundrySink([553, 415, 577, 450]);
  f.shelf([595, 334, 647, 343]);
  mesh.lamp(mx(491), 2.5, mz(152), u, 1.5, 0.2);
  mesh.lamp(mx(686), 2.5, mz(104), u, 1.1, 0.12);
  mesh.lamp(mx(621), 2.5, mz(338), u, 0.7, 0.08);
  f.plant(918, 470, 1.1);
  f.roundTable(934, 410, 0.28);
  f.chair([926, 380, 942, 395], "k", hex("#8f8070"));
  f.chair([926, 425, 942, 440], "f", hex("#8f8070"));
  f.plant(934, 196, 1.0);
  f.ceilingLights([526, 117, 674, 276], 2, 2, 1.9);
  f.ceilingLights([471, 50, 574, 112], 2, 1, 1.4);
  f.ceilingLights([578, 50, 674, 113], 1, 1, 2.2);
  f.ceilingLights([698, 50, 752, 153], 1, 1, 2.0);
  f.ceilingLights([757, 50, 905, 194], 2, 2, 1.8);
  f.ceilingLights([735, 198, 905, 329], 2, 2, 1.8);
  f.ceilingLights([678, 157, 731, 340], 1, 2, 1.7);
  f.ceilingLights([735, 335, 900, 455], 2, 2, 2.0);
  f.ceilingLights([584, 347, 690, 482], 2, 2, 1.8);
  f.ceilingLights([516, 347, 577, 453], 1, 1, 1.9);
  f.ceilingLights([909, 114, 960, 278], 1, 2, 2.0);
  f.ceilingLights([901, 350, 963, 494], 1, 1, 2.3);
}

const br = (x0: number, y0: number, x1: number, y1: number): Rect => [bx(x0), by(y0), bx(x1), by(y1)];

function furnishStudios(mesh: ModuleMesh): void {
  const one = new Furnisher(mesh, Unit.studio1);
  overlay(mesh, [[714, 316, 758, 406]], Unit.studio1, T.tile, Layer.bathTile);
  one.fridge(br(501, 278, 524, 300));
  one.counter(br(526, 277, 589, 296));
  one.sink(br(538, 279, 556, 293));
  one.stove(br(561, 278, 584, 294));
  one.laundrySink([530, 428, 552, 452]);
  one.washer([554, 427, 577, 452]);
  one.desk(br(636, 253, 655, 330));
  one.chair(br(622, 270, 635, 286), "l");
  one.chair(br(622, 304, 635, 320), "l");
  one.rug([600, 430, 676, 470], hex("#d5c8b2"));
  one.sofa(br(571, 372, 618, 402), "f");
  one.toilet(br(660, 288, 682, 305), "l");
  one.vanity(br(659, 309, 672, 328));
  one.shower([714, 316, 758, 352], [714, 352, 758, 352]);
  one.bed([758, 432, 839, 486], "r", { accent: hex("#5e87a3") });
  one.nightstand([826, 490, 839, 506]);
  one.wardrobe([694, 448, 726, 519]);
  one.ceilingLights([524, 345, 700, 480], 2, 2, 1.9);
  one.ceilingLights([714, 316, 758, 406], 1, 1, 1.9);
  one.ceilingLights([700, 412, 840, 520], 2, 1, 2.0);

  const two = new Furnisher(mesh, Unit.studio2);
  overlay(mesh, [[850, 386, 900, 472]], Unit.studio2, T.tile, Layer.bathTile);
  overlay(
    mesh,
    [
      [909, 179, 960, 278],
      [902, 330, 963, 494],
    ],
    Unit.studio2,
    T.balcony,
    Layer.porcelain,
  );
  two.laundrySink(br(687, 98, 707, 116));
  two.washer(br(711, 98, 735, 118));
  two.fridge(br(634, 170, 655, 197));
  two.counter([680, 262, 701, 312]);
  two.counter([701, 290, 757, 312]);
  two.sink([682, 266, 699, 290]);
  two.stove(br(669, 227, 691, 246));
  two.bar(br(702, 158, 709, 204), [
    [bx(718), by(172)],
    [bx(718), by(193)],
  ]);
  two.rug([800, 196, 892, 236], hex("#d5c8b2"));
  two.sofa(br(757, 127, 805, 151), "k");
  two.bed([764, 290, 846, 352], "l", { double: true, accent: hex("#b88d42") });
  two.nightstand([764, 273, 777, 288]);
  two.nightstand([764, 354, 777, 369]);
  two.wardrobe([764, 384, 846, 406]);
  two.vanity(br(800, 316, 816, 336));
  two.toilet(br(790, 338, 816, 354), "r");
  two.shower([850, 438, 884, 472], [850, 438, 884, 438]);
  two.plant(935, 226, 0.9);
  two.roundTable(932, 428, 0.3);
  two.chair([900, 420, 916, 436], "l", hex("#8f8070"));
  two.chair([938, 446, 954, 461], "f", hex("#8f8070"));
  two.plant(940, 350, 0.95);
  two.ceilingLights([680, 188, 905, 266], 3, 1, 1.9);
  two.ceilingLights([764, 271, 904, 380], 2, 1, 2.0);
  two.ceilingLights([684, 266, 757, 312], 1, 1, 1.6);
  two.ceilingLights([850, 386, 900, 472], 1, 1, 1.9);
  two.ceilingLights([909, 179, 960, 278], 1, 1, 2.0);
  two.ceilingLights([902, 350, 963, 494], 1, 1, 2.3);

  const three = new Furnisher(mesh, Unit.studio3);
  overlay(mesh, [[549, 50, 677, 95]], Unit.studio3, T.tile, Layer.bathTile);
  overlay(mesh, [[909, 114, 960, 175]], Unit.studio3, T.balcony, Layer.porcelain);
  three.bed([517, 160, 600, 221], "l", { double: true, accent: hex("#17385a") });
  three.nightstand([517, 142, 530, 158]);
  three.nightstand([517, 223, 530, 239]);
  three.wardrobe([530, 254, 612, 275]);
  three.vanity([584, 50, 611, 68]);
  three.toilet([615, 50, 633, 82], "k");
  three.shower([644, 50, 677, 95], [644, 50, 644, 95]);
  three.fridge([706, 66, 734, 94]);
  three.counter([736, 50, 800, 72]);
  three.sink([740, 52, 764, 70]);
  three.stove([771, 52, 797, 70]);
  three.bar(
    [802, 50, 811, 98],
    [
      [822, 62],
      [822, 84],
    ],
  );
  three.laundrySink([683, 150, 706, 178]);
  three.washer([710, 149, 738, 178]);
  three.rug([826, 98, 896, 148], hex("#d5c8b2"));
  three.sofa(br(757, 86, 805, 114), "f");
  three.plant(934, 144, 0.95);
  three.ceilingLights([518, 110, 636, 262], 2, 2, 1.7);
  three.ceilingLights([549, 50, 677, 95], 2, 1, 1.5);
  three.ceilingLights([684, 100, 905, 140], 3, 1, 2.0);
  three.ceilingLights([706, 50, 905, 98], 2, 1, 1.4);
  three.ceilingLights([909, 114, 960, 175], 1, 1, 2.0);
}

function finishWalls(mesh: ModuleMesh, plan: FloorPlan): void {
  buildWalls(mesh, plan);
  slantedWall(mesh);
  elevatorAndStairs(mesh);
}

export function familyFloor(): ModuleMesh {
  const mesh = new ModuleMesh("familiar");
  finishWalls(mesh, FAMILY_FLOOR);
  const units = [
    { unit: Unit.family99, outline: OUTLINE_99 },
    { unit: Unit.family115, outline: OUTLINE_115 },
    { unit: 0, outline: CORE_OUTLINE },
  ];
  for (const u of units) floorFinish(mesh, u.outline, u.unit, u.unit ? T.floor : T.hall, Layer.porcelain);
  slab(mesh, PLATE_OUTLINE, units);
  leftFacade(mesh);
  stairStrip(mesh, Unit.family115);
  rightFacade(mesh, Unit.family115, Unit.family115, Unit.family115);
  furnish99(mesh);
  furnish115(mesh);
  new Furnisher(mesh, 0).ceilingLights([530, 284, 648, 340], 2, 1, 1.4);
  return mesh;
}

export function studioFloor(): ModuleMesh {
  const mesh = new ModuleMesh("estudios");
  finishWalls(mesh, STUDIO_FLOOR);
  const units = [
    { unit: Unit.family99, outline: OUTLINE_99 },
    { unit: Unit.studio1, outline: OUTLINE_STUDIO_1 },
    { unit: Unit.studio2, outline: OUTLINE_STUDIO_2 },
    { unit: Unit.studio3, outline: OUTLINE_STUDIO_3 },
    { unit: 0, outline: STUDIO_HALL_OUTLINE },
  ];
  for (const u of units) floorFinish(mesh, u.outline, u.unit, u.unit ? T.floor : T.hall, Layer.porcelain);
  for (const r of [
    [471, 50, 543, 112],
    [471, 116, 512, 186],
    [650, 46, 678, 95],
  ] as const)
    coverVoid(mesh, r);
  slab(mesh, PLATE_OUTLINE, units);
  leftFacade(mesh);
  stairStrip(mesh, Unit.studio1);
  rightFacade(mesh, Unit.studio1, Unit.studio2, Unit.studio3);
  furnish99(mesh);
  furnishStudios(mesh);
  const hall = new Furnisher(mesh, 0);
  hall.ceilingLights([530, 284, 674, 312], 2, 1, 1.4);
  hall.ceilingLights([641, 150, 676, 280], 1, 2, 1.1);
  return mesh;
}

export function terraceFloor(): ModuleMesh {
  const mesh = new ModuleMesh("terraza");
  finishWalls(mesh, TERRACE_FLOOR);
  const units = [
    { unit: Unit.family99, outline: OUTLINE_99 },
    { unit: Unit.social, outline: OUTLINE_SOCIAL },
    { unit: Unit.terrace, outline: OUTLINE_TERRACE },
    { unit: 0, outline: TERRACE_HALL_OUTLINE },
  ];
  for (const u of units)
    floorFinish(
      mesh,
      u.outline,
      u.unit,
      u.unit === 0 ? T.hall : u.unit === Unit.terrace ? T.balcony : T.floor,
      Layer.porcelain,
    );
  slab(mesh, PLATE_OUTLINE, [
    { unit: Unit.family99, outline: OUTLINE_99 },
    { unit: Unit.family115, outline: OUTLINE_115 },
    { unit: 0, outline: CORE_OUTLINE },
  ]);
  floorFinish(
    mesh,
    [
      [467, 46],
      [512, 46],
      [512, 116],
      [467, 116],
    ],
    Unit.social,
    T.tile,
    Layer.bathTile,
  );
  coverVoid(mesh, [471, 116, 512, 186]);
  const outside: readonly Vec2[][] = [
    [
      [902, 46],
      [914, 46],
      [914, 112],
      [963, 112],
      [963, 494],
      [902, 494],
    ],
    [
      [533, 475],
      [902, 475],
      [902, 494],
      [844, 494],
      [844, 525],
      [691, 525],
      [691, 490],
      [577, 490],
      [577, 475],
    ],
  ];
  for (const o of outside) floorFinish(mesh, o, Unit.terrace, T.ledge, Layer.flat, 0, 8);
  leftFacade(mesh);
  const light: SurfaceStyle = { tint: T.stone, layer: Layer.lightStone, unit: Unit.terrace, density: 8 };
  mesh.box(mx(481), mx(533), Y0, Y1, mz(447), mz(460.5), light, "tbk");
  mesh.box(mx(533), mx(577), Y0, 0.35, mz(457), mz(460.5), light, "b");
  const olive: SurfaceStyle = { tint: T.olive, unit: Unit.terrace, density: 9 };
  mesh.box(mx(680), mx(967), Y0, 0.62, mz(519), mz(532), olive, "");
  mesh.box(mx(954), mx(967), Y0, 0.62, mz(279), mz(519), olive, "f");
  mesh.box(mx(680), mx(693), Y0, 0.62, mz(490), mz(519), olive, "f");
  mesh.box(mx(912), mx(962), Y0, 0.62, mz(104), mz(112), { tint: T.plaster, unit: Unit.terrace, density: 8 }, "");
  addRailing(
    mesh,
    [
      [902, 50],
      [902, 475],
      [536, 475],
    ],
    { unit: Unit.terrace, height: 1.05, fascia: { tint: T.white, y0: 0, y1: 0.12 } },
  );
  downlight(mesh, 932, 415, Unit.family115);
  downlight(mesh, 934, 150, Unit.family115);
  downlight(mesh, 934, 238, Unit.family115);
  furnish99(mesh);

  const t = new Furnisher(mesh, Unit.terrace);
  const wood: SurfaceStyle = { tint: T.deck, layer: Layer.wood, unit: Unit.terrace, density: 13 };
  mesh.box(mx(cx(708)), mx(cx(819)), 0, 0.42, mz(50), mz(cy(170)), wood, "bl");
  mesh.box(mx(cx(708)), mx(cx(787)), 0, 0.21, mz(cy(170)), mz(cy(188)), wood, "bk");
  jacuzzi(mesh, cx(761), cy(101), 1.12);
  t.palm(cx(893), cy(140), 2.5, 1.45);
  t.palm(cx(893), cy(400), 2.4, 1.45);
  t.palm(cx(646), cy(430), 2.3, 1.35);
  for (const [px, py] of [
    [860, 222],
    [864, 312],
    [745, 408],
    [823, 408],
  ] as const)
    t.lounger(cx(px), cy(py), -0.62);
  t.rug([528, 352, 604, 452], hex("#b9ab94"));
  t.armchair([566, 350, 597, 381], "k", hex("#8f8070"));
  t.armchair([536, 386, 566, 415], "l", hex("#8f8070"));
  t.armchair([566, 421, 597, 452], "f", hex("#8f8070"));
  t.coffeeTable([574, 390, 594, 412]);
  mesh.box(
    mx(702),
    mx(728),
    0,
    0.9,
    mz(204),
    mz(262),
    { tint: T.stone, layer: Layer.darkStone, unit: Unit.terrace, density: 11 },
    "bt",
  );
  mesh.box(
    mx(701),
    mx(730),
    0.9,
    0.96,
    mz(202),
    mz(264),
    { tint: T.white, layer: Layer.quartz, unit: Unit.terrace, density: 13 },
    "",
  );
  mesh.box(mx(706), mx(724), 0.96, 1.16, mz(210), mz(238), { tint: T.dark, unit: Unit.terrace, density: 9 }, "b");
  mesh.box(mx(706), mx(710), 1.16, 1.42, mz(210), mz(238), { tint: T.steel, unit: Unit.terrace, density: 7 }, "b");
  for (const [px, py] of [
    [884, 60],
    [884, 232],
    [884, 330],
    [884, 455],
    [780, 455],
    [690, 455],
    [612, 455],
    [716, 192],
    [812, 182],
  ] as const) {
    bollard(mesh, px, py, Unit.terrace);
  }
  for (const [px, py, power] of [
    [566, 398, 5],
    [716, 226, 4],
    [716, 110, 3],
    [872, 128, 3.4],
    [872, 392, 3.4],
    [644, 408, 3.4],
    [800, 300, 5],
    [760, 420, 3],
  ] as const) {
    mesh.lamp(mx(px), 2.35, mz(py), Unit.terrace, power, 0.6);
  }

  const s = new Furnisher(mesh, Unit.social);
  s.rug([560, 100, 650, 180], hex("#cfc1aa"));
  s.sofa([572, 66, 652, 98], "k");
  s.armchair([540, 118, 570, 150], "l");
  s.coffeeTable([590, 118, 630, 146]);
  s.dining(
    [566, 208, 640, 238],
    [
      [[574, 192, 591, 207], "k"],
      [[614, 192, 631, 207], "k"],
      [[574, 239, 591, 254], "f"],
      [[614, 239, 631, 254], "f"],
    ],
  );
  s.toilet([484, 50, 502, 80], "k");
  s.vanity([470, 84, 487, 106]);
  s.plant(664, 252, 1.2);
  s.ceilingLights([516, 50, 676, 270], 2, 3, 1.9);
  s.ceilingLights([470, 50, 509, 110], 1, 1, 1.6);
  new Furnisher(mesh, 0).ceilingLights([530, 284, 626, 326], 1, 1, 1.5);
  return mesh;
}

function coverVoid(mesh: ModuleMesh, [x0, y0, x1, y1]: Rect): void {
  mesh.polygon(
    [
      [mx(x0), 1.27, mz(y0)],
      [mx(x1), 1.27, mz(y0)],
      [mx(x1), 1.27, mz(y1)],
      [mx(x0), 1.27, mz(y1)],
    ],
    [0, 1, 0],
    { tint: T.void, unit: 0, density: 1, emissive: true },
  );
}

function bollard(mesh: ModuleMesh, px: number, py: number, unit: number): void {
  mesh.cylinder(mx(px), mz(py), 0.045, 0, 0.42, 6, { tint: T.dark, unit, density: 5 }, "tb");
  mesh.cylinder(mx(px), mz(py), 0.05, 0.42, 0.5, 8, { tint: hex("#ffe0ab"), unit, emissive: true, density: 1 }, "");
  mesh.lamp(mx(px), 0.6, mz(py), unit, 0.42, 0.1);
}

function jacuzzi(mesh: ModuleMesh, px: number, py: number, half: number): void {
  const x = mx(px);
  const z = mz(py);
  const shape = (a: number, r: number): Vec2 => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const k = Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, -1 / 5);
    return [x + c * k * r, z + s * k * r];
  };
  const shell: SurfaceStyle = { tint: hex("#f7f7f4"), unit: Unit.terrace, density: 13 };
  const profile: Vec2[] = [
    [half, 0.4],
    [half, 0.74],
    [half - 0.07, 0.8],
    [half - 0.2, 0.8],
    [half - 0.27, 0.74],
    [half - 0.32, 0.5],
  ];
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i]!;
    const [r1, y1] = profile[i + 1]!;
    mesh.patch(
      (s, t) => {
        const [xx, zz] = shape(-s * Math.PI * 2, r0 + (r1 - r0) * t);
        return [xx, y0 + (y1 - y0) * t, zz];
      },
      40,
      1,
      half * 7,
      Math.max(0.12, Math.hypot(r1 - r0, y1 - y0)),
      shell,
    );
  }
  const water = Array.from({ length: 40 }, (_, i): Vec3 => {
    const [xx, zz] = shape((i / 40) * Math.PI * 2, half - 0.26);
    return [xx, 0.7, zz];
  });
  mesh.polygon(water, [0, 1, 0], { tint: T.water, unit: Unit.terrace, density: 10, emissive: true });
}

export function baseFloor(): ModuleMesh {
  const mesh = new ModuleMesh("base");
  const H1 = LOBBY - SLAB;
  const plaster: SurfaceStyle = { tint: T.plaster, unit: 0, density: 7 };
  const frame: SurfaceStyle = { tint: hex("#23262b"), unit: 0, density: 4 };
  const glass: SurfaceStyle = { tint: [0.6, 0.75, 0.85], unit: 0 };

  floorFinish(
    mesh,
    [
      [83, 50],
      [907, 50],
      [907, 440],
      [700, 440],
      [700, 486],
      [83, 486],
    ],
    0,
    T.floor,
    Layer.porcelain,
    0,
    9,
  );
  const toStreet = (a: Vec2, b: Vec2, yTop: number, normal: Vec3, style = plaster): void =>
    mesh.polygon(
      [
        [a[0], streetY(a[0]) - 0.05, a[1]],
        [b[0], streetY(b[0]) - 0.05, b[1]],
        [b[0], yTop, b[1]],
        [a[0], yTop, a[1]],
      ],
      normal,
      style,
    );
  toStreet([mx(79), mz(486)], [mx(104), mz(486)], 0, [0, 0, 1]);
  toStreet([mx(226), mz(486)], [mx(963), mz(486)], 0, [0, 0, 1]);
  mesh.wallFace([mx(104), mz(486)], [mx(226), mz(486)], -0.45, 0, [0, 0, 1], plaster);
  toStreet([mx(79), mz(46)], [mx(79), mz(486)], H1, [-1, 0, 0]);
  toStreet([mx(79), mz(46)], [mx(911), mz(46)], H1, [0, 0, -1]);
  toStreet([mx(911), mz(46)], [mx(911), mz(440)], H1, [1, 0, 0]);
  toStreet([mx(963), mz(440)], [mx(963), mz(500)], 0, [1, 0, 0]);

  const gx0 = mx(104);
  const gx1 = mx(226);
  const gz0 = mz(330);
  const gz1 = mz(486);
  const garage: SurfaceStyle = { tint: hex("#c9c4bb"), unit: 0, density: 6 };
  toStreet([gx0, gz0], [gx1, gz0], -0.45, [0, 0, 1], garage);
  toStreet([gx0, gz0], [gx0, gz1], -0.45, [1, 0, 0], garage);
  toStreet([gx1, gz0], [gx1, gz1], -0.45, [-1, 0, 0], garage);
  mesh.polygon(
    [
      [gx0, -0.45, gz0],
      [gx1, -0.45, gz0],
      [gx1, -0.45, gz1],
      [gx0, -0.45, gz1],
    ],
    [0, -1, 0],
    garage,
  );
  mesh.polygon(
    [
      [gx0, streetY(gx0) + 0.02, gz0],
      [gx1, streetY(gx1) + 0.02, gz0],
      [gx1, streetY(gx1) + 0.02, gz1],
      [gx0, streetY(gx0) + 0.02, gz1],
    ],
    [0, 1, 0],
    { ...garage, layer: Layer.paving },
  );
  for (const px of [135, 195]) mesh.lamp(mx(px), -0.6, mz(410), 0, 1.8, 0.3);

  const front = (x0: number, x1: number, y0: number, y1: number, z = 486, style = plaster): void =>
    mesh.box(mx(x0), mx(x1), y0, y1, mz(z - 5), mz(z), style, "tb");
  front(79, 300, 0, H1);
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 2; j++) {
      mesh.box(
        mx(140 + i * 9),
        mx(146 + i * 9),
        2.05 + j * 0.24,
        2.21 + j * 0.24,
        mz(486),
        mz(486.6),
        { tint: T.dark, unit: 0, density: 5 },
        "k",
      );
    }
  }
  mesh.box(mx(92), mx(128), 0.1, 2.35, mz(486), mz(487), { tint: hex("#d8d3c8"), unit: 0, density: 6 }, "bk");
  front(300, 306, 0, H1);
  front(306, 322, 0, 0.7);
  front(306, 322, 2.5, H1);
  front(322, 344, 0, H1);
  mesh.wallFace([mx(306), mz(483)], [mx(322), mz(483)], 0.7, 2.5, [0, 0, 1], glass, mesh.glass);
  const storefront = (x0: number, x1: number, leaves: number): void => {
    front(x0, x1, 2.75, H1);
    front(x0, x1, 0, 0.12);
    mesh.wallFace([mx(x0), mz(483)], [mx(x1), mz(483)], 0.12, 2.75, [0, 0, 1], glass, mesh.glass);
    for (let i = 0; i <= leaves; i++) {
      const c = x0 + ((x1 - x0) * i) / leaves;
      mesh.box(mx(c) - 0.03, mx(c) + 0.03, 0.12, 2.75, mz(482), mz(485), frame, "tb");
    }
    mesh.box(mx(x0), mx(x1), 2.18, 2.23, mz(482), mz(485), frame, "lr");
    mesh.box(mx(x0), mx(x1), 0.12, 0.17, mz(482), mz(485), frame, "blr");
    mesh.box(mx(x0), mx(x1), 2.7, 2.75, mz(482), mz(485), frame, "tlr");
  };
  storefront(344, 470, 4);
  front(470, 500, 0, H1);
  storefront(500, 690, 6);
  front(690, 712, 0, H1);
  mesh.box(mx(700), mx(712), 0, H1, mz(440), mz(481), plaster, "tb");
  mesh.box(mx(712), mx(740), 0, H1, mz(436), mz(440), plaster, "tb");
  mesh.wallFace([mx(740), mz(438)], [mx(850), mz(438)], 0.05, 2.5, [0, 0, 1], glass, mesh.glass);
  for (const c of [740, 776, 813, 850]) mesh.box(mx(c) - 0.03, mx(c) + 0.03, 0, 2.5, mz(437), mz(440), frame, "tb");
  mesh.box(mx(740), mx(850), 2.45, H1, mz(436), mz(440), plaster, "tb");
  mesh.box(mx(850), mx(911), 0, H1, mz(436), mz(440), plaster, "tb");
  mesh.box(mx(893), mx(907), 0, H1, mz(476), mz(490), { tint: T.olive, unit: 0, density: 8 }, "tb");
  floorFinish(
    mesh,
    [
      [700, 440],
      [963, 440],
      [963, 500],
      [700, 500],
    ],
    0,
    T.balcony,
    Layer.porcelain,
    0,
    9,
  );
  toStreet([mx(700), mz(500)], [mx(963), mz(500)], 0, [0, 0, 1]);
  addRailing(
    mesh,
    [
      [716, 498],
      [872, 498],
    ],
    { unit: 0, height: 1 },
  );
  for (let i = 0; i < 5; i++) {
    const top = -0.16 * i;
    mesh.box(
      mx(880),
      mx(958),
      -2.2,
      top,
      mz(500 + i * 13),
      mz(513 + i * 13),
      { tint: T.paving, layer: Layer.paving, unit: 0, density: 7 },
      "bk",
    );
  }

  const canopy: Vec2[] = [
    [79, 46],
    [914, 46],
    [914, 112],
    [963, 112],
    [963, 531],
    [680, 531],
    [680, 496],
    [481, 496],
    [481, 516],
    [330, 516],
    [330, 496],
    [75, 496],
    [75, 404],
    [79, 404],
  ];
  mesh.prism(m(canopy), H1 - 0.02, H1 + SLAB - 0.32, { tint: T.white, density: 7, unit: 0 }, "t");
  const olive: SurfaceStyle = { tint: T.olive, unit: 0, density: 8 };
  mesh.box(mx(680), mx(967), LOBBY - 0.42, LOBBY - 0.01, mz(521), mz(533), olive, "");
  mesh.box(mx(956), mx(967), LOBBY - 0.42, LOBBY - 0.01, mz(279), mz(521), olive, "f");
  for (const px of [380, 440, 560, 620, 760, 830, 900, 940]) downlight(mesh, px, px > 700 ? 470 : 491, 0, H1 - 0.02);

  coverVoid(mesh, [83, 50, 907, 297]);
  coverVoid(mesh, [83, 297, 331, 482]);
  const cap = (r: Rect): void => addCap(mesh, m(rectOutline(r)));
  for (const r of [
    [79, 46, 911, 50],
    [79, 50, 83, 486],
    [907, 50, 911, 440],
    [83, 296, 907, 300],
    [330, 300, 334, 482],
    [83, 481, 306, 486],
    [322, 481, 344, 486],
    [470, 481, 500, 486],
    [690, 481, 712, 486],
    [700, 440, 712, 481],
    [712, 436, 740, 440],
    [850, 436, 907, 440],
    [893, 476, 907, 490],
  ] as const)
    cap(r);

  const f = new Furnisher(mesh, 0);
  mesh.box(mx(330), mx(906), 0, H1 - 0.05, mz(296), mz(300), plaster, "tbk");
  mesh.box(
    mx(520),
    mx(690),
    0,
    H1 - 0.05,
    mz(300),
    mz(303),
    { tint: hex("#8a5a3c"), layer: Layer.wood, unit: 0, density: 9 },
    "tbk",
  );
  mesh.box(mx(330), mx(334), 0, H1 - 0.05, mz(300), mz(481), plaster, "tb");
  mesh.box(
    mx(556),
    mx(656),
    0,
    1.08,
    mz(338),
    mz(356),
    { tint: T.white, layer: Layer.quartz, unit: 0, density: 12 },
    "b",
  );
  mesh.box(
    mx(553),
    mx(659),
    1.08,
    1.13,
    mz(335),
    mz(358),
    { tint: hex("#6a4631"), layer: Layer.wood, unit: 0, density: 12 },
    "",
  );
  for (const px of [576, 606, 636]) f.pendant(px, 347);
  mesh.box(mx(420), mx(468), 0, 2.2, mz(300), mz(302), { tint: T.steel, unit: 0, density: 7 }, "bk");
  f.rug([360, 372, 460, 452], hex("#cfc1aa"));
  f.sofa([340, 372, 372, 452], "l");
  f.armchair([428, 380, 458, 408], "r");
  f.armchair([428, 416, 458, 444], "r");
  f.coffeeTable([384, 396, 414, 430]);
  f.plant(352, 326, 1.9);
  f.plant(500, 322, 1.7);
  f.plant(676, 330, 1.9);
  f.plant(872, 318, 1.8);
  f.sofa([770, 306, 850, 336], "k");
  f.ceilingLights([334, 304, 700, 480], 5, 3, 2.5, H1 - 0.12);
  f.ceilingLights([712, 304, 905, 436], 3, 2, 2.4, H1 - 0.12);
  f.ceilingLights([712, 446, 955, 496], 3, 1, 2.2, H1 - 0.12);
  f.ceilingLights([344, 488, 690, 496], 5, 1, 1.0, H1 - 0.12);

  site(mesh);
  return mesh;
}

function site(mesh: ModuleMesh): void {
  mesh.whole = true;
  const ground = (x0: number, x1: number, z0: number, z1: number, lift: number, style: SurfaceStyle, nx = 10): void =>
    mesh.patch(
      (s, t) => {
        const x = x0 + (x1 - x0) * s;
        return [x, streetY(x) + lift, z1 + (z0 - z1) * t];
      },
      nx,
      1,
      x1 - x0,
      z1 - z0,
      style,
    );
  const pave: SurfaceStyle = { tint: T.paving, layer: Layer.paving, unit: 0, density: 4 };
  const road: SurfaceStyle = { tint: T.asphalt, layer: Layer.asphalt, unit: 0, density: 3 };
  const x0 = mx(79);
  const x1 = mx(963);
  ground(-17, 17, mz(486), 8.6, 0, pave, 14);
  ground(x1, 17, mz(46) - 3, mz(486), 0, pave, 4);
  ground(mx(911), x1, mz(46), mz(440), 0, pave, 1);
  ground(-17, x0, mz(46) - 3, mz(486), 0, pave, 4);
  ground(x0, x1, mz(46) - 3, mz(46), 0, pave, 10);
  mesh.patch((s, t) => [-17 + 34 * s, streetY(-17 + 34 * s) - 0.16 * (1 - t), 8.6], 14, 1, 34, 0.2, {
    tint: hex("#cfcac0"),
    unit: 0,
    density: 3,
  });
  mesh.patch((s, t) => [17, streetY(17) - 0.16 * (1 - t), 8.6 + (mz(46) - 3 - 8.6) * s], 4, 1, 17, 0.2, {
    tint: hex("#cfcac0"),
    unit: 0,
    density: 3,
  });
  ground(-40, 40, 8.6, 16.2, -0.16, road, 30);
  ground(17, 24, mz(46) - 20, 8.6, -0.16, road, 2);
  ground(-40, 40, 16.2, 19, 0, pave, 30);

  const box = (px0: number, px1: number, z0: number, z1: number, up: number, style: SurfaceStyle): void => {
    const y = Math.max(streetY(mx(px0)), streetY(mx(px1)));
    mesh.box(mx(px0), mx(px1), Math.min(streetY(mx(px0)), streetY(mx(px1))) - 0.05, y + up, z0, z1, style);
  };
  box(344, 700, mz(492), mz(522), 0.95, { tint: T.white, unit: 0, density: 7 });
  const hedge = (px: number, z: number, r: number, h = r * 0.85): void => {
    const x = mx(px);
    mesh.ellipsoid(
      x,
      streetY(x) + h * 0.75,
      z,
      r,
      h,
      r * 0.9,
      14,
      { tint: T.hedge, layer: Layer.grass, unit: 0, density: 6 },
      0.05,
    );
  };
  for (let i = 0; i < 9; i++) {
    const x = mx(364 + i * 40);
    mesh.ellipsoid(
      x,
      Math.max(streetY(mx(344)), streetY(mx(700))) + 1.08,
      mz(507),
      0.5,
      0.36,
      0.32,
      12,
      { tint: T.hedge, layer: Layer.grass, unit: 0, density: 6 },
      0.06,
    );
  }
  for (const [px, z, r] of [
    [712, 6.5, 0.72],
    [752, 6.4, 0.8],
    [796, 6.35, 0.84],
    [838, 6.4, 0.74],
  ] as const)
    hedge(px, z, r);
  ground(mx(690), mx(872), mz(504), 7.4, 0.05, { tint: T.grass, layer: Layer.grass, unit: 0, density: 5 }, 4);
  for (const [px, z, h] of [
    [270, 6.6, 4.6],
    [486, 6.75, 4.0],
    [702, 7.1, 4.4],
    [972, 6.7, 4.2],
  ] as const)
    cypress(mesh, px, z, h);
  for (const [px, z] of [
    [300, 7.2],
    [560, 7.3],
    [790, 7.6],
    [940, 8.1],
  ] as const) {
    const x = mx(px);
    const y = streetY(x);
    mesh.cylinder(x, z, 0.05, y, y + 0.62, 6, { tint: T.dark, unit: 0, density: 4 }, "tb");
    mesh.cylinder(
      x,
      z,
      0.055,
      y + 0.62,
      y + 0.72,
      8,
      { tint: hex("#ffe0ab"), unit: 0, emissive: true, density: 1 },
      "",
    );
    mesh.lamp(x, y + 0.85, z, 0, 0.8, 0.12);
  }
  mesh.whole = false;
}

function cypress(mesh: ModuleMesh, px: number, z: number, height: number): void {
  const x = mx(px);
  const y = streetY(x);
  mesh.cylinder(x, z, 0.09, y, y + 0.5, 6, { tint: hex("#5a4636"), unit: 0, density: 4 }, "tb");
  mesh.patch(
    (s, t) => {
      const a = -s * Math.PI * 2;
      const profile = Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)) ** 0.75 * (1 - t * 0.55);
      const r = 0.62 * profile * (1 + 0.09 * Math.sin(a * 6 + t * 19) + 0.05 * Math.sin(a * 11 - t * 31));
      return [x + Math.cos(a) * r, y + 0.3 + (height - 0.3) * t, z + Math.sin(a) * r];
    },
    14,
    12,
    3.2,
    height,
    { tint: hex("#3f6238"), layer: Layer.grass, unit: 0, density: 5 },
  );
}

export function crown(): ModuleMesh {
  const mesh = new ModuleMesh("cubierta");
  const outline: Vec2[] = [
    [168, 46],
    [702, 46],
    [702, 280],
    [636, 280],
    [636, 347],
    [533, 347],
    [533, 460],
    [481, 460],
    [481, 517],
    [238, 517],
    [238, 494],
    [75, 494],
    [75, 403],
    [15, 403],
    [27, 261],
    [54, 261],
    [54, 172],
    [115, 172],
    [115, 204],
    [168, 204],
  ];
  slab(mesh, outline, [
    { unit: Unit.family99, outline: OUTLINE_99 },
    { unit: Unit.social, outline: OUTLINE_SOCIAL },
    { unit: 0, outline: TERRACE_HALL_OUTLINE },
  ]);
  floorFinish(mesh, outline, 0, T.ledge, Layer.paving, 0, 6);
  downlight(mesh, 403, 482, Unit.family99);
  downlight(mesh, 272, 462, Unit.family99);
  const plaster: SurfaceStyle = { tint: T.plaster, unit: 0, density: 7 };
  const olive: SurfaceStyle = { tint: T.olive, unit: 0, density: 8 };
  const wall = ([x0, y0, x1, y1]: Rect, a: number, b: number, style = plaster): void =>
    mesh.box(mx(x0), mx(x1), a, b, mz(y0), mz(y1), style, "");
  wall([168, 46, 702, 50], 0, 0.7);
  wall([698, 50, 702, 278], 0, 0.7);
  wall([636, 276, 702, 280], 0, 0.7);
  wall([168, 50, 172, 208], 0, 0.7);
  wall([54, 172, 58, 265], 0, 0.7);
  wall([58, 172, 115, 176], 0, 0.7);
  wall([75, 403, 79, 494], -SLAB, 0.7);
  wall([79, 490, 238, 494.5], -SLAB, 0.7);
  wall([533, 347, 537, 460], 0, 0.7);
  wall([481, 456, 537, 460.5], -SLAB, 0.7);
  wall([236, 484, 250, 519], -SLAB, 0.95, olive);
  wall([250, 503, 469, 519], -SLAB, 0.95, olive);
  wall([469, 447, 482, 519], -SLAB, 0.95, olive);
  const TOP = 3.5;
  wall([415, 184, 531, 332], 0, TOP);
  for (const r of [
    [411, 180, 427, 196],
    [519, 180, 535, 196],
    [411, 320, 427, 336],
    [519, 320, 535, 336],
  ] as const)
    wall(r, 0, TOP + 0.02, olive);
  wall([411, 180, 535, 336], TOP, TOP + 0.42, olive);
  return mesh;
}
