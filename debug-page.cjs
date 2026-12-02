const { chromium } = require('playwright');

const url = 'https://repofeed-nc4ylfcjh-isaacjamesabrego-gmailcoms-projects.vercel.app/share/fab2f205c1324f81ba46b696bfbabb0d?view=feed&_vercel_share=j973PUdkdUEw6naTvxackBvUmvyLhqcS';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  
  // Check what buttons exist
  const allButtons = await page.locator('button').all();
  console.log(`Total buttons found: ${allButtons.length}`);
  
  for (let i = 0; i < Math.min(allButtons.length, 20); i++) {
    const text = await allButtons[i].textContent();
    const ariaLabel = await allButtons[i].getAttribute('aria-label');
    console.log(`Button ${i}: text="${text?.trim()}" aria-label="${ariaLabel}"`);
  }
  
  // Check for Presentation icon
  const presentationIcons = await page.locator('svg').all();
  console.log(`\nTotal SVG elements: ${presentationIcons.length}`);
  
  // Check header structure
  const header = page.locator('.absolute.inset-x-0.top-0').first();
  const headerHTML = await header.innerHTML().catch(() => 'Header not found');
  console.log(`\nHeader HTML length: ${headerHTML.length}`);
  
  await browser.close();
})().catch(console.error);
