import { expect } from "@playwright/test";
export const button = (p, name) =>
  p.getByRole("button", { name, exact: typeof name === "string" }).first();
export const click = (p, name) => button(p, name).click();
export const search = (p) => p.locator("c2-search-field input").first();
export async function login(p, role = "curator", url = "/") {
  if (url) await p.goto(url);
  await p
    .locator("c2-text-field input")
    .first()
    .fill(role + "@example.test");
  await p.locator("c2-password-field input").fill("FolioDemo!42");
  await click(p, "Sign in");
  await expect(p.locator("header").first()).toBeVisible();
}
export async function studio(p, title = "Tide") {
  await click(p, "Exhibitions");
  await click(p, "Open " + title);
  await expect(p.locator("h1")).toHaveText(title);
}
export async function wizard(p) {
  await click(p, "Create");
  await p.locator("#title input").fill("Contours");
  await p.locator("#starts input").fill("2027-01-01");
  await p.locator("#ends input").fill("2027-02-01");
  await click(p, "Continue");
  await p.getByText("Gallery A", { exact: true }).click();
  await click(p, "Review");
}
export async function select(p) {
  for (let i = 4; i < 7; i++)
    await p.locator(".record c2-checkbox").nth(i).click();
}
