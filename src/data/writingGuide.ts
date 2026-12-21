export interface DailyHabit {
  id: string;
  title: string;
  duration: string;
  level: string;
  purpose: string;
  howTo: string;
  example: string;
}

export interface AdmissionsTrendItem {
  category: string;
  targetExams: string;
  keyRequirement: string;
  scoringTrap: string;
  winningStrategy: string;
}

export interface StageRoutine {
  audience: string;
  weeklyPlan: string[];
  focusTip: string;
}

export const UNIVERSITY_EXAM_CATEGORIES = [
  '전체',
  '인문·사회 통합',
  '법학·정책·LEET',
  '통계·자료해석',
  '과학기술·생명윤리',
  '대학원 연구계획·소논문',
] as const;

export const DAILY_WRITING_HABITS: DailyHabit[] = [
  {
    id: 'habit-summary',
    title: '매일 10분, 사설·논문 초록 3줄 요약하기',
    duration: '10분',
    level: '독해·압축력',
    purpose: '대학·대학원 제시문 독해력과 직장인의 두괄식 보고 역량을 동시에 키우는 가장 확실한 기본기입니다.',
    howTo: '신문 사설, KCI 학술지 초록, 또는 업무 문서를 읽고 ①핵심 주장, ②가장 강한 근거 1개, ③저자의 전제·한계 1개를 각각 한 문장으로 적습니다.',
    example: '“이 글은 ○○를 주장한다. 핵심 근거는 △△이다. 다만 □□ 변수를 간과했다는 한계가 있다.”',
  },
  {
    id: 'habit-paragraph',
    title: '하루 1문단, 주장-근거-반론-재반박 블록 쓰기',
    duration: '15분',
    level: '논리 구조',
    purpose: '장문 1편을 쓰는 부담을 줄이면서도 논증의 밀도를 매일 단련할 수 있습니다.',
    howTo: '주제를 하나 정해 4문장~6문장(약 300~450자)으로 첫 문장에 주장, 이어서 구체 근거, “물론 ~라는 반론이 있다”로 반대 시각, “그러나 ~이므로”로 재반박을 완성합니다.',
    example: '반론을 먼저 정교하게 다뤄주는 습관 하나만 들여도 입시 논술과 임원 보고서의 신뢰도가 크게 올라갑니다.',
  },
  {
    id: 'habit-reverse',
    title: '좋은 글의 문단 구조 역설계하기',
    duration: '10분',
    level: '구조 감각',
    purpose: '명문장을 단순히 베껴 쓰기보다 “왜 이 순서로 배치했는가”를 체화해야 내 글에 적용됩니다.',
    howTo: '잘 쓰인 칼럼·보고서에서 각 문단의 첫 문장만 뽑아 읽고, 문단 사이의 논리 접속(원인→결과, 대조, 사례, 해결)을 메모로 표시해 봅니다.',
    example: '문단마다 역할 이름(문제 정의 / 통계 진단 / 반론 차단 / 대안 제시)을 붙여 보세요.',
  },
  {
    id: 'habit-readaloud',
    title: '소리 내어 읽고 한 문장을 둘로 쪼개기',
    duration: '5분',
    level: '문체·가독성',
    purpose: '눈으로 보면 넘어가는 만연체, 주어·서술어 불일치, 불필요한 조사 중복을 즉시 잡아냅니다.',
    howTo: '작성한 초고를 입 밖으로 읽어 숨이 차는 문장을 표시한 뒤, 마침표를 하나 추가해 60자 이내의 단단한 문장으로 나눕니다.',
    example: '“~에 대한 개선이 이루어져야 할 것으로 판단된다” → “~을 개선해야 한다.”',
  },
  {
    id: 'habit-evidence',
    title: '주장 옆에 숫자·사례 노트 3개씩 쌓기',
    duration: '5분',
    level: '설득력·근거',
    purpose: '막연한 “많은 사람들이”, “점점 심각해진다” 같은 표현을 없애는 유일한 방법은 평소 근거 메모입니다.',
    howTo: '일상에서 본 통계 수치, 정책 사례, 논문 개념, 업무 KPI 변화를 한 줄로 기록하고 어떤 논제(불평등, AI, 고령화, 효율성 등)에 연결할 수 있는지 분류해 둡니다.',
    example: '주 3개만 모아도 한 달이면 12개, 반년이면 시험·보고서에서 바로 꺼낼 수 있는 70개 이상의 무기 라이브러리가 생깁니다.',
  },
];

export const ADMISSIONS_TRENDS: AdmissionsTrendItem[] = [
  {
    category: '인문·사회 통합형',
    targetExams: '상위권 대학 수시·편입, 인문·사회계 대학원',
    keyRequirement: '서로 다른 제시문 (가)·(나)·(다)의 공통 쟁점과 전제 차이를 하나의 기준축으로 분류·통합하는 능력',
    scoringTrap: '제시문을 순서대로 따로 요약하거나, 본인의 배경지식만 나열해 제시문과 단절되는 답안',
    winningStrategy: '“비교 기준(예: 인간관, 책임 주체, 시장 vs 국가)”을 첫 문단에 명시하고 모든 제시문을 그 축 위에 배치하세요.',
  },
  {
    category: '법학·정책·LEET 논술',
    targetExams: '법학전문대학원(로스쿨), 행정·정책대학원',
    keyRequirement: '충돌하는 기본권·공익을 명확한 법리 원칙(비례원칙, 신뢰보호, 형평성 등)으로 형량하고 반론을 방어하는 능력',
    scoringTrap: '감정적 당위(“~해야 마땅하다”)나 어느 한쪽 입장만 옹호하며 상대 주장의 강점을 외면하는 서술',
    winningStrategy: '쟁점 추출 → 양측 논거 공정 재구성 → 판단 기준 선언 → 포섭 및 예외 조항 설계의 4단계 구조를 지키세요.',
  },
  {
    category: '통계·자료해석형',
    targetExams: '경영·경제·사회과학 계열 대학·대학원 입시',
    keyRequirement: '도표·상관계수·회귀 결과에서 평균값 뒤에 숨은 구간별 차이와 교란변수·인과관계 오류를 식별하는 능력',
    scoringTrap: '상관관계를 곧장 인과관계로 단정하거나 표의 수치 중 유리한 일부만 선택 인용하는 오류',
    winningStrategy: '수치 인용 → 패턴 요약 → 한계(표본·교란·체감 구간) 비판 → 추가 검증 설계의 순서로 전개하세요.',
  },
  {
    category: '과학기술·생명윤리형',
    targetExams: '의·치·약·간호, AI·바이오·융합대학원',
    keyRequirement: '기술의 효용·안전성·윤리적 경계(예: 치료 vs 향상, 자율주행 책임, AI 저작권)를 균형 있게 규범화하는 능력',
    scoringTrap: '기술 낙관론이나 막연한 공포론에 치우치고, 이해관계자별 책임 분담 구조를 빠뜨리는 답안',
    winningStrategy: '과학적 사실과 가치 판단을 문장 차원에서 분리하고, 단계적 거버넌스(허용 범위·감시·구제)로 대안을 닫으세요.',
  },
  {
    category: '대학원 연구계획·소논문',
    targetExams: '일반·특수대학원 석·박사 입시, 학부 졸업논문',
    keyRequirement: '막연한 관심사가 아니라 선행연구의 공백(Research Gap)에서 출발한 검증 가능한 연구 질문과 방법론 정합성',
    scoringTrap: '“열심히 연구하겠다” 식의 자기소개서형 포부 나열, 또는 질문과 맞지 않는 과도하게 거창한 연구 범위',
    winningStrategy: '핵심 질문 1개 · 기존 연구 한계 2개 · 분석 자료 및 방법론 · 예상 한계점까지 논리 사슬로 연결하세요.',
  },
];

export const STAGE_ROUTINES: StageRoutine[] = [
  {
    audience: '초·중·고 학생',
    weeklyPlan: [
      '월·수: 짧은 칼럼·비문학 지문 읽고 핵심 주장과 근거 3줄 요약',
      '화·목: 주장-이유-사례 1문단 쓰기 (맞춤법·단문 교정 포함)',
      '금·토: 기출·추천 논제 1편을 타이머에 맞춰 완결 작성 후 멀티에이전트 첨삭',
    ],
    focusTip: '처음부터 잘 쓰려 하지 말고, 분량보다 “첫 문장에 내 답이 드러나는지”부터 훈련하세요.',
  },
  {
    audience: '대학교·대학원 수험생',
    weeklyPlan: [
      '월·수: 출제 경향별 제시문 (가)/(나) 비교 기준표 만들기 (20분)',
      '화·목: 핵심 논증 단락 1개와 예상 반론 재반박 단락 집중 작성',
      '주말: 실제 시험 글자 수·시간으로 1편 완결 후 논리·근거·트랙 심사 에이전트 약점 드릴 수행',
    ],
    focusTip: '초안 작성보다 “첨삭 리포트의 보완점을 반영해 같은 논제를 한 번 더 고쳐 쓰기(리라이팅)”가 점수 상승의 핵심입니다.',
  },
  {
    audience: '직장인·취업준비생',
    weeklyPlan: [
      '평일 1회: 실제 업무 보고서나 회의 안건을 두괄식 3줄 요약으로 먼저 작성',
      '주 1회: 기획안·STAR 경험 초고를 스튜디오에 올려 만연체와 근거 누락 점검',
      '월 2회: 성장 기록 탭에서 반복되는 약점(근거 부족, 표현 중복 등) 개선 추이 확인',
    ],
    focusTip: '의사결정자는 “배경 설명”이 아니라 “결론 → 왜 지금 → 비용과 리스크” 순서를 원합니다.',
  },
];
