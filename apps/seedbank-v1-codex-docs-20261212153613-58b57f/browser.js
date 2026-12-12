import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import os from "node:os";
const server = await preview({ preview: { host: "127.0.0.1", port: 4173 } });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
console.log(browser.version(), os.cpus()[0].model, os.cpus().length, "vCPU");
const page = await browser.newPage();
const l = (s) => page.locator(s),
  field = (id) => l("#" + id + " input"),
  click = (id) => l("#" + id).click();
const press = (key) => page.keyboard.press(key);
page.setDefaultTimeout(2500);
page.on("pageerror", console.error);
async function totals(...values) {
  assert.deepEqual((await l(".stats b").allTextContents()).map(Number), values);
}
async function desktop() {
  await page.goto(url);
  await l(".row").first().waitFor();
  const rows = await l(".row").evaluateAll((rs) =>
    rs.map((r) => [
      r.querySelector("strong").textContent,
      r.children[1].textContent,
      +r.children[2].textContent,
      r.querySelector("em").textContent,
    ]),
  );
  assert.equal(new Set(rows.map((r) => r[0])).size, 48);
  assert.equal(rows.length, 48);
  assert.deepEqual([...new Set(rows.map((r) => r[1]))].sort(), [
    "Flowers",
    "Herbs",
    "Vegetables",
  ]);
  assert.equal(new Set(rows.map((r) => r[3])).size, 3);
  for (const [, , n, s] of rows)
    assert.equal(s, n === 0 ? "Empty" : n < 6 ? "Low" : "Stocked");
  await totals(
    48,
    rows.reduce((a, r) => a + r[2], 0),
    rows.filter((r) => r[2] < 6).length,
  );
  console.log("S1 pass 1280x720");
  const save = async (n, invalid) => {
    await field("quantity").fill(n);
    await click("save");
    if (invalid) assert.ok(await l("[role=alert]").innerText());
    else await l("dialog").waitFor({ state: "hidden" });
  };
  const choose = async (id, value) => {
    await click(id);
    await l("#" + id + ' c2-list-item[value="' + value + '"]').click();
  };
  await click("add");
  for (const [name, n] of [
    ["  ", "5"],
    ["Mint", "-1"],
    ["Mint", "1.5"],
    ["Mint", "1000"],
  ]) {
    await field("name").fill(name);
    await save(n, true);
    assert.equal(await l(".row").count(), 48);
  }
  await field("name").fill("  Aurora Mint  ");
  await choose("kind", "Herbs");
  await save("5");
  await click("add");
  await field("name").fill("aurora mint");
  await save("5", true);
  await click("cancel");
  assert.equal(await l(".row").count(), 49);
  const mint = l(".row").filter({ hasText: "Aurora Mint" });
  assert.equal(await mint.locator("strong span").textContent(), "Aurora Mint");
  assert.match(await mint.textContent(), /Herbs5Low/);
  console.log("S2 pass");
  await field("search").fill("RORA mI");
  await choose("category", "Herbs");
  await choose("stock", "Low");
  await totals(1, 5, 1);
  await choose("category", "Flowers");
  await totals(0, 0, 0);
  assert.ok(await l("#empty").isVisible());
  await click("reset");
  assert.equal(await l(".row").count(), 49);
  console.log("S3 pass");
  await field("search").fill("Aurora Mint");
  await mint.locator("c2-button").click();
  await click("withdraw");
  await save("6", true);
  await click("receive");
  for (const n of ["0", "1.5", "-1", "995"]) {
    await save(n, true);
    await totals(1, 5, 1);
  }
  await save("1");
  await totals(1, 6, 0);
  assert.equal(await mint.locator("em").innerText(), "Stocked");
  await mint.locator("c2-button").click();
  await click("withdraw");
  await save("6");
  await totals(1, 0, 1);
  assert.equal(await mint.locator("em").innerText(), "Empty");
  console.log("S4 pass");
}
async function mobile() {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await l(".row").first().waitFor();
  async function tab(s) {
    for (let i = 0; i < 15; i++) {
      if (await l(s + ":focus-within").count()) {
        assert.ok(
          await l(s)
            .first()
            .evaluate((e) => getComputedStyle(e).outlineStyle === "solid"),
        );
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= 375,
          ),
        );
        return;
      }
      await press("Tab");
    }
    throw Error(
      "Cannot reach " +
        s +
        " from " +
        (await page.evaluate(() =>
          document.activeElement.outerHTML.slice(0, 100),
        )),
    );
  }
  const type = (t) => page.keyboard.type(t);
  await tab("#add");
  await press("Enter");
  await tab("#name");
  await type("Aurora Mint");
  await tab("#kind");
  await press("Enter");
  await l("#kind[open]").waitFor();
  await press("Home");
  await press("ArrowDown");
  await press("Enter");
  await tab("#quantity");
  await type("5");
  await tab("#save");
  await press("Enter");
  await press("Shift+Tab");
  await press("Shift+Tab");
  await press("Shift+Tab");
  await tab("#search");
  await type("Aurora Mint");
  await totals(1, 5, 1);
  await tab(".row c2-button");
  await press("Enter");
  await tab("#withdraw");
  await press("Enter");
  await tab("#quantity");
  await type("2");
  await tab("#save");
  await press("Enter");
  await page.reload();
  await tab("#search");
  await type("Aurora Mint");
  await totals(1, 3, 1);
  assert.match(await l(".row").textContent(), /Herbs3Low/);
  console.log("S5 pass keyboard, visible outlines, 375x812, persistence");
}
async function measure() {
  const loads = [],
    searches = [];
  for (let i = 0; i < 25; i++) {
    const p = await browser.newPage();
    await p.goto(url);
    const [load, search] = await p.evaluate(async () => {
      const frame = () =>
        new Promise((r) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => r(performance.now())),
          ),
        );
      if (document.querySelectorAll(".row").length !== 48)
        throw Error("Missing rows");
      const load = await frame();
      const input = document
        .querySelector("#search")
        .shadowRoot.querySelector("input");
      const start = performance.now();
      input.value = "tomato";
      input.dispatchEvent(
        new Event("input", { bubbles: true, composed: true }),
      );
      const end = await frame();
      if (document.querySelectorAll(".row").length !== 3)
        throw Error("Missing tomatoes");
      return [load, end - start];
    });
    loads.push(load);
    searches.push(search);
    await p.close();
  }
  const p95 = (a) => [...a].sort((a, b) => a - b)[23];
  console.log(
    JSON.stringify({
      loads,
      searches,
      initialLoadP95Ms: p95(loads),
      interactionP95Ms: p95(searches),
    }),
  );
}
try {
  if (process.argv[2] === "measure") await measure();
  else {
    let failed = false;
    for (const run of [desktop, mobile])
      try {
        await run();
      } catch (e) {
        console.error(e);
        failed = true;
      } finally {
        await page.screenshot({ path: "test-results/" + run.name + ".png" });
      }
    if (failed) process.exitCode = 1;
  }
} finally {
  await browser.close();
  await server.close();
}
