import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateCustomPrompt,
  rewriteParagraph,
  runCoachChat,
  runMasterSynthesizer,
  runSpecializedAgent,
  TRACK_CONTEXT,
} from './server/gemini';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

function getGradeFallback(score: number): string {
  if (score >= 90) return '탁월';
  if (score >= 80) return '우수';
  if (score >= 70) return '양호';
  if (score >= 60) return '성장 가능';
  return '집중 보완';
}

function formatApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 500, message: msg };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'API 호출 한도에 도달했습니다. 잠시 후 다시 시도하거나 Settings > Secrets 설정을 확인해 주세요.',
    };
  }
  if (msg.includes('401') || msg.includes('403') || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'API 키 인증에 실패했습니다. Settings > Secrets 패널에서 Gemini API 키 상태를 확인해 주세요.',
    };
  }
  return {
    status: 500,
    message: `AI 분석 중 오류가 발생했습니다: ${msg.slice(0, 180)}`,
  };
}

// SSE streaming multi-agent essay evaluation endpoint
app.post('/api/agents/analyze', async (req, res) => {
  const { title, track, promptText, content } = req.body || {};

  if (!track || !(track in TRACK_CONTEXT)) {
    return res.status(400).json({ error: '유효한 학습 트랙을 선택해 주세요.' });
  }
  if (typeof promptText !== 'string' || promptText.trim().length < 5 || promptText.length > 1500) {
    return res.status(400).json({ error: '논제 내용을 5자 이상 1,500자 이하로 입력해 주세요.' });
  }
  if (typeof content !== 'string' || content.trim().length < 20 || content.length > 12000) {
    return res.status(400).json({ error: '원고는 공백 포함 최소 20자 이상 12,000자 이하로 작성해 주세요.' });
  }

  const safeTitle =
    typeof title === 'string' && title.trim().length > 0
      ? title.trim().slice(0, 140)
      : promptText.trim().slice(0, 60);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (payload: unknown) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    sendEvent({ type: 'started', totalAgents: 5 });

    const agentIds: Array<'logic' | 'evidence' | 'expression' | 'alignment'> = [
      'logic',
      'evidence',
      'expression',
      'alignment',
    ];

    const collectedAgents: Awaited<ReturnType<typeof runSpecializedAgent>>['agentFeedback'][] = [];
    let collectedRewrites: Awaited<ReturnType<typeof runSpecializedAgent>>['sentenceRewrites'] = [];

    await Promise.all(
      agentIds.map(async (agentId) => {
        const result = await runSpecializedAgent({
          agentId,
          track,
          promptText: promptText.trim(),
          essayText: content.trim(),
        });
        collectedAgents.push(result.agentFeedback);
        if (agentId === 'expression') {
          collectedRewrites = result.sentenceRewrites;
        }
        sendEvent({
          type: 'agent_done',
          agentId,
          agent: result.agentFeedback,
        });
      })
    );

    // Keep consistent display ordering
    const order = new Map(agentIds.map((id, idx) => [id, idx]));
    collectedAgents.sort((a, b) => (order.get(a.agentId) ?? 0) - (order.get(b.agentId) ?? 0));

    sendEvent({ type: 'synthesizing' });

    const synthesis = await runMasterSynthesizer({
      track,
      promptText: promptText.trim(),
      essayText: content.trim(),
      agents: collectedAgents,
    });

    const scoreLookup = Object.fromEntries(collectedAgents.map((a) => [a.agentId, a.score]));

    const finalResult = {
      title: safeTitle,
      track,
      promptText: promptText.trim(),
      content: content.trim(),
      charCount: content.trim().length,
      overallScore: synthesis.overallScore,
      gradeLabel: synthesis.gradeLabel || getGradeFallback(synthesis.overallScore),
      scores: {
        logic: scoreLookup.logic ?? 70,
        evidence: scoreLookup.evidence ?? 70,
        expression: scoreLookup.expression ?? 70,
        persuasion: synthesis.persuasionScore,
        alignment: scoreLookup.alignment ?? 70,
      },
      strengths: synthesis.strengths,
      weaknesses: synthesis.weaknesses,
      report: {
        masterSummary: synthesis.masterSummary,
        agents: collectedAgents,
        sentenceRewrites: collectedRewrites,
        sampleRevision: synthesis.sampleRevision,
        nextDrill: synthesis.nextDrill,
      },
    };

    sendEvent({ type: 'complete', result: finalResult });
  } catch (err) {
    const formatted = formatApiError(err);
    sendEvent({ type: 'error', message: formatted.message });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

// Generate a fresh Korean essay/report prompt
app.post('/api/agents/generate-prompt', async (req, res) => {
  const { track, keyword, difficulty, examCategory } = req.body || {};
  if (!track || !(track in TRACK_CONTEXT)) {
    return res.status(400).json({ error: '유효한 학습 트랙을 선택해 주세요.' });
  }
  const safeDifficulty = ['입문', '표준', '심화'].includes(difficulty) ? difficulty : '표준';
  const safeKeyword = typeof keyword === 'string' ? keyword.trim().slice(0, 80) : '';
  const safeCategory = typeof examCategory === 'string' ? examCategory.trim().slice(0, 50) : '';

  try {
    const generated = await generateCustomPrompt({
      track,
      keyword: safeKeyword,
      difficulty: safeDifficulty,
      examCategory: safeCategory || undefined,
    });
    res.json(generated);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Follow-up coaching chat
app.post('/api/agents/coach-chat', async (req, res) => {
  const { track, promptText, essayText, masterSummary, history, question } = req.body || {};
  if (typeof question !== 'string' || question.trim().length < 2 || question.length > 1000) {
    return res.status(400).json({ error: '질문을 2자 이상 1,000자 이하로 입력해 주세요.' });
  }
  if (typeof essayText !== 'string' || essayText.trim().length < 10) {
    return res.status(400).json({ error: '분석할 원고 정보가 필요합니다.' });
  }

  try {
    const reply = await runCoachChat({
      track: track in TRACK_CONTEXT ? track : 'student_exam',
      promptText: typeof promptText === 'string' ? promptText : '',
      essayText,
      masterSummary: typeof masterSummary === 'string' ? masterSummary : '',
      history: Array.isArray(history)
        ? history
            .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
            .slice(-10)
        : [],
      question: question.trim(),
    });
    res.json({ reply });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Single paragraph / sentence rewrite helper
app.post('/api/agents/rewrite-sentence', async (req, res) => {
  const { track, originalText, goal } = req.body || {};
  if (typeof originalText !== 'string' || originalText.trim().length < 10 || originalText.length > 2000) {
    return res.status(400).json({ error: '윤문할 문장을 10자 이상 2,000자 이하로 입력해 주세요.' });
  }
  try {
    const result = await rewriteParagraph({
      track: track in TRACK_CONTEXT ? track : 'workplace_report',
      originalText: originalText.trim(),
      goal: typeof goal === 'string' && goal.trim() ? goal.trim().slice(0, 120) : '간결하고 설득력 있게',
    });
    res.json(result);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API endpoint not found' });
      }
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer();
