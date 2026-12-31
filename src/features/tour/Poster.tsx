import familyTall from "@/assets/escena/familiar-alto.webp?url";
import familyWide from "@/assets/escena/familiar-ancho.webp?url";
import duskTall from "@/assets/escena/inicio-alto.webp?url";
import duskWide from "@/assets/escena/inicio-ancho.webp?url";
import wholeTall from "@/assets/escena/completo-alto.webp?url";
import wholeWide from "@/assets/escena/completo-ancho.webp?url";
import lobbyTall from "@/assets/escena/lobby-alto.webp?url";
import lobbyWide from "@/assets/escena/lobby-ancho.webp?url";
import studiosTall from "@/assets/escena/estudios-alto.webp?url";
import studiosWide from "@/assets/escena/estudios-ancho.webp?url";
import terraceTall from "@/assets/escena/terraza-alto.webp?url";
import terraceWide from "@/assets/escena/terraza-ancho.webp?url";
import { floorKind, type FloorKind } from "@/features/building/lib/floors.ts";
import { TALL_SCREEN } from "@/shared/hooks/use-media-query.ts";
import styles from "./Stage.module.css";
import { selectLevel, useTour } from "./tour-store.ts";

const STILLS: Record<FloorKind, { wide: string; tall: string }> = {
  roof: { wide: wholeWide, tall: wholeTall },
  lobby: { wide: lobbyWide, tall: lobbyTall },
  family: { wide: familyWide, tall: familyTall },
  studios: { wide: studiosWide, tall: studiosTall },
  terrace: { wide: terraceWide, tall: terraceTall },
};

const WAITING = { wide: duskWide, tall: duskTall };

export function Poster({ stills }: { stills: boolean }) {
  const level = useTour(selectLevel);
  const { wide, tall } = stills ? STILLS[floorKind(level)] : WAITING;
  return (
    <picture key={wide}>
      <source media={TALL_SCREEN} srcSet={tall} />
      <img
        className={styles.poster}
        src={wide}
        alt="Recreación del Edificio Toscana Imperial al anochecer"
        width={1920}
        height={1080}
        fetchPriority="high"
        decoding="async"
      />
    </picture>
  );
}
