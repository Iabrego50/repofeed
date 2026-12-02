const { chromium } = require('playwright');

const url = 'https://repofeed-nc4ylfcjh-isaacjamesabrego-gmailcoms-projects.vercel.app/share/fab2f205c1324f81ba46b696bfbabb0d?view=feed&_vercel_share=j973PUdkdUEw6naTvxackBvUmvyLhqcS';

(async () => {
  const browser = await chromium.launch({ headless: true });
  
  // Mobile viewport
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  
  console.log('Opening stakeholder feed...');
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  
  // Check for Generate PPT button
  const generateBtn = page.locator('button:has-text("Generate PowerPoint")');
  const generateCount = await generateBtn.count();
  console.log(`Found ${generateCount} Generate PPT button(s)`);
  
  if (generateCount > 0) {
    console.log('✅ Generate PPT is visible');
  } else {
    console.log('⚠️  Generate PPT NOT FOUND');
  }
  
  // Click Evidence button
  console.log('Opening Evidence sheet...');
  const evidenceBtn = page.locator('button[aria-label="View evidence"]').first();
  const evidenceCount = await evidenceBtn.count();
  console.log(`Found ${evidenceCount} Evidence button(s)`);
  
  if (evidenceCount > 0) {
    await evidenceBtn.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/stakeholder-mobile-evidence-open.png',
      fullPage: false
    });
    console.log('✅ Evidence screenshot saved');
    
    // Close Evidence
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  } else {
    console.log('⚠️  Evidence button not found');
  }
  
  // Try clicking Generate PPT if it exists
  if (generateCount > 0) {
    console.log('Opening Generate PPT...');
    await generateBtn.first().click();
    await page.waitForTimeout(2500);
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/stakeholder-mobile-generate-open.png',
      fullPage: false
    });
    console.log('✅ Generate PPT screenshot saved');
  }
  
  await browser.close();
  console.log('Done!');
})().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
