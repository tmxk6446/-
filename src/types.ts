export type StageType = '전' | '후';

export type CategoryId = 'positive' | 'calm' | 'fatigue';

export interface EmotionItem {
  id: string;
  name: string;
  emoji: string;
  category: CategoryId;
}

export interface EmotionCategory {
  id: CategoryId;
  code: string; // 'A', 'B', 'C'
  title: string; // '긍정과 에너지', '차분과 평온', '피로와 긴장'
  description: string;
  color: string; // Tailwind color class or hex
  accentColor: string;
  bgLight: string;
  borderLight: string;
  textColor: string;
  defaultEmotions: EmotionItem[];
}

export interface Session {
  id: string;
  title: string;
  instructor?: string;
  date: string;
  students: string[];
  createdAt: string;
  isActive: boolean;
}

export interface ResponseRecord {
  id: string;
  timestamp: string;
  date: string;
  sessionId: string;
  sessionTitle: string;
  studentName: string;
  stage: StageType; // '전' or '후'
  categoryCode: string; // 'A. 긍정과 에너지', 'B. 차분과 평온', 'C. 피로와 긴장'
  categoryId: CategoryId;
  emotion: string;
  emotionEmoji?: string;
  comment: string; // '기대되는 점' (전) or '수업 소감' (후)
}

export interface StudentMatchedPair {
  studentName: string;
  sessionTitle: string;
  date: string;
  before?: ResponseRecord;
  after?: ResponseRecord;
}

export interface AppSettings {
  googleSheetWebhookUrl?: string;
  teacherPin: string; // default "1234"
  organizationName?: string;
  projectKey: string; // Cloud sync room key (e.g. "DEFAULT", "ROOM-2025")
}
