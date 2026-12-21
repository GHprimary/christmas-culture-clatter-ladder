# Christmas Culture Clatter Ladder — Handoff Guide for Gage's Grok

This archive contains the complete, self-contained web app for **Christmas Culture Clatter Ladder** (TV + phone Kahoot-style family Christmas party game show).

## Quick Start

Requirements: Node.js 18+

```bash
tar -xzf christmas-culture-clatter-ladder-handoff.tar.gz
cd christmas-culture-clatter-ladder
npm ci
npm start
```

- Runs on port `4173` by default (override with `PORT=...`).
- Leave `NODE_ENV` unset so `npm start` builds and serves properly.
- Honors `X-Forwarded-Host` and `X-Forwarded-Proto` behind a reverse proxy or tunnel (e.g., `cloudflared tunnel --url http://127.0.0.1:4173`).

## Routes
- **TV screen:** `/tv`
- **Player phone:** `/play?room=CODE` (the TV snow-globe QR code points here automatically)
- **Host remote:** `/host?room=CODE` (also, the first player to join gets a Proceed button on their phone, and the TV has Proceed bottom-right)
- **WebSocket:** `wss://<host>/api/room/<CODE>`

## Notes
- Rooms live in server memory; restarting the server clears active rooms.
- Tap **Start the show** once on `/tv` to unlock audio (plays a two-note confirmation chime, unlocks Robert Cane III's voice lines, Round 2 song clips, and SFX).
- Includes all 20 redesigned rounded-triangle-torso player skins (no legs, flush heads including Snowman), Robert Cane III voice lines + Rhubarb lip-sync rig/cues (`public/host/`), and 4 Round 2 song clips (`public/songs/`).
- Run `npm test` to execute the 24 unit tests.
