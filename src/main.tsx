import { initThemeMode } from "flowbite-react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeInit } from "../.flowbite-react/init";
import App from "./App.tsx";
import "./index.css";
import { AuthProvider } from "./context/AuthContext.tsx";
import { BrowserRouter } from "react-router-dom";
import { installChunkRecovery } from "./shared/chunkRecovery.ts";

installChunkRecovery();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ThemeInit />
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);

initThemeMode();
