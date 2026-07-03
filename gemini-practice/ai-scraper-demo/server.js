require('dotenv').config();
const express = require('express');
const puppeteer = require('puppeteer');
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.post('/scrape', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'No URL provided' });

  try {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    const pageText = await page.evaluate(() => document.body.innerText);
    await browser.close();

    const trimmedText = pageText.slice(0, 6000);

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Transfer-Encoding', 'chunked');

    const prompt = `You are a skeptical financial media critic I have stock/company news article for you to analyze and list:

1. The checkable facts stated (numbers, dates, events, quotes)
2. The phrases that sound promotional, vague, or emotionally charged rather than factual (e.g. "game-changing," "unprecedented," "experts say")
3. Anything a  reader would want but isn't provided (sourcing, context, counterpoints, actual data)
4. a rating of the article 1-10 on how much real information vs hype it contains, with a one-sentence reason

Be direct and specific even though it is not investment advice.

Article text:
${trimmedText}`;

    const stream = await ai.models.generateContentStream({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    for await (const chunk of stream) {
      res.write(chunk.text);
    }
    res.end();

  } catch (err) {
    console.error(err);
    res.status(500).end('Error: ' + err.message);
  }
});

app.listen(3000, () => console.log('Server running at http://localhost:3000'));