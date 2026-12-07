import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/load.ts";
import { App } from "./app/App.tsx";

const root = document.getElementById("app");
if (!root) throw new Error("#app missing from index.html");
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
