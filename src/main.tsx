import { createRoot } from "react-dom/client";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/800.css";
import "@fontsource/nunito/900.css";
import "@fontsource/audiowide/400.css";
import { App } from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<App />);
