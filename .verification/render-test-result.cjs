const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("../fe/node_modules/@playwright/test");

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function main() {
  const [, , title, inputPath, outputPath] = process.argv;

  if (!title || !inputPath || !outputPath) {
    throw new Error("Usage: node render-test-result.cjs <title> <input-log> <output-png>");
  }

  const fullLog = fs.readFileSync(inputPath, "utf8");
  const log = fullLog.trimEnd().split(/\r?\n/).slice(-16).join("\n");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <style>
          body { margin: 0; padding: 34px; background: #eef2f6; color: #182230; font: 16px/1.5 Segoe UI, Arial, sans-serif; }
          main { max-width: 1372px; margin: 0 auto; padding: 28px; border-radius: 14px; background: #fff; box-shadow: 0 16px 44px #17324d1a; }
          h1 { margin: 0 0 20px; font-size: 25px; }
          pre { overflow-wrap: anywhere; white-space: pre-wrap; margin: 0; padding: 22px; border-radius: 9px; background: #111827; color: #e5edf6; font: 14px/1.5 Consolas, monospace; }
        </style>
      </head>
      <body><main><h1>${escapeHtml(title)}</h1><pre>${escapeHtml(log)}</pre></main></body>
      </html>`);
    await page.screenshot({ path: outputPath, fullPage: true });
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
