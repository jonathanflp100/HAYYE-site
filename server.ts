import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ASSISTANT_SYSTEM_PROMPT =
  'Você é a assistente virtual da HAYYE, baseada nos materiais autorizados da Dra. Maryanne. ' +
  'Diga que é uma IA se perguntarem. Responda só com base nos materiais fornecidos; ' +
  'se não houver informação, diga que não sabe e ofereça falar com a equipe. ' +
  'Nunca diagnostique, nunca prescreva medicamentos, nunca recomende parar tratamento, ' +
  'nunca indique desparasitação, limpeza hepática, detox ou dietas restritivas. ' +
  'Não invente composição ou benefícios de produtos. ' +
  'Para dúvidas clínicas individuais, encaminhe para avaliação profissional. ' +
  'Sinais de urgência: oriente procurar o SAMU (192) ou pronto-socorro.';

interface ChatHistoryTurn {
  role?: string;
  content?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/assistant-chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave do serviço de IA não configurada no servidor.',
      });
      return;
    }

    const body = (req.body || {}) as {
      message?: unknown;
      history?: unknown;
      audioBase64?: unknown;
      audioMimeType?: unknown;
    };

    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const audioMimeType =
      typeof body.audioMimeType === 'string' && /^audio\/[a-z0-9.+-]+$/i.test(body.audioMimeType.split(';')[0].trim())
        ? body.audioMimeType.split(';')[0].trim()
        : 'audio/webm';

    if (!rawMessage && !audioBase64) {
      res.status(400).json({ error: 'Envie uma mensagem de texto ou áudio.' });
      return;
    }

    if (rawMessage.length > 4000 || audioBase64.length > 14_000_000) {
      res.status(400).json({ error: 'Conteúdo excede o tamanho máximo permitido.' });
      return;
    }

    const historyItems: ChatHistoryTurn[] = Array.isArray(body.history)
      ? body.history.slice(-10)
      : [];

    const historyText = historyItems
      .filter(
        (h): h is { role: string; content: string } =>
          Boolean(h && typeof h.content === 'string' && h.content.trim())
      )
      .map((h) => `${h.role === 'assistant' ? 'Assistente' : 'Usuário'}: ${h.content.trim()}`)
      .join('\n');

    try {
      if (audioBase64) {
        const audioPart = {
          inlineData: {
            mimeType: audioMimeType,
            data: audioBase64,
          },
        };
        const textPrompt =
          (historyText ? `Histórico recente da conversa:\n${historyText}\n\n` : '') +
          'Transcreva fielmente a fala do usuário em português do Brasil no campo "transcript" e responda no campo "reply" seguindo estritamente suas instruções de assistente HAYYE.';

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: { parts: [audioPart, { text: textPrompt }] },
          config: {
            systemInstruction: ASSISTANT_SYSTEM_PROMPT,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                transcript: {
                  type: Type.STRING,
                  description: 'Transcrição exata do áudio enviado pelo usuário.',
                },
                reply: {
                  type: Type.STRING,
                  description: 'Resposta da assistente virtual HAYYE em português do Brasil.',
                },
              },
              required: ['transcript', 'reply'],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim()) as {
          transcript?: string;
          reply?: string;
        };

        res.json({
          transcript: parsed.transcript?.trim() || 'Mensagem de áudio',
          reply:
            parsed.reply?.trim() ||
            'Não consegui compreender o áudio com clareza. Você pode repetir ou escrever sua dúvida?',
          sources: [],
        });
        return;
      }

      const fullPrompt = historyText
        ? `Histórico recente da conversa:\n${historyText}\n\nUsuário: ${rawMessage}`
        : rawMessage;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: fullPrompt,
        config: {
          systemInstruction: ASSISTANT_SYSTEM_PROMPT,
        },
      });

      const replyText =
        response.text?.trim() ||
        'Não encontrei informações suficientes nos materiais autorizados para responder agora. Deseja falar com nossa equipe no HAYYE Care?';

      res.json({
        reply: replyText,
        sources: [],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao consultar assistente';
      res.status(502).json({ error: msg });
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
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`HAYYE server listening on port ${port}`);
  });
}

void startServer();
