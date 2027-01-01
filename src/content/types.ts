import type manifest from "@/assets/imagenes/manifest.json";
import type { Zone } from "@/features/building/lib/floors.ts";

export type ImageId = keyof typeof manifest;

export interface Photo {
  image: ImageId;
  alt: string;
  caption: string;
}

export type UnitId = "familiar-115" | "familiar-99" | "estudio-1" | "estudio-2" | "estudio-3" | "terraza";

export interface Rooms {
  bedrooms: number;
  baths: number;
  balconies: number;
  balconyPlace?: string;
}

export interface Unit {
  id: UnitId;
  zone: Zone;
  kind: "familiar" | "apartaestudio" | "zona-comun";
  name: string;
  label: string;
  area: string | null;
  rooms: Rooms | null;
  summary: string;
  features: readonly string[];
  note: string | null;
  plan: Photo;
  inquiry: string;
}

export interface Amenity {
  name: string;
  detail: string | null;
  photo: Photo | null;
}

export interface LocationHighlight {
  title: string;
  text: string;
}
