import type { ComponentType } from "react";
import { type Page, pageAt, type PagePath } from "@/content/pages.ts";
import { CallDialog } from "@/features/contact/CallDialog.tsx";
import { Contact } from "@/features/contact/Contact.tsx";
import { WhatsappButton } from "@/features/contact/WhatsappButton.tsx";
import { Footer } from "@/features/layout/Footer.tsx";
import { Header } from "@/features/layout/Header.tsx";
import styles from "./App.module.css";
import { Apartments } from "./pages/Apartments.tsx";
import { Home } from "./pages/Home.tsx";
import { Neighborhood } from "./pages/Neighborhood.tsx";
import { Studios } from "./pages/Studios.tsx";

const CONTENT: Record<PagePath, ComponentType<{ page: Page }>> = {
  "/": Home,
  "/apartamentos/": Apartments,
  "/apartaestudios/": Studios,
  "/barrio-la-toscana/": Neighborhood,
};

export function App({ path }: { path: string }) {
  const page = pageAt(path);
  const Content = CONTENT[page.path];
  return (
    <>
      <a href="#contenido" className={styles.skip}>
        Saltar al contenido
      </a>
      <Header page={page} />
      <main id="contenido">
        <Content page={page} />
        <Contact message={page.message} />
      </main>
      <Footer page={page} />
      <WhatsappButton message={page.message} />
      <CallDialog />
    </>
  );
}
