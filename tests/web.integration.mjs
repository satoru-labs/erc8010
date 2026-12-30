import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";
import { serve } from "../scripts/serve.mjs";

test("the static demo completes without a wallet or external RPC", async (t) => {
  const { url, stop } = await serve(0);
  t.after(stop);
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({
    locale: "en-US",
    colorScheme: "dark",
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    if (new URL(route.request().url()).origin === url) return route.continue();
    errors.push("Unexpected external request");
    return route.abort();
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const see = (label) => page.getByText(label, { exact: true }).first().waitFor();

  await page.goto(url + "/demo", { waitUntil: "networkidle" });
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
  await page.getByRole("button", { name: /Switch language/ }).click();
  await see("演示完成！");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await button("重新开始").click();
  assert(await button("签署消息").isEnabled());
  assert(await button("执行委托").isDisabled());
  await page.reload();
  await page.waitForSelector("html[lang=zh]");
  assert.deepEqual(errors, []);
});
