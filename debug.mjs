import puppeteer from 'puppeteer';

(async () => {
  try {
    const browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();
    
    // Log all errors
    page.on('pageerror', err => {
      console.log('--- PAGE ERROR ---');
      console.log(err.message);
    });
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('--- CONSOLE ERROR ---');
        console.log(msg.text());
      }
    });

    console.log('Navigating to local dev server...');
    await page.goto('http://localhost:3000');
    
    console.log('Waiting for network...');
    await new Promise(r => setTimeout(r, 2000));

    // Try to login if inputs exist
    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      console.log('Filling form...');
      await page.type('input[type="email"]', 'jason.munoz@hqecolombia.com');
      await page.type('input[type="password"]', '12345678');
      
      console.log('Clicking submit...');
      await page.click('button[type="submit"]');
      
      console.log('Waiting after submit (5s)...');
      await new Promise(r => setTimeout(r, 5000));
    } else {
      console.log('No email input found. Are we already logged in?');
      await new Promise(r => setTimeout(r, 5000));
    }
    
    await browser.close();
    console.log('Done.');
  } catch (err) {
    console.error('Script Failed:', err);
  }
})();
