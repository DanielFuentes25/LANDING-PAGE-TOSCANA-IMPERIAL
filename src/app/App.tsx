import { Amenities } from "@/features/amenities/Amenities.tsx";
import { CallDialog } from "@/features/contact/CallDialog.tsx";
import { Contact } from "@/features/contact/Contact.tsx";
import { WhatsappButton } from "@/features/contact/WhatsappButton.tsx";
import { Interiors } from "@/features/interiors/Interiors.tsx";
import { Footer } from "@/features/layout/Footer.tsx";
import { Header } from "@/features/layout/Header.tsx";
import { Location } from "@/features/location/Location.tsx";
import { Tour } from "@/features/tour/Tour.tsx";
import styles from "./App.module.css";

export function App() {
  return (
    <>
      <a href="#contenido" className={styles.skip}>
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido">
        <Tour />
        <Interiors />
        <Amenities />
        <Location />
        <Contact />
      </main>
      <Footer />
      <WhatsappButton />
      <CallDialog />
    </>
  );
}
