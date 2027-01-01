import { type Page, pageAt, type PagePath } from "@/content/pages.ts";

export interface NavLink {
  href: string;
  label: string;
}

const INNER_PAGES: readonly PagePath[] = ["/apartamentos/", "/apartaestudios/", "/barrio-la-toscana/"];

export const homeSection = ({ path }: Page, id: string): string => `${path === "/" ? "" : "/"}#${id}`;

export function menuLinks(page: Page): readonly NavLink[] {
  const [family, studios, neighborhood] = INNER_PAGES.map((path) => ({ href: path, label: pageAt(path).menuName }));
  return [
    { href: homeSection(page, "pisos"), label: "Pisos" },
    family!,
    studios!,
    { href: homeSection(page, "zonas"), label: "Zonas" },
    neighborhood!,
  ];
}

export const footerLinks = (page: Page): readonly NavLink[] => [
  ...INNER_PAGES.map((path) => ({ href: path, label: pageAt(path).name })),
  { href: homeSection(page, "por-dentro"), label: "Por dentro" },
  { href: homeSection(page, "zonas"), label: "Zonas" },
  { href: homeSection(page, "ubicacion"), label: "Ubicación" },
];
