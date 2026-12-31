import manifest from "@/assets/imagenes/manifest.json";
import type { ImageId } from "@/content/types.ts";

const files = import.meta.glob<string>("@/assets/imagenes/*.{avif,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});
const urls = new Map(Object.entries(files).map(([file, url]) => [file.slice(file.lastIndexOf("/") + 1), url]));

const url = (file: string): string => {
  const found = urls.get(file);
  if (!found) throw new Error(`Falta la imagen ${file}. Ejecuta "npm run imagenes".`);
  return found;
};

interface PictureProps {
  image: ImageId;
  alt: string;
  sizes: string;
  className?: string | undefined;
  priority?: boolean;
}

export function Picture({ image, alt, sizes, className, priority = false }: PictureProps) {
  const { width, height, widths } = manifest[image];
  const set = (format: string): string => widths.map((w) => `${url(`${image}-${w}.${format}`)} ${w}w`).join(", ");
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        className={className}
        src={url(`${image}-${widths.at(-1)}.webp`)}
        srcSet={set("webp")}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
      />
    </picture>
  );
}
