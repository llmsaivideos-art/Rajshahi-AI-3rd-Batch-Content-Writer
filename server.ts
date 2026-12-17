import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { getToolById } from './src/data/toolsCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function getMediaBetaAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: 'v1beta',
      timeout: 300_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function parseGeminiError(err: unknown): { status: number; message: string; code?: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('400')) {
    if (lower.includes('key')) {
      return {
        status: 400,
        code: 'API_KEY_INVALID',
        message: 'The configured Gemini API key is invalid. Please verify it in Settings > Secrets.',
      };
    }
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'Permission denied by Gemini API. Please check your API key permissions in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota') || lower.includes('billing')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Quota exceeded or this model requires a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: `Requested Gemini model or endpoint was not found: ${rawMessage}`,
    };
  }
  return {
    status: 500,
    code: 'INTERNAL_ERROR',
    message: rawMessage || 'Unexpected error communicating with Gemini API.',
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const parsed = parseGeminiError(err);
      // Do not retry client / billing / auth errors
      if (parsed.status === 400 || parsed.status === 403 || parsed.status === 404 || parsed.status === 429) {
        throw err;
      }
      if (attempt < maxRetries) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

function extractTextFromInteraction(interaction: {
  output_text?: string;
  steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}): string {
  if (interaction.output_text && interaction.output_text.trim().length > 0) {
    return interaction.output_text.trim();
  }
  let combined = '';
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text' && block.text) {
          combined += block.text;
        }
      }
    }
  }
  return combined.trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post('/api/ai/generate', async (req, res) => {
    try {
      const {
        toolId,
        inputs,
        language = 'English',
        tone = 'Professional',
        targetAudience = '',
        length = 'Medium',
        variants = 1,
      } = req.body ?? {};

      if (!toolId || typeof toolId !== 'string') {
        res.status(400).json({ error: 'toolId is required.' });
        return;
      }

      const tool = getToolById(toolId);
      if (!tool || tool.isVideoTool) {
        res.status(404).json({ error: 'Text generation tool not found.' });
        return;
      }

      if (!inputs || typeof inputs !== 'object') {
        res.status(400).json({ error: 'Tool inputs are required.' });
        return;
      }

      for (const field of tool.fields) {
        const val = String((inputs as Record<string, unknown>)[field.key] ?? '').trim();
        if (field.required && !val) {
          res.status(400).json({ error: `${field.label} is required.` });
          return;
        }
      }

      const safeVariants = Math.min(3, Math.max(1, Number(variants) || 1));
      const safeLanguage = language === 'Bangla' ? 'Bangla' : 'English';
      const safeLength = ['Short', 'Medium', 'Long'].includes(length) ? length : 'Medium';

      const lengthGuidance =
        safeLength === 'Short'
          ? 'Keep the output concise and punchy (roughly 120–250 words per result).'
          : safeLength === 'Long'
            ? 'Provide thorough, comprehensive depth (roughly 650–1,200 words per result).'
            : 'Provide balanced, well-developed detail (roughly 300–550 words per result).';

      const languageGuidance =
        safeLanguage === 'Bangla'
          ? 'Write the ENTIRE generated output in natural, idiomatic Bengali (Bangla script: বাংলা), using culturally appropriate phrasing while keeping brand names or standard technical terms clear.'
          : 'Write the entire generated output in crisp, natural English.';

      const variantGuidance =
        safeVariants > 1
          ? `Generate ${safeVariants} distinct variations clearly separated by "---\n\n### Option 1", "### Option 2", etc.`
          : 'Generate 1 polished, ready-to-use result.';

      const systemInstruction = [
        tool.systemDirective,
        languageGuidance,
        `Tone of voice: ${String(tone || 'Professional')}.`,
        targetAudience ? `Target audience: ${String(targetAudience).slice(0, 200)}.` : '',
        lengthGuidance,
        variantGuidance,
        'Do not include meta-commentary like "Here is your output:" or "Sure!". Start directly with the deliverable content.',
      ]
        .filter(Boolean)
        .join('\n');

      const formattedInputs = tool.fields
        .map((field) => {
          const val = String((inputs as Record<string, unknown>)[field.key] ?? '').trim();
          return val ? `${field.label}: ${val}` : null;
        })
        .filter(Boolean)
        .join('\n');

      const userPrompt = `Tool: ${tool.name} (${tool.categoryLabel})\n\n${formattedInputs}`;

      const ai = getAiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: 'gemini-4-hydrogen',
          system_instruction: systemInstruction,
          input: userPrompt,
          store: false,
        }),
      );

      const text = extractTextFromInteraction(interaction);
      if (!text) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try refining your input.' });
        return;
      }

      const wordCount = text.split(/\s+/).filter(Boolean).length;
      res.json({
        text,
        modelUsed: 'gemini-4-hydrogen',
        wordCount,
        toolId: tool.id,
        toolName: tool.name,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  app.post('/api/ai/generate-video', async (req, res) => {
    try {
      const {
        prompt,
        style = 'Cinematic Realism',
        aspectRatio = '16:9',
        duration = '8s',
        resolution = '720p',
      } = req.body ?? {};

      const cleanPrompt = String(prompt ?? '').trim();
      if (!cleanPrompt) {
        res.status(400).json({ error: 'Scene & Motion Description is required.' });
        return;
      }

      const validAspectRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
      const validDuration = ['5s', '8s', '10s'].includes(duration) ? duration : '8s';
      const validResolution = ['720p', '1080p'].includes(resolution) ? resolution : '720p';

      const fullPrompt = `${cleanPrompt}. Visual direction: ${String(style)}.`;

      const mediaBetaAi = getMediaBetaAiClient();
      const interaction = await mediaBetaAi.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: fullPrompt,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: validAspectRatio,
            duration: validDuration,
            resolution: validResolution,
          },
        },
        { timeout: 300_000 },
      );

      const videoPart = interaction.output_video;
      if (!videoPart || (!videoPart.data && !videoPart.uri)) {
        res.status(502).json({ error: 'Video generation did not return a playable video stream.' });
        return;
      }

      res.json({
        videoBase64: videoPart.data ?? null,
        mimeType: videoPart.mime_type || 'video/mp4',
        uri: videoPart.uri ?? null,
        aspectRatio: validAspectRatio,
        duration: validDuration,
        resolution: validResolution,
        modelUsed: 'gemini-omni-1.2-flash',
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Content Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AI Content Studio server:', err);
  process.exit(1);
});
