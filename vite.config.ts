import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { attachRooms, joinInfo, lanOrigin } from "./server/rooms";

function roomsPlugin(): Plugin {
  return {
    name: "clatter-rooms",
    configureServer(server) {
      server.middlewares.use("/api/join", (req, res) => {
        const address = server.httpServer?.address();
        const port = typeof address === "object" && address ? address.port : 5173;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify(joinInfo(req, port)));
      });
      server.middlewares.use("/api/lan", (req, res) => {
        const address = server.httpServer?.address();
        const port = typeof address === "object" && address ? address.port : 5173;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify(joinInfo(req, port)));
      });
      if (server.httpServer) attachRooms(server.httpServer);
      server.httpServer?.once("listening", () => {
        const address = server.httpServer?.address();
        const port = typeof address === "object" && address ? address.port : 5173;
        const lan = lanOrigin(port);
        console.log(`\n  TV on this computer:  http://localhost:${port}/tv`);
        if (lan) console.log(`  Phones on the same Wi-Fi: open ${lan}/tv so the QR code works.\n`);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), roomsPlugin()],
  server: { host: true, port: 5173 },
});
