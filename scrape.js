const puppeteer = require('puppeteer');

async function run() {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.goto('https://news.ycombinator.com');

  const titles = await page.$$eval('.titleline > a', links =>
    links.map(link => link.textContent)
  );

  console.log(titles);

  await browser.close();
}

run();