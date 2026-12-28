import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { startAutosave } from "./drawings/persist";
import { ErrorBoundary } from "./ui/ErrorBoundary";
import "./styles/index.css";

startAutosave();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
