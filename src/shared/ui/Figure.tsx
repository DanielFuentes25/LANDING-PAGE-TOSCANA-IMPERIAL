import { REFERENCE_NOTE } from "@/content/project.ts";
import type { Photo } from "@/content/types.ts";
import styles from "./Figure.module.css";
import { Picture } from "./Picture.tsx";

interface FigureProps {
  photo: Photo;
  sizes: string;
  className?: string | undefined;
}

export function Figure({ photo, sizes, className = "" }: FigureProps) {
  return (
    <figure className={`${styles.figure} ${className}`}>
      <div className={styles.frame}>
        <Picture image={photo.image} alt={photo.alt} sizes={sizes} className={styles.image} />
      </div>
      <figcaption className={styles.caption}>
        <span>{photo.caption}</span>
        <small>{REFERENCE_NOTE}</small>
      </figcaption>
    </figure>
  );
}
