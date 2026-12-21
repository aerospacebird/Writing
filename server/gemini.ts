import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-helium';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY 환경 변수가 설정되어 있지 않습니다. Settings > Secrets 패널을 확인해 주세요.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export const TRACK_CONTEXT: Record<string, { label: string; rubric: string; audience: string }> = {
  student_basic: {
    label: '초·중등 기초논술',
    audience: '대한민국 초등 고학년 및 중학생',
    rubric: '주장의 명확성, 경험·독서 기반 근거의 자연스러움, 문단의 흐름, 맞춤법 및 문장 길이의 적절성, 질문 의도 이해도',
  },
  student_exam: {
    label: '고등·대입 수시논술',
    audience: '대학 수시 인문/사회/통합논술 준비 고등학생',
    rubric: '논제 요구사항 충족도, 제시문 분석 및 비교 능력, 비판적 평가와 대안의 독창성, 논증의 엄밀성, 학술적 어휘와 문체',
  },
  university: {
    label: '대학교·대학원 논술',
    audience: '대학생, 편입·로스쿨(LEET)·대학원 입시 준비생 및 연구자',
    rubric: '제시문 (가)/(나) 독해 및 요약의 정확성, 상반된 관점·개념의 비교·통합 능력, 통계·법리·윤리적 논증의 엄밀성, 반론 수용과 대안의 현실성, 학술적 문체와 대학원 연구계획 수준의 문제의식',
  },
  workplace_report: {
    label: '직장인 기획·보고서',
    audience: '대한민국 직장인 (임원 보고, 전략 기획안, 제안서, 회고)',
    rubric: '두괄식 결론 제시, 문제-원인-대안-기대효과 구조(MECE), 데이터·수치 기반 설득력, 실행 가능성과 리스크 검토, 간결한 비즈니스 문체',
  },
  career_essay: {
    label: '취업·이직 자기소개서',
    audience: '대학생 취업준비생 및 경력직 이직자',
    rubric: '지원 직무와의 연결성, STAR(상황-과제-행동-결과) 구체성, 본인만의 역할과 성과 입증, 진정성과 차별화, 가독성 높은 문장 구성',
  },
};

function clampScore(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 70;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function truncateStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function safeStringArray(val: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => truncateStr(item, maxLen))
    .filter((s) => s.length > 0)
    .slice(0, maxItems);
}

export async function runSpecializedAgent(params: {
  agentId: 'logic' | 'evidence' | 'expression' | 'alignment';
  track: string;
  promptText: string;
  essayText: string;
}) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;

  const agentSpecs = {
    logic: {
      agentName: '구조·논리 설계 에이전트',
      roleTitle: '논증 구조 & 인과관계 진단',
      system: `당신은 대한민국 최고 수준의 논술·기획 구조 설계 전문가입니다.
대상 독자: ${trackInfo.audience} (${trackInfo.label})
당신의 임무는 작성자의 글에서 핵심 주장의 명확성, 서론-본론-결론(또는 두괄식 구조)의 균형, 인과관계와 논리적 비약 여부, 반론 수용·재반박 구조를 냉철하면서도 격려하는 한국어로 진단하는 것입니다.
모든 출력은 반드시 지정된 JSON 스키마를 따르고, 근거 없는 칭찬 대신 실제 글의 문장 흐름을 짚어 장단점을 구체적으로 분석하세요.`,
      extraSchema: {},
    },
    evidence: {
      agentName: '근거·설득력 검증 에이전트',
      roleTitle: '사례·데이터 & 설득력 검증',
      system: `당신은 사실·근거 및 설득력 검증 전문가입니다.
대상 독자: ${trackInfo.audience} (${trackInfo.label})
당신의 임무는 주장과 근거의 정합성, 사례·수치·경험·이론의 구체성, 일반화의 오류 여부, 독자를 실제로 설득하는 힘을 분석하는 것입니다.
단점을 지적할 때는 "어떤 유형의 근거나 데이터를 추가하면 설득력이 크게 올라가는지" 구체적으로 제안하세요.`,
      extraSchema: {},
    },
    expression: {
      agentName: '문체·표현 윤문 에이전트',
      roleTitle: '가독성·어휘 & 문장 윤문',
      system: `당신은 한국어 글쓰기·출판 교열 및 문장 윤문 수석 에디터입니다.
대상 독자: ${trackInfo.audience} (${trackInfo.label})
당신의 임무는 문장 호흡(만연체 여부), 주어-서술어 호응, 어휘의 정확성, 중복 표현, 피동·번역투, 맞춤법·띄어쓰기를 점검하고, 원문에서 실제 개선 효과가 큰 문장 2~3개를 골라 정확한 교정안(sentenceRewrites)을 제시하는 것입니다.
반드시 원문에 실제로 등장하는 문장을 그대로 인용하여 교정하세요.`,
      extraSchema: {
        sentenceRewrites: {
          type: 'array',
          description: '원문 문장과 개선 문장 비교 (2~3개)',
          items: {
            type: 'object',
            properties: {
              original: { type: 'string', description: '원문에서 추출한 실제 문장' },
              revised: { type: 'string', description: '윤문 및 개선된 문장' },
              reason: { type: 'string', description: '수정 이유 (구체적으로)' },
              category: { type: 'string', description: '분류 (예: 간결성, 어휘, 호응, 설득력)' },
            },
            required: ['original', 'revised', 'reason', 'category'],
          },
        },
      },
    },
    alignment: {
      agentName: '핵심 역량·트랙 심사 에이전트',
      roleTitle: '루브릭 적합성 & 변별력 평가',
      system: `당신은 ${trackInfo.label} 전문 심사위원입니다.
평가 루브릭: ${trackInfo.rubric}
당신의 임무는 제출된 글이 논제(과제 질문)의 요구사항을 빠짐없이 충족했는지, 해당 트랙(입시/학술/직장/취업)에서 기대하는 수준과 차별성을 갖추었는지 평가하는 것입니다.`,
      extraSchema: {},
    },
  };

  const spec = agentSpecs[params.agentId];

  const baseProperties: Record<string, unknown> = {
    score: { type: 'integer', description: '0에서 100 사이의 평가 점수' },
    verdict: { type: 'string', description: '한 줄 핵심 판정 (15자 내외, 예: 구조 안정적·근거 보강 필요)' },
    summary: { type: 'string', description: '에이전트의 심층 진단 요약 (2~4문장)' },
    strengths: {
      type: 'array',
      items: { type: 'string' },
      description: '구체적인 강점 2~3가지',
    },
    weaknesses: {
      type: 'array',
      items: { type: 'string' },
      description: '구체적인 보완점 2~3가지',
    },
    actionTip: { type: 'string', description: '다음 퇴고 시 바로 적용할 수 있는 1가지 실행 전략' },
    ...spec.extraSchema,
  };

  const requiredFields = ['score', 'verdict', 'summary', 'strengths', 'weaknesses', 'actionTip'];
  if (params.agentId === 'expression') {
    requiredFields.push('sentenceRewrites');
  }

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: spec.system,
    input: `[트랙] ${trackInfo.label}\n[논제 / 과제]\n${params.promptText}\n\n[학습자 작성 원고]\n${params.essayText}`,
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: baseProperties,
        required: requiredFields,
      },
    },
  });

  const rawText = interaction.output_text?.trim() || '{}';
  const parsed = JSON.parse(rawText) as Record<string, unknown>;

  const agentFeedback = {
    agentId: params.agentId,
    agentName: spec.agentName,
    roleTitle: spec.roleTitle,
    score: clampScore(parsed.score),
    verdict: truncateStr(parsed.verdict, 60, '분석 완료'),
    summary: truncateStr(parsed.summary, 600, ''),
    strengths: safeStringArray(parsed.strengths, 3, 250),
    weaknesses: safeStringArray(parsed.weaknesses, 3, 250),
    actionTip: truncateStr(parsed.actionTip, 300, ''),
  };

  const sentenceRewrites =
    params.agentId === 'expression' && Array.isArray(parsed.sentenceRewrites)
      ? parsed.sentenceRewrites.slice(0, 5).map((item: unknown) => {
          const obj = (item || {}) as Record<string, unknown>;
          return {
            original: truncateStr(obj.original, 400),
            revised: truncateStr(obj.revised, 400),
            reason: truncateStr(obj.reason, 300),
            category: truncateStr(obj.category, 30, '윤문'),
          };
        })
      : [];

  return { agentFeedback, sentenceRewrites };
}

export async function runMasterSynthesizer(params: {
  track: string;
  promptText: string;
  essayText: string;
  agents: Array<{
    agentId: 'logic' | 'evidence' | 'expression' | 'alignment';
    agentName: string;
    score: number;
    verdict: string;
    summary: string;
    strengths: string[];
    weaknesses: string[];
    actionTip: string;
  }>;
}) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;

  const agentDigest = params.agents
    .map(
      (a) =>
        `### ${a.agentName} (${a.score}점 / ${a.verdict})\n요약: ${a.summary}\n강점: ${a.strengths.join(' | ')}\n약점: ${a.weaknesses.join(' | ')}\n팁: ${a.actionTip}`
    )
    .join('\n\n');

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `당신은 '논리정원'의 수석 논술 코치(종합 에이전트)입니다.
4인의 전문 에이전트(구조·논리, 근거·설득력, 문체·표현, 트랙 심사)의 진단 결과를 종합하여 대한민국 ${trackInfo.audience}에게 실질적인 성장 로드맵을 제공합니다.
- overallScore는 4인 에이전트 점수의 가중 균형을 반영하되, persuasive(설득력) 점수를 별도로 산출하세요.
- strengths/weaknesses는 중복을 제거하고 가장 결정적인 강점 3~4개, 최우선 보완 약점 3~4개로 압축하세요.
- sampleRevision은 원고의 가장 아쉬운 핵심 문단 하나를 모범 수준으로 재작성한 단락(300~550자)을 작성하세요.
- nextDrill은 가장 점수가 낮거나 시급한 역량을 훈련할 수 있는 구체적 미션 1개를 설계하세요.`,
    input: `[트랙] ${trackInfo.label}\n[논제]\n${params.promptText}\n\n[원고]\n${params.essayText}\n\n[4인 에이전트 분석 결과]\n${agentDigest}`,
    store: false,
    generation_config: { thinking_level: 'medium' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'integer', description: '종합 점수 (0-100)' },
          persuasionScore: { type: 'integer', description: '설득력 종합 점수 (0-100)' },
          gradeLabel: { type: 'string', description: '역량 등급 라벨 (예: 탁월, 우수, 성장 가능, 집중 보완)' },
          masterSummary: { type: 'string', description: '학습자의 장단점 핵심을 꿰뚫는 종합 총평 (3~5문장)' },
          strengths: {
            type: 'array',
            items: { type: 'string' },
            description: '통합 핵심 강점 (3~4개)',
          },
          weaknesses: {
            type: 'array',
            items: { type: 'string' },
            description: '통합 우선 보완 약점 (3~4개)',
          },
          sampleRevision: { type: 'string', description: '원고 핵심 문단의 모범 리라이팅 예시 (300~600자)' },
          nextDrill: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                enum: ['logic', 'evidence', 'expression', 'persuasion', 'alignment'],
              },
              title: { type: 'string', description: '집중 훈련 미션 제목' },
              instruction: { type: 'string', description: '학습자가 바로 작성해 볼 수 있는 구체적 훈련 지시문' },
            },
            required: ['category', 'title', 'instruction'],
          },
        },
        required: [
          'overallScore',
          'persuasionScore',
          'gradeLabel',
          'masterSummary',
          'strengths',
          'weaknesses',
          'sampleRevision',
          'nextDrill',
        ],
      },
    },
  });

  const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as Record<string, unknown>;
  const nextDrillObj = (parsed.nextDrill || {}) as Record<string, unknown>;
  const validCategories = ['logic', 'evidence', 'expression', 'persuasion', 'alignment'];
  const drillCategory = validCategories.includes(String(nextDrillObj.category))
    ? (String(nextDrillObj.category) as 'logic' | 'evidence' | 'expression' | 'persuasion' | 'alignment')
    : 'logic';

  return {
    overallScore: clampScore(parsed.overallScore),
    persuasionScore: clampScore(parsed.persuasionScore),
    gradeLabel: truncateStr(parsed.gradeLabel, 24, '분석 완료'),
    masterSummary: truncateStr(parsed.masterSummary, 1500, ''),
    strengths: safeStringArray(parsed.strengths, 4, 280),
    weaknesses: safeStringArray(parsed.weaknesses, 4, 280),
    sampleRevision: truncateStr(parsed.sampleRevision, 2500, ''),
    nextDrill: {
      category: drillCategory,
      title: truncateStr(nextDrillObj.title, 100, '핵심 약점 집중 보완 훈련'),
      instruction: truncateStr(
        nextDrillObj.instruction,
        600,
        '지적받은 핵심 보완점을 중심으로 한 문단을 다시 작성해 보세요.'
      ),
    },
  };
}

export async function generateCustomPrompt(params: {
  track: string;
  keyword: string;
  difficulty: string;
  examCategory?: string;
}) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;
  const isAdvanced = params.track === 'university' || params.track === 'student_exam';
  const categoryLine = params.examCategory
    ? `\n[출제 경향 유형] ${params.examCategory}`
    : '';

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `당신은 대한민국 ${trackInfo.label} 실제 출제 위원입니다.
학습자가 입력한 관심 주제/키워드와 출제 경향 유형에 맞춰 최신 대학·대학원 입시(인문사회 통합논술, LEET 논술, 자료해석, 과학기술·생명윤리, 대학원 학업/연구계획) 또는 현업 실무 출제 경향을 충실히 반영한 고품질 문제를 1개 생성하세요.
${isAdvanced ? '특히 비교·비판형 문제의 경우 상호 긴장 관계가 있는 짧은 제시문 (가), (나) 2개를 passages 배열에 반드시 포함하세요 (각 150~280자 내외).' : 'passages는 필요 시에만 포함하거나 빈 배열로 두세요.'}
루브릭 기준과 단계별 작성 설계 가이드를 함께 제공하세요.`,
    input: `[트랙] ${trackInfo.label}${categoryLine}\n[난이도] ${params.difficulty}\n[관심 키워드] ${params.keyword || '최신 입시·시사 및 학술 쟁점'}`,
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: '명료한 논제 제목' },
          examCategory: { type: 'string', description: '출제 경향 분류 라벨' },
          promptText: { type: 'string', description: '배경 상황과 요구 조건이 포함된 구체적 논제 문장' },
          passages: {
            type: 'array',
            description: '비교·분석용 제시문 목록 (0~2개)',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string', description: '예: 제시문 (가)' },
                source: { type: 'string', description: '예: 현대 사회철학 관점' },
                text: { type: 'string', description: '제시문 본문' },
              },
              required: ['label', 'source', 'text'],
            },
          },
          minChars: { type: 'integer', description: '권장 최소 글자수 (예: 800)' },
          maxChars: { type: 'integer', description: '권장 최대 글자수 (예: 1500)' },
          frameworkName: { type: 'string', description: '추천 글쓰기 프레임워크 이름' },
          frameworkSteps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                guide: { type: 'string' },
              },
              required: ['label', 'guide'],
            },
          },
          rubricFocus: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: [
          'title',
          'promptText',
          'minChars',
          'maxChars',
          'frameworkName',
          'frameworkSteps',
          'rubricFocus',
        ],
      },
    },
  });

  const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as Record<string, unknown>;
  const minChars = Math.max(200, Math.min(3000, Number(parsed.minChars) || 700));
  const maxChars = Math.max(minChars + 200, Math.min(5000, Number(parsed.maxChars) || 1400));

  return {
    title: truncateStr(parsed.title, 120, '맞춤 논술 과제'),
    examCategory: truncateStr(parsed.examCategory || params.examCategory, 50, ''),
    promptText: truncateStr(parsed.promptText, 1200, ''),
    passages: Array.isArray(parsed.passages)
      ? parsed.passages.slice(0, 3).map((p: unknown, idx: number) => {
          const obj = (p || {}) as Record<string, unknown>;
          return {
            label: truncateStr(obj.label, 30, idx === 0 ? '제시문 (가)' : '제시문 (나)'),
            source: truncateStr(obj.source, 60, '학술 관점'),
            text: truncateStr(obj.text, 600, ''),
          };
        })
      : [],
    recommendedChars: { min: minChars, max: maxChars },
    frameworkName: truncateStr(parsed.frameworkName, 60, '서론-본론-결론'),
    frameworkSteps: Array.isArray(parsed.frameworkSteps)
      ? parsed.frameworkSteps.slice(0, 5).map((s: unknown) => {
          const obj = (s || {}) as Record<string, unknown>;
          return {
            label: truncateStr(obj.label, 40, '단계'),
            guide: truncateStr(obj.guide, 200, ''),
          };
        })
      : [],
    rubricFocus: safeStringArray(parsed.rubricFocus, 4, 100),
  };
}

export async function runCoachChat(params: {
  track: string;
  promptText: string;
  essayText: string;
  masterSummary: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  question: string;
}) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;

  const recentHistory = params.history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? '학습자' : '코치'}: ${m.text}`)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `당신은 '논리정원'의 AI 논술 수석 코치입니다.
대상: ${trackInfo.audience} (${trackInfo.label})
아래 학습자의 논제, 원고, 그리고 방금 완료된 멀티에이전트 분석 총평을 정확히 숙지한 상태에서 학습자의 후속 질문에 명쾌하고 실용적으로 답변하세요.
답변은 간결하고 읽기 쉽게 2~4개의 짧은 단락이나 번호 목록으로 작성하세요. 마크다운 기호 남용을 피하고 정중한 해요체로 답하세요.`,
    input: `[논제]\n${params.promptText}\n\n[학습자 원고]\n${params.essayText.slice(0, 4500)}\n\n[기존 멀티에이전트 총평]\n${params.masterSummary}\n\n${recentHistory ? `[이전 대화]\n${recentHistory}\n\n` : ''}[학습자 질문]\n${params.question}`,
    store: false,
    generation_config: { thinking_level: 'low' },
  });

  return truncateStr(interaction.output_text, 3000, '답변을 생성하지 못했습니다. 다시 시도해 주세요.');
}

export async function rewriteParagraph(params: {
  track: string;
  originalText: string;
  goal: string;
}) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `당신은 한국어 문장 윤문 및 ${trackInfo.label} 전문 에디터입니다.
학습자가 입력한 문장/문단을 요청한 방향("${params.goal}")에 맞게 의미는 훼손하지 않으면서 더 명료하고 설득력 있게 다듬고, 무엇이 어떻게 좋아졌는지 설명하세요.`,
    input: params.originalText.slice(0, 2000),
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          revised: { type: 'string', description: '개선된 문장/문단' },
          explanation: { type: 'string', description: '핵심 변경 포인트 요약 (2~3문장)' },
        },
        required: ['revised', 'explanation'],
      },
    },
  });

  const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as Record<string, unknown>;
  return {
    revised: truncateStr(parsed.revised, 2500, ''),
    explanation: truncateStr(parsed.explanation, 500, ''),
  };
}
