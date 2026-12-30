import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";
import { serve } from "../scripts/serve.mjs";

async function openSite(t, path, width) {
  const { url, stop } = await serve(0);
  t.after(stop);
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({
    locale: "en-US",
    colorScheme: "dark",
    viewport: { width, height: 844 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    if (new URL(route.request().url()).origin === url) return route.continue();
    errors.push("Unexpected external request");
    return route.abort();
  });
  await page.goto(url + path, { waitUntil: "networkidle" });
  return { page, url, errors };
}

test("the static demo completes without a wallet or external RPC", async (t) => {
  const { page, errors } = await openSite(t, "/demo", 390);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const see = (label) => page.getByText(label, { exact: true }).first().waitFor();

  assert(await button("Execute Delegation").isDisabled());
  await button("Toggle color theme").click();
  await page.waitForSelector("html.light");
  await page.locator("#message").fill("Hello 你好 ERC-8010");
  await button("Sign Message").click();
  await button("Sign Auth & Wrap").click();
  await see("Wrapped ✓");
  assert(await button("Execute Delegation").isDisabled());
  await button("Verify Off-Chain").click();
  await see("Signature verified via ERC-8010");
  assert(await button("Verify with ECDSA Recovery").isDisabled());
  await button("Execute Delegation").click();
  await see("Signature still valid!");
  await button("Verify with ECDSA Recovery").click();
  await see("Demo Complete!");
  // A scrollable table can hide the last result without overflowing the page.
  const checkComparison = async () => {
    const last = page.getByText(/^ERC-1271 \(/).filter({ visible: true });
    const box = await last.boundingBox();
    assert(box && box.x >= 0 && box.x + box.width <= page.viewportSize().width);
    assert(
      await last.evaluate((element) => {
        for (let node = element; node; node = node.parentElement) {
          if (node.scrollWidth > node.clientWidth + 1 && node.clientWidth) return false;
        }
        return true;
      }),
      "All three results should fit without horizontal scrolling",
    );
  };
  await checkComparison();
  await page.getByRole("button", { name: /Switch language/ }).click();
  await see("演示完成！");
  await checkComparison();
  await page.setViewportSize({ width: 1024, height: 768 });
  assert.equal(await page.getByRole("columnheader").count(), 4);
  await checkComparison();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await button("重新开始").click();
  assert(await button("签署消息").isEnabled());
  assert(await button("执行委托").isDisabled());
  await page.reload();
  await page.waitForSelector("html[lang=zh]");
  assert.deepEqual(errors, []);
});

test("the home and explanation pages preserve navigation, dividers and accordion behavior", async (t) => {
  const { page, url, errors } = await openSite(t, "/", 375);
  const divider = await page.getByRole("separator").first().boundingBox();
  assert.equal(divider.height, 1);
  assert(divider.width > 300);
  await page.getByRole("link", { name: "How It Works", exact: true }).first().click();
  await page.waitForURL(url + "/explain");
  const trigger = page.getByRole("button", { name: /EIP-7702/ });
  const content = page.getByText(/EIP-7702 adds a new transaction type/);
  await trigger.click();
  await content.waitFor({ state: "visible" });
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  await trigger.click();
  await content.waitFor({ state: "hidden" });
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  assert.deepEqual(errors, []);
});
