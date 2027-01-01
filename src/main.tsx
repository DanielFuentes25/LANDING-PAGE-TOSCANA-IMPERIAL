import "@fontsource-variable/outfit";
import "@/shared/styles/tokens.css";
import "@/shared/styles/global.css";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "@/app/App.tsx";

const root = document.getElementById("root");
if (!root) throw new Error("Falta el elemento #root en index.html");

const app = (
  <StrictMode>
    <App path={window.location.pathname} />
  </StrictMode>
);

if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
