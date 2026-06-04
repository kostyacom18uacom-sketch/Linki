/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import puppeteer from 'puppeteer-core';
import { GoogleGenAI, Type } from '@google/genai';
import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

// @ts-ignore
import type { PuppeteerLifeCycleEvent } from 'puppeteer-core';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Route for URL Scraping
  app.post('/api/scrape-url', async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });

    console.log(`Scraping URL: ${url}`);

    try {
      let content = "";
      let title = "";

      try {
        const browser = await puppeteer.launch({
          executablePath: '/usr/bin/google-chrome',
          args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
          timeout: 15000,
        });

        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36');
        
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
        content = await page.content();
        title = await page.title();
        await browser.close();
      } catch (puppeteerError) {
        console.warn('Puppeteer scrape failed, falling back to fetch:', puppeteerError);
        const fetchResponse = await fetch(url, {
           headers: {
             'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36'
           }
        });
        if (!fetchResponse.ok) throw new Error(`HTTP error! status: ${fetchResponse.status}`);
        content = await fetchResponse.text();
      }

      const dom = new JSDOM(content, { url });
      const reader = new Readability(dom.window.document);
      const article = reader.parse();

      if (!article) {
        // Fallback for non-article pages - just get body text
        const bodyText = dom.window.document.body.textContent || "";
        return res.json({
          status: 'success',
          title: title || url,
          content: bodyText.substring(0, 5000).trim(),
          excerpt: ""
        });
      }

      res.json({
        status: 'success',
        title: article.title,
        content: article.textContent,
        excerpt: article.excerpt
      });
    } catch (error: any) {
      console.error('All scrape attempts failed:', error);
      res.status(500).json({ 
        status: 'failed', 
        error: `Не вдалося зчитати сайт: ${error.message || 'Помилка сервера'}. Спробуйте скопіювати текст вручну.` 
      });
    }
  });

  // API Route for Gemini Chat
  app.post('/api/chat', async (req, res) => {
    const { message, history, slide1Html, sources, apiKey } = req.body;
    
    const actualApiKey = apiKey || process.env.GEMINI_API_KEY;
    
    if (!actualApiKey) {
      return res.status(401).json({ error: 'Gemini API Key is missing. Please set it in Settings.' });
    }

    try {
      const genAI = new GoogleGenAI({ 
        apiKey: actualApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      
      const generateImage = async (prompt: string, key: string) => {
        try {
          const imageAi = new GoogleGenAI({ 
            apiKey: key,
            httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
          });
          
          // Use Imagen for high-quality production-ready assets
          const imgResult = await imageAi.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
              numberOfImages: 1,
              aspectRatio: '16:9'
            }
          });
          
          if (imgResult.generatedImages?.length > 0) {
            const base64Data = imgResult.generatedImages[0].image.imageBytes;
            return `data:image/png;base64,${base64Data}`;
          }

          // Fallback to picsum if something fails
          return `https://picsum.photos/seed/${encodeURIComponent(prompt.substring(0, 10))}/1200/675`;
        } catch (e) {
          console.error("Image generation failed:", e);
          return `https://picsum.photos/seed/fallback-${Date.now()}/1200/675`;
        }
      };

      // Assemble Context
      let contextString = "";
      const promptParts: any[] = [];

      if (sources && Array.isArray(sources)) {
        sources.forEach((s: any) => {
          if (!s.enabled) return;
          if (s.type === 'text' || s.type === 'link') {
            contextString += `\nSOURCE [${s.name}]:\n${s.content}\n`;
          } else if (s.type === 'image') {
            const base64Data = s.data.split(',')[1];
            promptParts.push({
              inlineData: {
                data: base64Data,
                mimeType: s.data.split(';')[0].split(':')[1]
              }
            });
          }
        });
      }

      if (slide1Html) {
        contextString += `\nREFERENCE (Slide 1 HTML):\n${slide1Html}\nEnsure you inherit its layout structure, color schemes, font spacing, and grids to make Slide 2 visually consistent.`;
      }

      promptParts.push({ text: `CONTEXT:\n${contextString}\n\nUSER REQUEST: ${message}` });

      const systemInstruction = `
            You are a specialized UI Engineer and Copywriter named "Kostya".
            Your goal is to generate static HTML/Tailwind CSS LinkedIn banners.

            VISUAL RULES (MotherDuck Style):
            - Use ONLY Tailwind CSS utility classes.
            - Background: Cream paper (#f4efea).
            - Card surfaces: White (#ffffff).
            - Borders: #383838, 2px solid, rounded-[2px] (sharp corners).
            - Shadows: Hard offset shadows ONLY (-6px 6px 0px 0px #383838). NEVER use blur or soft shadows.
            - Accents: Sky Blue (#6fc2ff) for buttons/badges, Canary Yellow (#ffde00) for emphasis/marquees.
            - Typography: Use "Space Mono" (font-mono in Tailwind). 1 bold H1 max. Max 3 font sizes. letter-spacing: 0.02em.
            - Negative Space: At least 30-40% of the canvas must be empty.
            - STRICTLY STATIC: No <script> tags, no JS, no transitions, no hover effects.
            - INTERACTIVE HOOKS: Every meaningful element (div, h1, p, img, button) MUST have a unique "data-id" attribute using semantic names (e.g., data-id="title", data-id="main-card").

            IMAGE GENERATION:
            - If the user requests an image, photo, background, or illustration, or if you decide the slide design requires a custom image asset, call the "generate_image" function with a highly descriptive English prompt. Do not attempt to output mock image links or placeholder URLs yourself. Use the result URL in an <img> tag.

            COPYWRITING RULES (Kostya Persona):
            - Voice: Confident, realistic, simple, deep, warm but professional.
            - No "friends/друзі", "together/разом", or exclamation marks.
            - Short punchy sentences. Structure: Teza -> Pause -> Conclusion.
            - Languages: Use Ukrainian as primary language for copy.

            OUTPUT FORMAT:
            - Provide a brief chat response explaining your changes.
            - Provide the full updated HTML code inside a markdown block: \`\`\`html ... \`\`\`.
            - The HTML should be a single standalone <div> block that fits its parent.
          `;

      const contents = [
        ...history.slice(0, -1).map((msg: any) => ({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }]
        })),
        {
          role: 'user',
          parts: promptParts
        }
      ];

      const tools: any[] = [{
        functionDeclarations: [{
          name: "generate_image",
          description: "Generates a high-quality visual asset (image, photo, illustration) based on a description.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              prompt: {
                type: Type.STRING,
                description: "Descriptive English prompt for the image generation model."
              }
            },
            required: ["prompt"]
          }
        }]
      }];

      let result = await genAI.models.generateContent({
        model: "gemini-3.5-flash",
        config: { 
          systemInstruction,
          tools
        },
        contents
      });

      // Handle Function Calls
      if (result.functionCalls) {
        const functionResponses = [];
        for (const call of result.functionCalls) {
          if (call.name === 'generate_image') {
            const url = await generateImage(call.args.prompt as string, actualApiKey);
            functionResponses.push({
              name: 'generate_image',
              response: { url },
              id: call.id
            });
          }
        }

        // Send back tool responses
        result = await genAI.models.generateContent({
          model: "gemini-3.5-flash",
          config: { 
            systemInstruction,
            tools
          },
          contents: [
            ...contents,
            result.candidates?.[0]?.content as any, // The function call turn
            { role: 'user', parts: functionResponses.map(r => ({ functionResponse: r })) }
          ]
        });
      }

      const responseText = result.text || "";
      res.json({ text: responseText });
    } catch (error: any) {
      console.error('Chat failed:', error);
      res.status(500).json({ error: error.message || 'AI Generation failed' });
    }
  });

  // API Route for PNG Export
  app.post('/api/export-png', async (req, res) => {
    const { html, format } = req.body;

    let width = 2048;
    let height = 2048;

    if (format === '4:5') {
      width = 1638;
      height = 2048;
    } else if (format === '16:9') {
      width = 2048;
      height = 1152;
    }

    try {
      // In AI Studio environment, chrome is often pre-installed at this path
      const browser = await puppeteer.launch({
        executablePath: '/usr/bin/google-chrome',
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      const page = await browser.newPage();
      await page.setViewport({ width, height, deviceScaleFactor: 1 });

      const fullHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <script src="https://cdn.tailwindcss.com"></script>
            <style>
              body { margin: 0; padding: 0; overflow: hidden; }
            </style>
          </head>
          <body>${html}</body>
        </html>
      `;

      await page.setContent(fullHtml, { waitUntil: 'networkidle0' as any });
      await page.evaluateHandle(() => document.fonts.ready);

      const buffer = await page.screenshot({ type: 'png' });
      await browser.close();

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', 'attachment; filename=banner-export.png');
      res.send(buffer);
    } catch (error) {
      console.error('Export failed:', error);
      res.status(500).json({ error: 'Export failed' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
