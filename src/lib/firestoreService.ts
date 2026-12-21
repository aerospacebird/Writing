import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AnalysisResult,
  CoachMessageItem,
  CompetencyKey,
  LearnerTrack,
  SavedEssayRecord,
  TrainingDrill,
  UserProfile,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

const VALID_ID = /^[a-zA-Z0-9_-]{1,128}$/;

function clampStr(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const s = (val ?? '').trim();
  const base = s.length > 0 ? s : fallback;
  return base.length > maxLen ? base.slice(0, maxLen) : base;
}

function clampScore(num: number): number {
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const id = `${prefix}_${Date.now()}_${rand}`;
  return id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

export async function ensureUserProfile(
  uid: string,
  fallbackDisplayName: string
): Promise<UserProfile> {
  if (!VALID_ID.test(uid)) {
    throw new Error('유효하지 않은 사용자 ID입니다.');
  }
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: data.uid,
        displayName: data.displayName,
        learnerTrack: data.learnerTrack as LearnerTrack,
        goalStatement: data.goalStatement || '',
        essayCount: Number(data.essayCount) || 0,
        avgScore: Number(data.avgScore) || 0,
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    }

    const newProfile = {
      uid,
      displayName: clampStr(fallbackDisplayName, 60, '학습자'),
      learnerTrack: 'student_exam' as LearnerTrack,
      goalStatement: '논리적 근거와 명확한 문장으로 설득력 있는 글을 쓰기',
      essayCount: 0,
      avgScore: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return {
      uid,
      displayName: newProfile.displayName,
      learnerTrack: newProfile.learnerTrack,
      goalStatement: newProfile.goalStatement,
      essayCount: 0,
      avgScore: 0,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: { displayName: string; learnerTrack: LearnerTrack; goalStatement: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampStr(updates.displayName, 60, '학습자'),
      learnerTrack: updates.learnerTrack,
      goalStatement: clampStr(updates.goalStatement, 200, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveEssayEvaluation(
  uid: string,
  analysis: AnalysisResult,
  currentProfile: UserProfile
): Promise<SavedEssayRecord> {
  const essayId = makeDocId('essay');
  const essayPath = `users/${uid}/essays/${essayId}`;
  const cleanPayload = {
    ownerId: uid,
    title: clampStr(analysis.title, 140, '논술 답안'),
    track: analysis.track,
    promptText: clampStr(analysis.promptText, 1500, '논제'),
    content: clampStr(analysis.content, 12000),
    charCount: Math.max(1, Math.min(15000, Math.round(analysis.charCount))),
    overallScore: clampScore(analysis.overallScore),
    scores: {
      logic: clampScore(analysis.scores.logic),
      evidence: clampScore(analysis.scores.evidence),
      expression: clampScore(analysis.scores.expression),
      persuasion: clampScore(analysis.scores.persuasion),
      alignment: clampScore(analysis.scores.alignment),
    },
    gradeLabel: clampStr(analysis.gradeLabel, 30, '양호'),
    strengths: analysis.strengths.slice(0, 6).map((s) => clampStr(s, 400)),
    weaknesses: analysis.weaknesses.slice(0, 6).map((s) => clampStr(s, 400)),
    report: {
      masterSummary: clampStr(analysis.report.masterSummary, 3000),
      agents: analysis.report.agents.slice(0, 6).map((a) => ({
        agentId: a.agentId,
        agentName: clampStr(a.agentName, 80),
        roleTitle: clampStr(a.roleTitle, 100),
        score: clampScore(a.score),
        verdict: clampStr(a.verdict, 80),
        summary: clampStr(a.summary, 800),
        strengths: a.strengths.slice(0, 4).map((s) => clampStr(s, 280)),
        weaknesses: a.weaknesses.slice(0, 4).map((s) => clampStr(s, 280)),
        actionTip: clampStr(a.actionTip, 320),
      })),
      sentenceRewrites: analysis.report.sentenceRewrites.slice(0, 8).map((r) => ({
        original: clampStr(r.original, 400),
        revised: clampStr(r.revised, 400),
        reason: clampStr(r.reason, 300),
        category: clampStr(r.category, 30, '윤문'),
      })),
      sampleRevision: clampStr(analysis.report.sampleRevision, 4000),
      nextDrill: {
        category: analysis.report.nextDrill.category,
        title: clampStr(analysis.report.nextDrill.title, 140),
        instruction: clampStr(analysis.report.nextDrill.instruction, 800),
      },
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'essays', essayId), cleanPayload);

    const nextCount = currentProfile.essayCount + 1;
    const nextAvg = Math.round(
      ((currentProfile.avgScore * currentProfile.essayCount + cleanPayload.overallScore) / nextCount) * 10
    ) / 10;

    await updateDoc(doc(db, 'users', uid), {
      essayCount: nextCount,
      avgScore: Math.max(0, Math.min(100, nextAvg)),
      updatedAt: serverTimestamp(),
    });

    return {
      ...analysis,
      title: cleanPayload.title,
      overallScore: cleanPayload.overallScore,
      scores: cleanPayload.scores,
      gradeLabel: cleanPayload.gradeLabel,
      strengths: cleanPayload.strengths,
      weaknesses: cleanPayload.weaknesses,
      report: cleanPayload.report,
      id: essayId,
      ownerId: uid,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, essayPath);
  }
}

export async function listUserEssays(uid: string): Promise<SavedEssayRecord[]> {
  const path = `users/${uid}/essays`;
  try {
    const q = query(
      collection(db, 'users', uid, 'essays'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        title: data.title,
        track: data.track as LearnerTrack,
        promptText: data.promptText,
        content: data.content,
        charCount: Number(data.charCount) || 0,
        overallScore: Number(data.overallScore) || 0,
        scores: data.scores,
        gradeLabel: data.gradeLabel || '',
        strengths: Array.isArray(data.strengths) ? data.strengths : [],
        weaknesses: Array.isArray(data.weaknesses) ? data.weaknesses : [],
        report: data.report,
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteUserEssay(uid: string, essayId: string): Promise<void> {
  const path = `users/${uid}/essays/${essayId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'essays', essayId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createTrainingDrill(
  uid: string,
  params: { essayId?: string; category: CompetencyKey; title: string; instruction: string }
): Promise<TrainingDrill> {
  const drillId = makeDocId('drill');
  const path = `users/${uid}/drills/${drillId}`;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    category: params.category,
    title: clampStr(params.title, 140, '보완 훈련'),
    instruction: clampStr(params.instruction, 800, ''),
    learnerNote: '',
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.essayId && VALID_ID.test(params.essayId)) {
    payload.essayId = params.essayId;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'drills', drillId), payload);
    return {
      id: drillId,
      ownerId: uid,
      essayId: params.essayId,
      category: params.category,
      title: String(payload.title),
      instruction: String(payload.instruction),
      learnerNote: '',
      status: 'pending',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listUserDrills(uid: string): Promise<TrainingDrill[]> {
  const path = `users/${uid}/drills`;
  try {
    const q = query(
      collection(db, 'users', uid, 'drills'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        essayId: data.essayId,
        category: data.category as CompetencyKey,
        title: data.title,
        instruction: data.instruction,
        learnerNote: data.learnerNote || '',
        status: data.status === 'completed' ? 'completed' : 'pending',
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateTrainingDrill(
  uid: string,
  drillId: string,
  learnerNote: string,
  status: 'pending' | 'completed'
): Promise<void> {
  const path = `users/${uid}/drills/${drillId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'drills', drillId), {
      learnerNote: clampStr(learnerNote, 2000),
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteTrainingDrill(uid: string, drillId: string): Promise<void> {
  const path = `users/${uid}/drills/${drillId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'drills', drillId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCoachMessage(
  uid: string,
  essayId: string,
  role: 'user' | 'assistant',
  text: string
): Promise<CoachMessageItem> {
  const msgId = makeDocId('msg');
  const path = `users/${uid}/coachMessages/${msgId}`;
  const cleanText = clampStr(text, 4000, '...');
  try {
    await setDoc(doc(db, 'users', uid, 'coachMessages', msgId), {
      ownerId: uid,
      essayId,
      role,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    return {
      id: msgId,
      role,
      text: cleanText,
      createdAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listCoachMessages(
  uid: string,
  essayId: string
): Promise<CoachMessageItem[]> {
  const path = `users/${uid}/coachMessages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'coachMessages'),
      where('ownerId', '==', uid),
      where('essayId', '==', essayId),
      orderBy('createdAt', 'asc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        role: data.role === 'assistant' ? 'assistant' : 'user',
        text: data.text,
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
