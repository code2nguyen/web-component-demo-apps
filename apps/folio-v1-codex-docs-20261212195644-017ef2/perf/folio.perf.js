import { test, expect } from "@playwright/test";
import { login, click, studio, select, search, button } from "../e2e/flows.js";
import {
  preparePerf,
  measureLoad,
  measureInteraction,
  measureDuringLoad,
  measureAnimation,
  measureScroll,
} from "./helpers.js";

test.beforeEach(async ({ page }) => {
  await preparePerf(page);
  await login(page);
  await page.locator("#row1").waitFor();
});
const options = { samples: 15, warmup: 1, settleMs: 300 };
const during = { samples: 8, warmup: 1, settleMs: 300 };
test("P1 load", async ({ page }, info) => {
  await measureLoad(page, info, "P1", "/", {
    until: { selector: "#row1" },
    samples: 3,
  });
});
test("P2 filter", async ({ page: p }, info) => {
  await measureInteraction(p, info, "P2", {
    ...options,
    reset: async () => {
      await search(p).fill("");
      await p.locator("#row20").waitFor();
    },
    action: () => search(p).fill("cafe"),
    until: { selector: "p[role=status]", text: "2 objects" },
  });
});
test("P3 value order", async ({ page: p }, info) => {
  await measureInteraction(p, info, "P3", {
    ...options,
    reset: async () => {
      await click(p, "Clear filters");
      await p.locator("#row1").waitFor();
    },
    action: () => click(p, /Value/),
    until: { selector: "#row101", visible: true },
  });
});
test("P4 P8 drawer", async ({ page: p }, info) => {
  const open = {
    action: () => p.locator("#row1 button").click(),
    reset: async (i) => {
      if (i || (await p.locator(".drawer").count())) {
        await p.keyboard.press("Escape");
        await p.locator(".drawer").waitFor({ state: "detached" });
      }
    },
  };
  await measureInteraction(p, info, "P4", {
    ...options,
    ...open,
    until: { selector: ".drawer h2", text: "Café Bleu" },
  });
  await measureAnimation(p, info, "P8", { ...open, samples: 20 });
});
test("P5 type", async ({ page: p }, info) => {
  await click(p, "Create");
  await measureInteraction(p, info, "P5", {
    ...options,
    reset: () => p.locator("#title input").fill(""),
    action: () => p.keyboard.press("a"),
    until: { selector: "#title[data-filled=true]", visible: true },
  });
});
test("P6 navigate", async ({ page: p }, info) => {
  await measureDuringLoad(p, info, "P6", {
    ...during,
    reset: () => click(p, "Overview"),
    action: () => click(p, /Submitted/),
    until: { selector: ".cards section", minCount: 1 },
  });
});
test("P7 refresh", async ({ page: p }, info) => {
  await studio(p);
  const id = new URL(p.url()).searchParams.get("id");
  await measureDuringLoad(p, info, "P7", {
    ...during,
    reset: async (i) => {
      const { version } = await (
        await p.request.get("/api/show?id=" + id)
      ).json();
      expect(
        (
          await p.request.post("/api/notes", {
            data: { version, id, notes: "New note " + i },
          })
        ).status(),
      ).toBe(200);
    },
    action: () => click(p, "Refresh"),
    until: {
      selector: ".studio c2-textarea",
      attribute: "data-revision",
      changed: true,
    },
  });
});
test("P9 scroll", async ({ page: p }, info) => {
  await studio(p, "Panorama");
  await measureScroll(p, info, "P9", ".viewport");
});
test("P10 placement", async ({ page: p }, info) => {
  async function undoPlacement() {
    const refreshed = p.waitForResponse("**/api/shows");
    await click(p, "Undo");
    await expect(p.locator("c2-toast")).toContainText("4 objects");
    await expect(button(p, "Undo")).toHaveCount(0);
    expect((await refreshed).ok()).toBe(true);
  }
  await measureInteraction(p, info, "P10", {
    ...options,
    reset: async (i) => {
      if (i) await undoPlacement();
      await select(p);
    },
    action: () => click(p, "Add to room"),
    until: { selector: "c2-toast", text: "7 objects" },
  });
  await undoPlacement();
});
test("P11 P12 commands", async ({ page: p }, info) => {
  await measureInteraction(p, info, "P11", {
    ...options,
    reset: async (i) => {
      if (i) {
        await p.keyboard.press("Escape");
        await p.locator("c2-modal").waitFor({ state: "detached" });
      }
    },
    action: () => p.keyboard.press("Control+k"),
    until: { selector: "c2-modal c2-command:focus-within", visible: true },
  });
  await measureInteraction(p, info, "P12", {
    ...options,
    reset: () => p.locator("c2-modal input").fill("F-00000"),
    action: () => p.keyboard.press("1"),
    until: { selector: "c2-modal c2-command-item", text: "F-000001" },
  });
});
