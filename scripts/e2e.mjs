import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.E2E_ORIGIN ?? "http://127.0.0.1:4173";
const OUT = "/opt/cursor/artifacts";
const movies = [
  "The Polar Express",
  "How the Grinch Stole Christmas",
  "Arthur Christmas",
  "Home Alone 2: Lost in New York",
  "National Lampoon's Christmas Vacation",
  "Frosty the Snowman",
];
const songs = ["Deck the Halls", "Jingle Bell Rock", "All I Want for Christmas Is You", "Feliz Navidad"];
const finale = ["Germany", "A department store giveaway booklet", "Jingle Bells"];

const browser = await chromium.launch();
const errors = [];
function watch(page, name) {
  page.on("pageerror", (error) => errors.push(`${name}: ${error.message}`));
}
let tv = await (await browser.newContext()).newPage({ viewport: { width: 1280, height: 800 } });
watch(tv, "tv");
const phones = [];
for (const name of ["Ada", "Bo", "Cal", "Dee"]) {
  const page = await (await browser.newContext()).newPage({ viewport: { width: 390, height: 844 } });
  watch(page, name);
  phones.push({ name, page });
}
const [ada, bo, cal, dee] = phones;

async function scene() {
  return {
    scene: await tv.locator(".show-root").getAttribute("data-scene"),
    round: await tv.locator(".show-root").getAttribute("data-round"),
    slide: await tv.locator(".show-root").getAttribute("data-slide"),
  };
}
async function until(name, timeout = 25000) {
  await tv.waitForFunction((wanted) => document.querySelector(".show-root")?.getAttribute("data-scene") === wanted, name, { timeout });
}
async function proceed() {
  await tv.locator("[data-testid=proceed]:not([disabled])").click();
}
async function shot(file) {
  await tv.screenshot({ path: `${OUT}/${file}` });
}
async function waitTalking(label) {
  const mouths = [];
  const deadline = Date.now() + 4500;
  while (Date.now() < deadline) {
    mouths.push(await tv.getByTestId("show-host").getAttribute("data-mouth"));
    const speech = mouths.filter((shape) => shape && shape !== "X");
    if (speech.length >= 3) break;
    await tv.waitForTimeout(120);
  }
  const speech = [...new Set(mouths.filter((shape) => shape && shape !== "X"))];
  assert.ok(speech.length > 0, `${label} did not move Robert's mouth (${mouths.join(",")})`);
  return speech;
}
async function answer(person, title) {
  await person.page.getByRole("button", { name: title, exact: true }).click();
}
async function answerAll(title, { miss = null, stumble = false } = {}) {
  for (const person of phones) {
    if (person === miss) continue;
    if (stumble === "all" || (person === bo && stumble)) {
      const labels = (await person.page.locator(".choice").allInnerTexts()).map((text) => text.trim()).filter((text) => text && text !== "Skip");
      const wrong = labels.find((text) => text !== title);
      await person.page.getByRole("button", { name: wrong, exact: true }).click();
      await person.page.getByTestId("lockout").waitFor();
      await person.page.getByTestId("lockout").waitFor({ state: "detached", timeout: 5000 });
    }
    await answer(person, title);
  }
}

await tv.goto(`${base}/tv`, { waitUntil: "networkidle" });
await tv.getByTestId("start-show").click();
const audio = await tv.evaluate(async () => {
  const ctx = new AudioContext();
  await ctx.resume();
  return ctx.state;
});
const code = (await tv.locator(".room-code").innerText()).replace(/\s/g, "");
await shot("e2e-lobby.png");
const fetched = [];
tv.on("response", (response) => {
  if (response.url().includes(".mp3")) fetched.push(response.url());
});

for (const person of phones) {
  await person.page.goto(`${base}/play?room=${code}`, { waitUntil: "networkidle" });
  await person.page.getByPlaceholder("Name").fill(person.name);
  await person.page.getByRole("button", { name: "Next" }).click();
  await person.page.getByTestId("done-button").click();
  await person.page.getByText("You're in").waitFor();
}
await tv.locator(".spot").nth(3).waitFor();
await shot("e2e-players.png");

await proceed();
await until("greeting");
await tv.waitForTimeout(2200);
await shot("e2e-intro.png");
const lips = { intro: await waitTalking("welcome") };
const seen = [];
for (let i = 0; i < 12; i++) {
  const now = await scene();
  seen.push(`${now.scene}:${now.round}:${now.slide}`);
  if (now.scene === "greeting" && now.slide === "1") lips.explain = await waitTalking("explain");
  if (now.scene === "round-title" && now.round === "0") {
    lips.round1 = await waitTalking("round 1");
    break;
  }
  if (now.scene === "question") break;
  const before = `${now.scene}:${now.slide}`;
  await proceed();
  await tv.waitForFunction((prev) => {
    const root = document.querySelector(".show-root");
    return `${root?.getAttribute("data-scene")}:${root?.getAttribute("data-slide")}` !== prev;
  }, before, { timeout: 8000 }).catch(async () => {
    await shot("e2e-stuck.png");
    throw new Error(`Proceed did not move from ${before}. Path: ${seen.join(" -> ")}`);
  });
}
await until("round-title", 8000).catch(async () => undefined);
if ((await scene()).scene === "round-title") await shot("e2e-round1-title.png");
await until("question");

for (let index = 0; index < movies.length; index++) {
  await tv.locator("[data-testid=zoom-frame]").waitFor();
  if (index === 0) await shot("e2e-movie-zoom.png");
  if (index === 1) {
    const before = await ada.page.evaluate(() => sessionStorage.getItem("ccc-player-id"));
    await ada.page.reload({ waitUntil: "networkidle" });
    await ada.page.getByTestId("answers").waitFor({ timeout: 15000 });
    const after = await ada.page.evaluate(() => sessionStorage.getItem("ccc-player-id"));
    assert.equal(before, after, "refresh kept the same player id");
  }
  await answerAll(movies[index], { stumble: index === 0 });
  await until("reveal");
  if (index === 0) await shot("e2e-movie-reveal.png");
  await proceed();
}

await until("ladder");
lips.ladder1 = await waitTalking("ladder after movies");
await shot("e2e-ladder-1.png");
const calId = await cal.page.evaluate(() => sessionStorage.getItem("ccc-player-id"));
const rungAfterMovies = await tv.locator(`[data-rung]:has([data-testid=rung-player-${calId}])`).getAttribute("data-rung");
await proceed();
await until("round-title");
lips.round2 = await waitTalking("round 2");
await shot("e2e-round2-title.png");
await until("question");

for (let index = 0; index < songs.length; index++) {
  await tv.getByTestId("speaker").waitFor();
  if (index === 0) {
    await tv.waitForTimeout(500);
    await shot("e2e-song.png");
  }
  await answerAll(songs[index], { miss: cal });
  await until("reveal", 30000);
  if (index === 0) await shot("e2e-song-reveal.png");
  await proceed();
}

await until("ladder");
lips.ladder2 = await waitTalking("ladder after songs");
await shot("e2e-ladder-2.png");
const rungAfterSongs = await tv.locator(`[data-rung]:has([data-testid=rung-player-${calId}])`).getAttribute("data-rung");
assert.ok(Number(rungAfterSongs) < Number(rungAfterMovies), `Cal should have slid from rung ${rungAfterMovies} to ${rungAfterSongs}`);

await proceed();
await until("round-title");
lips.finale = await waitTalking("finale");
await shot("e2e-finale-title.png");
await until("vote");
await shot("e2e-suitcases.png");
for (const person of phones) await person.page.getByTestId("vote-0").click();
await until("open");
await shot("e2e-suitcase-open.png");
await until("question", 15000);
for (const title of finale) {
  await tv.getByTestId("finale-question").waitFor();
  if (title === finale[0]) await shot("e2e-finale-question.png");
  await answerAll(title);
  await until("reveal");
  await proceed();
}
await until("winner");
lips.winner = await waitTalking("winner");
await shot("e2e-podium.png");
const needed = ["robert-intro.mp3", "explain.mp3", "round-1.mp3", "round-2.mp3", "finale-round.mp3", "ladder-pretty.mp3", "winner.mp3", "deck-the-halls.mp3"];
for (const file of needed) assert.ok(fetched.some((url) => url.includes(file)), `TV never loaded ${file}`);
assert.equal(errors.length, 0, errors.join("\n"));
assert.equal(audio, "running");
console.log(JSON.stringify({ code, audio, rungAfterMovies, rungAfterSongs, songs: fetched.length, lips, errors }, null, 2));

// A second room where nobody climbs, so the low-ladder line plays.
tv = await (await browser.newContext()).newPage({ viewport: { width: 1280, height: 800 } });
watch(tv, "tv-low");
const lowFetched = [];
tv.on("response", (response) => {
  if (response.url().includes("ladder-look.mp3")) lowFetched.push(response.url());
});
await tv.goto(`${base}/tv`, { waitUntil: "networkidle" });
await tv.getByTestId("start-show").click();
const lowCode = (await tv.locator(".room-code").innerText()).replace(/\s/g, "");
const lowPhones = [];
for (const name of ["Eve", "Finn", "Gia", "Hal"]) {
  const page = await (await browser.newContext()).newPage({ viewport: { width: 390, height: 844 } });
  watch(page, name);
  await page.goto(`${base}/play?room=${lowCode}`, { waitUntil: "networkidle" });
  await page.getByPlaceholder("Name").fill(name);
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByTestId("done-button").click();
  await page.getByText("You're in").waitFor();
  lowPhones.push({ name, page });
}
await tv.locator(".spot").nth(3).waitFor();
await proceed();
await until("greeting");
for (let i = 0; i < 12; i++) {
  const now = await scene();
  if (now.scene === "question" && now.round === "0") break;
  const before = `${now.scene}:${now.slide}`;
  await proceed();
  await tv.waitForFunction((prev) => {
    const root = document.querySelector(".show-root");
    return `${root?.getAttribute("data-scene")}:${root?.getAttribute("data-slide")}` !== prev;
  }, before, { timeout: 20000 });
}
for (const title of movies) {
  await tv.locator("[data-testid=zoom-frame]").waitFor();
  for (const person of lowPhones) {
    const labels = (await person.page.locator(".choice").allInnerTexts()).map((text) => text.trim()).filter((text) => text && text !== "Skip");
    const wrong = labels.find((text) => text !== title);
    await person.page.getByRole("button", { name: wrong, exact: true }).click();
    await person.page.getByTestId("lockout").waitFor();
    await person.page.getByTestId("lockout").waitFor({ state: "detached", timeout: 5000 });
    await person.page.getByRole("button", { name: title, exact: true }).click();
  }
  await until("reveal");
  await proceed();
}
await until("ladder");
const lowMouths = await waitTalking("ladder when nobody has climbed");
assert.ok(lowFetched.length > 0, "the low ladder did not play ladder-look");
const lowRung = await tv.locator("[data-rung='0'] [data-testid^=rung-player-]").count();
assert.equal(lowRung, 4, "a wrong-then-right answer should leave everyone on the bottom rung");
console.log(JSON.stringify({ lowMouths, lowFetched: lowFetched.length }, null, 2));
await browser.close().catch(() => undefined);
