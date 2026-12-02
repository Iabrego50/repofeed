const { chromium } = require('playwright');

const url = 'https://repofeed-nc4ylfcjh-isaacjamesabrego-gmailcoms-projects.vercel.app/share/fab2f205c1324f81ba46b696bfbabb0d?view=feed&_vercel_share=j973PUdkdUEw6naTvxackBvUmvyLhqcS';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  
  // Add console listener
  page.on('console', msg => {
    if (msg.text().includes('FEED_DEBUG') || msg.text().includes('canExport') || msg.text().includes('feedOnly')) {
      console.log(`🔍 ${msg.text()}`);
    }
  });
  
  // Inject debug script
  await page.addInitScript(() => {
    window._originalFetch = window.fetch;
    window.fetch = function(...args) {
      const url = args[0];
      if (typeof url === 'string' && url.includes('share_channel_reels')) {
        console.log('FEED_DEBUG: Fetching share_channel_reels');
      }
      return window._originalFetch.apply(this, args);
    };
  });
  
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  
  // Check URL and query params
  const currentUrl = page.url();
  console.log(`\nCurrent URL: ${currentUrl}`);
  console.log(`Has ?view=feed: ${currentUrl.includes('?view=feed') || currentUrl.includes('&view=feed')}`);
  
  // Inject code to check React state
  const debugInfo = await page.evaluate(() => {
    // Try to find React Fiber
    const root = document.querySelector('#root');
    if (!root) return { error: 'No root element' };
    
    // Check if any button with "PowerPoint" or "Generate" exists
    const buttons = Array.from(document.querySelectorAll('button'));
    const pptButtons = buttons.filter(b => 
      b.textContent.includes('PowerPoint') || 
      b.textContent.includes('Generate') ||
      b.textContent.includes('PPT')
    );
    
    return {
      totalButtons: buttons.length,
      pptButtons: pptButtons.map(b => ({
        text: b.textContent,
        visible: b.offsetParent !== null,
        className: b.className
      })),
      hasEvidenceBtn: buttons.some(b => b.textContent.includes('Evidence')),
      hasAddToPPT: buttons.some(b => b.textContent.includes('Add to PPT'))
    };
  });
  
  console.log('\nDebug Info:', JSON.stringify(debugInfo, null, 2));
  
  await browser.close();
})().catch(console.error);
