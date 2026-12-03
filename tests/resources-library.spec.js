import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const data = JSON.parse(
  await readFile(new URL("../data/resources.json", import.meta.url)),
);
const phone = data.resources.find(
  (r) => r.id === "smartcomm-uc-mobile-quick-start",
);
test.use({ channel: "chromium" });
for (const width of [1280, 320]) {
  test(`Resources categories, cross-category search and original phone PDF work at ${width}px`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("./#/resources");
    const training = page.getByRole("tab", { name: "Training", exact: true });
    const quick = page.getByRole("tab", { name: "Quick Guides", exact: true });
    const forms = page.getByRole("tab", {
      name: "Forms & Documents",
      exact: true,
    });
    await expect(training).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText([
      "FOX AUTOMOTIVE SALES PLAYBOOK",
      "FOX TEAM AI TRAINING",
    ]);
    await expect(
      page.getByRole("link", { name: "Read Quick Guide", exact: true }),
    ).toHaveCount(10);
    await expect(
      page.getByRole("link", { name: "View Full Training", exact: true }),
    ).toHaveCount(10);
    await expect(
      page.getByRole("link", { name: "View Training", exact: true }),
    ).toHaveCount(2);
    await quick.click();
    await expect(quick).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText([
      "Phone System",
    ]);
    await expect(page.locator(".resource-list article")).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: "Read Quick Guide", exact: true }),
    ).toHaveCount(0);
    const link = page.getByRole("link", {
      name: "View Quick Guide",
      exact: true,
    });
    await expect(link).toHaveAttribute("href", phone.file);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener");
    const popupPromise = page.waitForEvent("popup");
    await link.click();
    const tab = await popupPromise;
    const url = new URL(phone.file, page.url().split("#")[0]).href;
    await expect.poll(() => tab.url()).toBe(url);
    const response = await page.request.get(url);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    expect(
      createHash("sha256")
        .update(await response.body())
        .digest("hex"),
    ).toBe("4bb7379f4e51cf8941094f43a4485cceb1bc6fd778f754174d2be488b168ae25");
    await tab.close();
    const downloading = page.waitForEvent("download");
    await page.evaluate((url) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = "SmartComm_UC_Mobile_Quick_Start_Guide.pdf";
      document.body.append(a);
      a.click();
      a.remove();
    }, url);
    const download = await downloading,
      destination = testInfo.outputPath(
        "SmartComm_UC_Mobile_Quick_Start_Guide.pdf",
      );
    await download.saveAs(destination);
    expect(
      createHash("sha256")
        .update(await readFile(destination))
        .digest("hex"),
    ).toBe("4bb7379f4e51cf8941094f43a4485cceb1bc6fd778f754174d2be488b168ae25");
    await forms.click();
    await expect(
      page.getByText("Forms and documents will be added soon.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator(".resource-list article")).toHaveCount(0);
    await training.focus();
    await page.keyboard.press("ArrowRight");
    await expect(quick).toBeFocused();
    await expect(quick).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("End");
    await expect(forms).toBeFocused();
    await page.keyboard.press("Home");
    await expect(training).toBeFocused();
    expect(
      await training.evaluate((el) => getComputedStyle(el).outlineStyle),
    ).not.toBe("none");
    await forms.click();
    const search = page.getByRole("searchbox", {
      name: "Search resources",
      exact: true,
    });
    await search.fill("calls");
    await expect(page.locator(".resource-category-label")).toContainText([
      "Training",
      "Quick Guides",
    ]);
    await search.fill("Poly");
    await expect(page.locator(".resource-list article")).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: phone.title, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".resource-category-label")).toHaveText(
      "Quick Guides",
    );
    await search.fill("AI");
    await expect(page.locator(".resource-list article")).toHaveCount(2);
    await search.fill("unmatched-zzzz");
    await expect(
      page.getByText(/No resources match your search/),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Clear search", exact: true })
      .click();
    await expect(search).toBeFocused();
    await expect(forms).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByText("Forms and documents will be added soon.", {
        exact: true,
      }),
    ).toBeVisible();
    await search.fill("inbound");
    await page
      .getByRole("link", {
        name: "Inbound Sales Calls — Ask. Listen. Adjust. Appoint.",
        exact: true,
      })
      .click();
    await expect(page.locator(".resource-document h1")).toHaveText(
      "Inbound Sales Calls",
    );
    await page.goBack();
    await expect(search).toHaveValue("inbound");
    await expect(page.locator(".resource-list article")).toHaveCount(1);
    await training.click();
    await expect(search).toHaveValue("");
    await expect(page.locator(".resource-list article")).toHaveCount(13);
    for (const tab of [training, quick, forms]) {
      await tab.click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
    }
    await page.screenshot({
      path: testInfo.outputPath(`resources-forms-${width}.png`),
      fullPage: true,
    });
    await quick.click();
    await page.screenshot({
      path: testInfo.outputPath(`resources-quick-${width}.png`),
      fullPage: true,
    });
    await training.click();
    await page.screenshot({
      path: testInfo.outputPath(`resources-training-${width}.png`),
      fullPage: true,
    });
  });
}

test("Resources supports future department groups from data and hides drafts", async ({
  page,
}) => {
  const next = structuredClone(data);
  next.groups.push({
    id: "body-shop-test",
    name: "Body Shop Test",
    category: "forms-documents",
  });
  next.resources.push({
    id: "form-test-fixture",
    title: "Test form fixture",
    heading: "Test form fixture",
    category: "forms-documents",
    group: "body-shop-test",
    description: "Test-only future form.",
    type: "page",
    published: true,
    content: [{ type: "paragraph", text: "Test-only document content." }],
  });
  next.resources.push({
    ...next.resources.at(-1),
    id: "draft-test-fixture",
    title: "Hidden test draft",
    published: false,
  });
  await page.route("**/data/resources.json", (route) =>
    route.fulfill({ json: next }),
  );
  await page.goto("./#/resources?category=forms-documents");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Body Shop Test",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Hidden test draft", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Test form fixture", exact: true })
    .click();
  await expect(page.locator(".resource-document")).toContainText(
    "Test-only document content.",
  );
});

test("Resources tabs, forms and global-search states pass accessibility checks", async ({
  page,
}) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  await page.goto("./#/resources");
  for (const name of ["Training", "Quick Guides", "Forms & Documents"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
  }
  await page
    .getByRole("searchbox", { name: "Search resources", exact: true })
    .fill("calls");
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
});
