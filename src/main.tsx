import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider } from "convex/react";
import "./index.css";
import App from "./App.tsx";
import { convexClient } from "./lib/convexClient.ts";

const tree = (
  <StrictMode>
    <App />
  </StrictMode>
);

createRoot(document.getElementById("root")!).render(
  convexClient ? <ConvexProvider client={convexClient}>{tree}</ConvexProvider> : tree,
);
