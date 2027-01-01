import { type SceneId, scenes } from "./scenes.ts";

export function SceneImage({ scene }: { scene: SceneId }) {
  const { small, large, alt } = scenes[scene];
  return (
    <picture>
      <source media="(max-width: 48rem)" srcSet={small} />
      <img src={large} alt={alt} width={1600} height={1200} fetchPriority="high" decoding="async" />
    </picture>
  );
}
