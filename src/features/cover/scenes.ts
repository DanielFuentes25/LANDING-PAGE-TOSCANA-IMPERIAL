import studiosLarge from "@/assets/escena/apartaestudios-1600.webp?url";
import studiosSmall from "@/assets/escena/apartaestudios-900.webp?url";
import familyLarge from "@/assets/escena/apartamentos-1600.webp?url";
import familySmall from "@/assets/escena/apartamentos-900.webp?url";

export const scenes = {
  apartamentos: {
    small: familySmall,
    large: familyLarge,
    alt: "Recreación del piso 5 visto desde arriba, con un apartamento de 99,82 m² y uno de 115 m² amoblados.",
  },
  apartaestudios: {
    small: studiosSmall,
    large: studiosLarge,
    alt: "Recreación del piso 6 visto desde arriba, con los tres apartaestudios amoblados.",
  },
} as const;

export type SceneId = keyof typeof scenes;
