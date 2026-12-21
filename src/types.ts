export type LearnerTrack =
  | 'student_basic'
  | 'student_exam'
  | 'university'
  | 'workplace_report'
  | 'career_essay';

export type CompetencyKey =
  | 'logic'
  | 'evidence'
  | 'expression'
  | 'persuasion'
  | 'alignment';

export type AgentId = 'logic' | 'evidence' | 'expression' | 'alignment';

export interface ScoreMap {
  logic: number;
  evidence: number;
  expression: number;
  persuasion: number;
  alignment: number;
}

export interface AgentFeedback {
  agentId: AgentId;
  agentName: string;
  roleTitle: string;
  score: number;
  verdict: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  actionTip: string;
}

export interface SentenceRewrite {
  original: string;
  revised: string;
  reason: string;
  category: string;
}

export interface NextDrillSuggestion {
  category: CompetencyKey;
  title: string;
  instruction: string;
}

export interface MultiAgentReport {
  masterSummary: string;
  agents: AgentFeedback[];
  sentenceRewrites: SentenceRewrite[];
  sampleRevision: string;
  nextDrill: NextDrillSuggestion;
}

export interface AnalysisResult {
  title: string;
  track: LearnerTrack;
  promptText: string;
  content: string;
  charCount: number;
  overallScore: number;
  gradeLabel: string;
  scores: ScoreMap;
  strengths: string[];
  weaknesses: string[];
  report: MultiAgentReport;
}

export interface SavedEssayRecord extends AnalysisResult {
  id: string;
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface TrainingDrill {
  id: string;
  ownerId: string;
  essayId?: string;
  category: CompetencyKey;
  title: string;
  instruction: string;
  learnerNote: string;
  status: 'pending' | 'completed';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  learnerTrack: LearnerTrack;
  goalStatement: string;
  essayCount: number;
  avgScore: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CoachMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAtMs: number;
}

export interface PromptPassage {
  label: string;
  source: string;
  text: string;
}

export interface CuratedPrompt {
  id: string;
  track: LearnerTrack;
  difficulty: '입문' | '표준' | '심화';
  examCategory?: string;
  title: string;
  promptText: string;
  passages?: PromptPassage[];
  recommendedChars: { min: number; max: number };
  frameworkName: string;
  frameworkSteps: { label: string; guide: string }[];
  rubricFocus: string[];
}
