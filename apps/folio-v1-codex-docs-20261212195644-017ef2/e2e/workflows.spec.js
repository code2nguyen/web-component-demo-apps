import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import AxeBuilder from "@axe-core/playwright";
import {
  button,
  click,
  search,
  login,
  studio,
  wizard,
  select,
} from "./flows.js";
import {
  expireSession,
  countRequests,
  delayResponses,
  holdResponses,
  failResponses,
  outOfOrder,
  watchErrors,
} from "./chaos.js";
const pg = createRequire(new URL("../web/package.json", import.meta.url))("pg");
const grid = "**/api/objects?*";
const text = (p, t) =>
  expect(p.getByText(t, { exact: true }).first()).toBeVisible();
const fit = async (p) =>
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(5000);
  const client = new pg.Client({
    host: "127.0.0.1",
    user: "postgres",
    port: 55439,
    password: readFileSync("node_modules/.folio/db", "utf8"),
    database: "postgres",
  });
  await client.connect();
  await client.query(
    "update gallery.shows set rooms=$1, notes='', status='Draft',reason='',version=1 where title='Tide'",
    [
      JSON.stringify({
        "Gallery A": [1, 2, 3, 4].map((id) => ({ id, label: "" })),
        "Gallery B": [],
      }),
    ],
  );
  await client.query(
    "update gallery.shows set status='Submitted' where title='Study 26'",
  );
  await client.end();
});
test("S1 private deep link and revoked session", async ({ page: p }) => {
  await p.goto("/?object=1");
  expect((await p.request.get("/api/object?id=1")).status()).toBe(401);
  await p.locator("c2-text-field input").fill("viewer@example.test");
  await p.locator("c2-password-field input").fill("incorrect");
  await p.locator("c2-password-field button").first().click();
  await click(p, "Sign in");
  await text(p, "Incorrect email or password.");
  await login(p, "viewer", null);
  await text(p, "Café Bleu");
  const cookies = await p.context().cookies();
  await p.keyboard.press("Escape");
  await click(p, "Sign out");
  await expect(p.locator("header")).toHaveCount(0);
  await p.context().addCookies(cookies);
  expect((await p.request.get("/api/me")).status()).toBe(401);
});
test("S2 permissions and approval", async ({ page: p }) => {
  for (const [role, path, name] of [
    ["viewer", "create", "Create"],
    ["curator", "approve", "Approve"],
  ]) {
    await login(p, role);
    await expect(button(p, name)).toHaveCount(0);
    expect((await p.request.post("/api/" + path, { data: {} })).status()).toBe(
      403,
    );
    await click(p, "Sign out");
  }
  expect(
    (await p.request.get("http://127.0.0.1:3417/objects?limit=1")).ok(),
  ).toBeFalsy();
  await login(p, "director");
  await studio(p, "Study 26");
  await click(p, "Approve");
  await text(p, /Approved · Version/);
  await p.reload();
  await text(p, /Approved · Version/);
});
test("S3 viewer invitation and reset", async ({ page: p }) => {
  const address = "guest" + Date.now() + "@example.test";
  await login(p, "director");
  await click(p, "Team");
  await p.locator("c2-text-field input").fill(address);
  await click(p, "Send invitation");
  await text(p, "Invitation sent");
  await click(p, "Sign out");
  let cookies;
  for (let i = 0; i < 2; i++) {
    if (i) {
      cookies = await p.context().cookies();
      await p.context().clearCookies();
      await p.goto("/");
      await click(p, "Forgot password?");
      await p.locator("c2-text-field input").fill(address);
      await click(p, "Send reset link");
      await text(p, /Check your inbox/);
    }
    const inbox = "http://127.0.0.1:8126/api/v1/";
    const mail = (
      await (await p.request.get(inbox + "messages")).json()
    ).messages.find((m) => m.To[0].Address === address);
    const link = (
      await (await p.request.get(inbox + "message/" + mail.ID)).json()
    ).Text.match(/http\S+/)[0];
    await p.goto(link);
    const password = "Welcome!578" + i;
    await p.locator("c2-password-field input").fill(password);
    await click(p, "Save password");
    await text(p, /Password saved/);
    expect(
      (
        await p.request.post("/api/reset", {
          data: { token: new URL(link).searchParams.get("token"), password },
        })
      ).ok(),
    ).toBeFalsy();
    if (i) {
      await p.context().addCookies(cookies);
      expect((await p.request.get("/api/me")).status()).toBe(401);
    }
    await p.locator("c2-text-field input").fill(address);
    await p.locator("c2-password-field input").fill(password);
    await click(p, "Sign in");
    await text(p, "viewer");
  }
});
async function lender(p) {
  await p.locator("c2-select").first().click();
  await p.locator("c2-select input").first().fill("L-001");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  await expect(p).toHaveURL(/lender=1/);
}
test("S4 lender and stable sort", async ({ page: p }) => {
  await login(p);
  await search(p).fill("cafe");
  await text(p, "2 objects");
  await text(p, "Café Noir");
  await lender(p);
  await click(p, /Value/);
  await text(p, "1 objects");
  await p.reload();
  await search(p).fill("");
  await text(p, "167 objects");
  await expect(p).toHaveURL(/sort=desc/);
});
test("S5 provenance and focus", async ({ page: p }) => {
  await login(p);
  await click(p, "F-000003");
  await text(p, "Maker · —");
  await click(p, "More events");
  await text(p, /UTC · Record 140/);
  await p.keyboard.press("Escape");
  await expect(p.locator("#row3 button")).toBeFocused();
});
test("S6 validate and review", async ({ page: p }) => {
  await login(p);
  await click(p, "Create");
  await click(p, "Continue");
  await text(p, /Enter a title/);
  await p.locator("#title input").fill("Frames");
  await p.locator("#starts input").fill("2027-07-01");
  await p.locator("#ends input").fill("2027-01-01");
  await click(p, "Continue");
  await click(p, /End must/);
  await p.locator("#ends input").fill("2027-08-01");
  await click(p, "Continue");
  for (const r of ["Gallery A", "Gallery B"]) await p.getByText(r).click();
  await click(p, "Review");
  await click(p, "Back");
  await click(p, "Back");
  await p.locator("textarea").fill("Revised");
  await click(p, "Continue");
  await click(p, "Review");
  await click(p, "Create draft");
  await expect(p.locator("h1")).toHaveText("Frames");
  await p.reload();
  await expect(p.locator("textarea")).toHaveValue("Revised");
});
test("S7 bulk undo and duplicate prevention", async ({ page: p }) => {
  await login(p);
  for (let i = 0; i < 3; i++) {
    await select(p);
    await click(p, "Add to room");
    await text(p, "Tide · 7 objects");
    if (!i) {
      await click(p, "Undo");
      await text(p, "Tide · 4 objects");
      await expect(button(p, "Undo")).toHaveCount(0);
      await p.reload();
    }
  }
  await studio(p);
  await text(p, "Gallery A · 7");
});
test("S8 arrange and virtualize", async ({ page: p }) => {
  await login(p);
  await studio(p);
  await p.locator("#item3").dragTo(p.locator("#item0"));
  await expect(p.locator("#item0")).toContainText("F-000004");
  await p.locator("#item0 c2-button").last().press("Enter");
  await expect(p.locator("#item1")).toContainText("F-000004");
  await p.reload();
  await expect(p.locator("#item1")).toContainText("F-000004");
  await studio(p, "Panorama");
  await p
    .locator(".viewport")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  await text(p, /F-000500/);
  expect(await p.locator(".piece").count()).toBeLessThan(100);
});
test("S9 overview and drilldown", async ({ page: p }) => {
  await login(p, "viewer");
  await click(p, "Overview");
  await button(p, /Submitted/).press("Enter");
  await expect(p.locator(".cards section")).toHaveCount(5);
  await p.goBack();
  await text(p, "Exhibitions by status");
});
test("S10 commands", async ({ page: p }) => {
  await login(p, "viewer");
  await p.keyboard.press("Control+k");
  await p.locator("c2-modal input").fill("Create");
  await text(p, /No match/);
  await p.keyboard.press("Escape");
  await click(p, /Search/);
  await p.locator("c2-modal input").fill("F-000001");
  await p.locator("c2-modal c2-command-item").click();
  await text(p, /Provenance/);
});
test("S11 recover catalog and axe", async ({ page: p }) => {
  await delayResponses(p, grid, 450);
  await login(p);
  await expect(p.locator(".grid > .placeholder").first()).toBeVisible();
  await search(p).fill("zzzzzzz");
  await text(p, "No objects found");
  await click(p, "Clear filters");
  await text(p, "Café Bleu");
  await failResponses(p, grid);
  await click(p, /next/i);
  await click(p, "Retry");
  await text(p, "F-000021");
  await fit(p);
  const violations = (
    await new AxeBuilder({ page: p }).analyze()
  ).violations.filter((v) => ["serious", "critical"].includes(v.impact));
  expect(violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
});
for (const id of ["S12", "E4", "E11"])
  test(id + " concurrent notes", async ({ page: p, browser }) => {
    test.setTimeout(45000);
    const other = await browser.newPage({ baseURL: "http://127.0.0.1:4173" });
    try {
      for (const page of [p, other]) {
        await login(page);
        await studio(page);
        await page.locator("textarea").fill(page === p ? "Mine" : "Theirs");
      }
      await click(other, "Save notes");
      await text(other, /Version 2/);
      if (id !== "E11")
        await expect(p.getByText("New version available")).toBeVisible({
          timeout: 15000,
        });
      await expect(p.locator("textarea")).toHaveValue("Mine");
      const response = p.waitForResponse("**/api/notes");
      await click(p, "Save notes");
      expect((await response).status()).toBe(409);
      await click(p, "Accept server copy");
      await expect(p.locator("textarea")).toHaveValue("Theirs");
    } finally {
      await other.close();
    }
  });
test("S13 submit and return", async ({ page: p }) => {
  await login(p);
  await studio(p);
  await click(p, "Edit");
  await p.locator("c2-text-field input").fill("Light");
  await click(p, "Save label");
  await text(p, /Light/);
  await click(p, "Submit for approval");
  await text(p, /Submitted · Version/);
  await click(p, "Sign out");
  await login(p, "director");
  await studio(p);
  await click(p, "Return to draft");
  await text(p, /A reason/);
  await p.locator("c2-text-field input").fill("Lighting review");
  await click(p, "Return to draft");
  await text(p, /Returned/);
  await click(p, "Sign out");
  await login(p);
  await studio(p);
  await text(p, /Lighting review/);
  await text(p, /Light$/);
});
test("E1 latest search", async ({ page: p }) => {
  await login(p);
  await outOfOrder(p, grid);
  await search(p).fill("cafe");
  await search(p).fill("F-000001");
  await text(p, "1 objects");
  await text(p, "Café Bleu");
});
test("E2 churn", async ({ page: p }) => {
  await login(p);
  await lender(p);
  await click(p, /Value/);
  await click(p, /next/i);
  await click(p, "Clear filters");
  await text(p, "100,000 objects");
});
test("E3 switch during load", async ({ page: p }) => {
  const gate = await holdResponses(p, grid);
  await login(p);
  const errors = watchErrors(p);
  await click(p, "Overview");
  await click(p, "Catalog");
  gate.release();
  await text(p, "Café Bleu");
  expect(errors.errors || errors).toEqual([]);
});
for (const id of ["E5", "E7", "E12"])
  test(id + " wizard recovery", async ({ page: p }) => {
    await login(p);
    await wizard(p);
    const writes = countRequests(p, "**/api/create", "POST");
    if (id === "E7") await failResponses(p, "**/api/create");
    if (id === "E12") await expireSession(p.context());
    if (id === "E5") {
      await button(p, "Create draft").dblclick();
      await p.keyboard.press("Enter");
    } else {
      await click(p, "Create draft");
      if (id === "E12") await login(p, "curator", null);
      else await expect(p.locator(".error")).toBeVisible();
      await text(p, "Contours");
      await click(p, "Create draft");
    }
    await text(p, "Save notes");
    expect(writes.count).toBe(id === "E5" ? 1 : 2);
  });
test("E6 skeleton", async ({ page: p }) => {
  await delayResponses(p, grid, 3000);
  await login(p);
  await search(p).focus();
  await expect(p.locator(".grid > .placeholder")).toHaveCount(20);
  await text(p, "Café Bleu");
  await expect(search(p)).toBeFocused();
});
test("E8 history", async ({ page: p }) => {
  await login(p);
  await search(p).fill("cafe");
  await click(p, /Value/);
  await click(p, "F-000001");
  await p.goBack();
  await expect(p.locator("c2-modal")).toHaveCount(0);
  await p.goForward();
  await p.reload();
  await text(p, /Provenance/);
});
test("E9 boundaries", async ({ page: p }) => {
  await login(p);
  await search(p).fill("zzzzz");
  await text(p, "No objects found");
  await search(p).fill("F-000001");
  await text(p, "1 objects");
  await click(p, "Clear filters");
  await click(p, /last/i);
  await text(p, "F-100000");
  await expect(button(p, /next/i)).toBeDisabled();
});
test("E10 resize", async ({ page: p }) => {
  await login(p);
  await click(p, "F-000003");
  await text(p, /Provenance/);
  for (const width of [375, 740]) {
    await p.setViewportSize({ width, height: 740 });
    await fit(p);
  }
});
