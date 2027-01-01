import type { Question } from "@/content/questions.ts";
import styles from "./Questions.module.css";

export function Questions({ items }: { items: readonly Question[] }) {
  return (
    <section id="preguntas" className={styles.section} aria-labelledby="titulo-preguntas">
      <div className={styles.content}>
        <h2 id="titulo-preguntas">Preguntas frecuentes</h2>
        <ul className={styles.list}>
          {items.map(({ question, answer }) => (
            <li key={question}>
              <h3>{question}</h3>
              <p>{answer}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
