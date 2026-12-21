import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { attachRooms, joinInfo } from "./rooms";

const port = Number(process.env.PORT || 4173);
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function sendFile(req: http.IncomingMessage, res: http.ServerResponse, file: string) {
  const ext = path.extname(file);
  const size = fs.statSync(file).size;
  res.setHeader("content-type", types[ext] ?? "application/octet-stream");
  // iPhone/iPad Safari refuses to play (or stops) media unless the server
  // advertises byte ranges and answers Range requests with 206 + Content-Length.
  res.setHeader("accept-ranges", "bytes");
  res.setHeader("cache-control", ext === ".html" ? "no-cache" : "public, max-age=3600");
  const range = req.headers.range;
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    let end = m[1] && m[2] ? Number(m[2]) : size - 1;
    end = Math.min(end, size - 1);
    if (start > end || start >= size) {
      res.statusCode = 416;
      res.setHeader("content-range", `bytes */${size}`);
      res.end();
      return;
    }
    res.statusCode = 206;
    res.setHeader("content-range", `bytes ${start}-${end}/${size}`);
    res.setHeader("content-length", String(end - start + 1));
    if (req.method === "HEAD") { res.end(); return; }
    fs.createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.setHeader("content-length", String(size));
  if (req.method === "HEAD") { res.end(); return; }
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname === "/api/join" || url.pathname === "/api/lan") {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(joinInfo(req, port)));
    return;
  }
  if (url.pathname.startsWith("/api/")) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }
  const decoded = decodeURIComponent(url.pathname);
  const relative = path.normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  let file = path.join(dist, relative);
  if (!file.startsWith(dist)) {
    res.statusCode = 400;
    res.end("Bad path");
    return;
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, "index.html");
  if (!fs.existsSync(file)) {
    res.statusCode = 404;
    res.end("Build the site first with npm run build");
    return;
  }
  sendFile(req, res, file);
});

attachRooms(server);
server.listen(port, "0.0.0.0", () => {
  console.log(`\n  Christmas Culture Clatter Ladder`);
  console.log(`  TV:   http://localhost:${port}/tv`);
  console.log(`  Host: http://localhost:${port}/host\n`);
});
