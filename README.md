# Christmas Culture Clatter Ladder

A family Christmas party game show. The TV is the host screen. Phones are the controllers. This first version is the player character creator and the TV lobby.

Robert Cane the Third hosts. Players build a Christmas character, tap Done, and drop onto the stage.

## Run it locally

Development, with hot reload:

```bash
npm install
npm run dev
```

Open `http://localhost:5173/tv` on the television. If that page is on localhost, the QR code uses the computer's network address so phones on the same Wi-Fi can join.

One command builds the site and serves the TV, the phones, the host remote, and the room WebSocket on a single port:

```bash
npm start
```

Then open `http://localhost:4173/tv`. The server listens on `PORT` (default `4173`) on every network interface. Behind a tunnel such as trycloudflare.com, the QR code and the WebSocket follow `X-Forwarded-Host` and `X-Forwarded-Proto` (https pages use `wss`). No other environment variables are required. Leave `NODE_ENV` unset while installing, because `npm start` compiles the site. The host remote is `/host?room=CODE`.

On another machine, from the bundle:

```bash
npm ci
npm start
```

`npm run dev` is the same rooms on the Vite port. `npm run deploy` still builds and deploys the Cloudflare Worker.

Robert's welcome and the seven shorter lines (explain the game, both round titles, the finale title, both ladder comments, and the winner) are in `public/host/lines/` and `public/host/audio/`. He says "the Third".

### How to play this version

1. Open `/tv` and tap **Start the show** (that unlocks sound).
2. Scan the snow globe QR, or open `/play?room=CODE`.
3. Type a name, build a character, tap **Done**.
4. The character falls onto the TV, bounces, waves, and the name appears.
5. When the family is in, press **Proceed** on the TV (bottom corner) or on the host phone. The first player to join is the host remote. You can also open `/host?room=CODE`.
6. The curtains close and open. Robert says who he is, then “Allow me to explain the game.” Proceed after each line. He glides to the side and clicks a remote. The rules appear on the projector. Proceed moves to the next slide.

The creator works on its own if you open `/play` with no TV yet. You can enter the room code on the phone.

`/roster` shows all 20 base characters with nothing equipped.

## Deploy to Cloudflare

The production room server is a Durable Object in `worker/index.ts`. Static files are the Vite build, served as Worker assets.

Durable Objects need a Workers plan that includes them.

```bash
npx wrangler login
npm run deploy
```

`wrangler.toml` names the worker `christmas-culture-clatter`. Change `name` if you want a different workers.dev address.

After deploy, open `https://<your-worker>.workers.dev/tv` on the TV. Phones scan the QR code. Rooms are keyed by the four-letter code and stay in the Durable Object.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local site + WebSocket rooms |
| `npm test` | Room rules and face-accessory rules |
| `npm run build` | Typecheck and production build |
| `npm run deploy` | Build and `wrangler deploy` |

## What works

- Phone character creator: base, headwear, face, outfit. Four items per row. None on headwear, face, and outfit. Randomizer. Live preview.
- Face rules: one piece of eyewear, one mustache, and one set of grills. Grills and a mustache can be worn with eyewear. Grills turn the mouth into a toothy smile.
- The same `CharacterView` draws the character on the phone and on the TV.
- TV lobby: diamond stage, LED sign reading Christmas Culture Clatter Ladder, snow-globe QR (outline only, solid base, snow behind the code), room code, host, joined players.
- Join animation: drop from above the sign, squash and bounce, wave, then idle. Name appears after the landing. Falling whistle and landing thump are synthesized in the browser. **Start the show** unlocks audio.
- Show intro, stepped by Proceed: curtains, lectern lines, glide, remote click, projector rules.
- Round 1, Movie Snapshot: six zoomed-in stills. The reveal waits. The host presses Proceed for the next picture, or Skip if someone is stuck.
- Round 2, Song Snippet: four songs. The TV plays a 1-second clip, then a 2-second clip, then a 5-second clip, each from the same start. Phones show four song titles. Proceed waits on the reveal, same as Round 1.
- The Finale: three suitcases, a phone vote, then three questions from the winning category. The podium shows the top three with confetti and a line from Robert.
- Every round uses the same answer rules in `shared/answers.ts`: keep guessing until the right one, a red X and a point deduction on each miss, then a freeze on that phone. The freeze length is `lockoutMs` in `content/rules.json` (2 seconds).

## Swap in Gage's 6 movie pictures

Round 1 is exactly six pictures. The TV starts tight on `focus`, then zooms out three times, once every 3 seconds (about 6×, 3.5×, 1.8×, then the full picture letterboxed). Drop each still into `public/questions/`, then point at it from `content/movie-snapshot.json`. Keep the list at six items. Each one needs:

- `image`: a path under `public/`, such as `/questions/home-alone.jpg`
- `focus`: `{ "x": 0.3, "y": 0.6 }` from the top-left, where the extreme zoom starts
- `correct`: the movie title
- `decoys`: exactly three other titles

The files there now are drawn stand-ins with a PLACEHOLDER badge. Replacing the file at the same path is enough. A new filename works too if you change `image`.

After a picture resolves, the TV stays on the answer until the host presses Proceed. Skip, on the TV or the host phone, ends a picture early when someone is stuck.

## Add a Song Snippet

Round 2 plays four songs. Drop each recording into `public/songs/` (mp3, wav, or ogg), then edit `content/song-snippet.json`. Each song needs:

- `audio`: a path such as `/songs/jingle-bells.mp3`
- `start`: seconds into the file where every clip begins
- `correct`: the song title
- `decoys`: exactly three other titles

The TV plays that start point for 1 second, pauses, plays 2 seconds from the same start, pauses, then plays 5 seconds. Guessing during the short clip is worth the most points. The files shipped now are synthesized tone stand-ins, not the real songs. Replace the file or change `audio`.

The reveal waits for Proceed, same as the pictures. After the answer comes up, the TV plays a longer bit of the song.

## Replace the Finale questions

Edit `content/finale.json`. There are three categories. Each needs a `name` and at least three questions. The game plays the first `questionsPerCategory` questions (3). A question needs:

- `text`: the question shown on the TV. For the emoji suitcase this is the emoji, and `prompt` is the line above it, such as "Name that movie!"
- `answers`: exactly four choices. Put the right one first in the file
- `correct`: the index of the right answer in that file list, starting at 0

Phones shuffle the four answers, so the right one is not always the top button. Only the first three questions in a category are played. The suitcase name stays whatever you put in `name`.

`answerMode` is `retry` by default, the same shared rule as the other rounds: a wrong tap is crossed out, costs points, and freezes that phone for about 2 seconds. Set it to `"one-shot"` if each player gets only one tap.

Voting ends when everyone has voted, or when the host presses Proceed. The suitcase with the most votes opens. A tie picks one of the tied suitcases at random. Then the host presses Proceed between questions. The last Proceed opens the podium. Robert's closing line is `WINNER_LINE` in `src/show/HostSpeaker.tsx`. Add `audioUrl` and `mouthCues` there when the recording is ready.

Game-wide answer rules live in `content/rules.json`, not in a single round. `ladderRule` defaults to `clean-climb-or-slide`: a correct answer on the first tap climbs one rung; any wrong tap before the right one slides down one rung, once per question. Set it to `"none"` to score points without moving the ladder. `lockoutMs` is how long that player's phone stays frozen after a wrong tap (default 2000).

Movie Snapshot points start at 1000 on the tightest zoom and fall through 700, 400, and 150 on the full picture. Each wrong tap subtracts 100 before the ladder multiplier, crosses that button out, and starts the freeze.

## Host voice and lip sync

`HostSpeaker` takes `{ audioUrl, mouthCues, caption }`. `mouthCues` is Rhubarb Lip Sync JSON: `{ start, end, value }` with `value` one of `A`–`H` or `X` (times in seconds). When both `audioUrl` and `mouthCues` are set, it plays the file and swaps `/host/mouths/A.png` … `H.png` and `X.png`. Those frames are not in the repo yet, so the lectern uses the still portrait. The first caption is “I am Robert Cane the 3rd” (the recording will say “the Third”). The next is “Allow me to explain the game.”

## Not in this version yet

- The Christmas tree drawn on the TV beside the scores
- Robert Cane's recorded voice lines and mouth frames

Character choices are plain JSON (`base`, `headwear`, `eyewear`, `mustache`, `grills`, `outfit`) so the ladder can render the same character later.
