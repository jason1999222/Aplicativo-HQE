import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  page.on('pageerror', err => console.log('PAGE ERROR:', err));
  page.on('console', msg => console.log('CONSOLE:', msg.text()));
  
  try {
    await page.goto('http://localhost:4173');
    await page.waitForSelector('input[type="email"]');
    await page.type('input[type="email"]', 'jason.munoz@hqecolombia.com');
    await page.type('input[type="password"]', '12345678');
    await page.click('button[type="submit"]');
    
    // Esperar unos segundos para permitir redirección
    await new Promise(r => setTimeout(r, 6000));
    
  } catch (error) {
    console.error('Test script error:', error);
  } finally {
    await browser.close();
  }
})();
