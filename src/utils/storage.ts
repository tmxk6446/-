import { AppSettings, EmotionCategory, ResponseRecord, Session, StudentMatchedPair } from '../types';
import { DEFAULT_CATEGORIES, DEFAULT_SESSIONS, INITIAL_SAMPLE_RESPONSES } from '../data/defaultData';

const STORAGE_KEYS = {
  SESSIONS: 'mind_attendance_sessions_v1',
  CATEGORIES: 'mind_attendance_categories_v1',
  RESPONSES: 'mind_attendance_responses_v1',
  SETTINGS: 'mind_attendance_settings_v1',
  ACTIVE_SESSION_ID: 'mind_attendance_active_session_v1',
  PROJECT_KEY: 'mind_attendance_project_key_v1',
  LAST_SYNC: 'mind_attendance_last_sync_v1',
};

// URL Query Param checker for ?project=...
export function getProjectKeyFromUrl(): string | null {
  try {
    if (typeof window !== 'undefined' && window.location.search) {
      const params = new URLSearchParams(window.location.search);
      const proj = params.get('project') || params.get('p');
      if (proj && proj.trim()) {
        return proj.trim().toUpperCase();
      }
    }
  } catch (e) {
    // Ignore URL parse error
  }
  return null;
}

export function getProjectKey(): string {
  try {
    const urlKey = getProjectKeyFromUrl();
    if (urlKey) {
      localStorage.setItem(STORAGE_KEYS.PROJECT_KEY, urlKey);
      return urlKey;
    }
    const stored = localStorage.getItem(STORAGE_KEYS.PROJECT_KEY);
    if (stored && stored.trim()) {
      return stored.trim().toUpperCase();
    }
    const settings = getAppSettings();
    if (settings.projectKey && settings.projectKey.trim()) {
      return settings.projectKey.trim().toUpperCase();
    }
    return 'DEFAULT';
  } catch (e) {
    return 'DEFAULT';
  }
}

export function setProjectKey(newKey: string): void {
  const sanitized = (newKey || 'DEFAULT').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
  localStorage.setItem(STORAGE_KEYS.PROJECT_KEY, sanitized);
  
  const currentSettings = getAppSettings();
  currentSettings.projectKey = sanitized;
  saveAppSettings(currentSettings);

  // Trigger sync with server immediately
  syncWithServer(sanitized).catch(err => console.warn('Sync on key change failed:', err));
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
}

// Multi-Device Server Sync Helpers
export async function syncWithServer(targetKey?: string): Promise<{ success: boolean; updated: boolean; count: number }> {
  const key = targetKey || getProjectKey();
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(key)}`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();

    let hasChanges = false;

    // Merge sessions if server has newer
    if (Array.isArray(data.sessions) && data.sessions.length > 0) {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(data.sessions));
      hasChanges = true;
    }

    // Merge categories if server has them
    if (Array.isArray(data.categories) && data.categories.length > 0) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(data.categories));
      hasChanges = true;
    }

    // Merge responses
    const localResponses = getResponses();
    const serverResponses: ResponseRecord[] = data.responses || [];

    const map = new Map<string, ResponseRecord>();
    // Add local first
    localResponses.forEach(r => map.set(r.id, r));
    // Add server responses (server is authoritative)
    serverResponses.forEach(r => map.set(r.id, r));

    const merged = Array.from(map.values()).sort((a, b) => {
      return (b.timestamp || '').localeCompare(a.timestamp || '');
    });

    if (merged.length !== localResponses.length || serverResponses.length > 0) {
      localStorage.setItem(STORAGE_KEYS.RESPONSES, JSON.stringify(merged));
      hasChanges = true;
    }

    // If server was empty and we have local data, push local data to server
    if (!data.exists && (localResponses.length > 0 || getSessions().length > 0)) {
      pushFullStateToServer(key).catch(e => console.warn('Initial push error:', e));
    }

    localStorage.setItem(STORAGE_KEYS.LAST_SYNC, String(Date.now()));
    
    if (hasChanges) {
      window.dispatchEvent(new CustomEvent('mind_attendance_update'));
    }

    return { success: true, updated: hasChanges, count: merged.length };
  } catch (err) {
    console.warn('[Sync Server Offline / Local fallback active]:', err);
    return { success: false, updated: false, count: getResponses().length };
  }
}

export async function pushResponseToServer(record: ResponseRecord, targetKey?: string): Promise<boolean> {
  const key = targetKey || getProjectKey();
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(key)}/responses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    return res.ok;
  } catch (err) {
    console.warn('Failed to push response to server:', err);
    return false;
  }
}

export async function pushFullStateToServer(targetKey?: string): Promise<boolean> {
  const key = targetKey || getProjectKey();
  try {
    const payload = {
      sessions: getSessions(),
      categories: getCategories(),
      responses: getResponses(),
      appSettings: getAppSettings(),
    };
    const res = await fetch(`/api/projects/${encodeURIComponent(key)}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch (err) {
    console.warn('Failed to push full state to server:', err);
    return false;
  }
}

// Sessions
export function getSessions(): Session[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(DEFAULT_SESSIONS));
      return DEFAULT_SESSIONS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load sessions from storage', e);
    return DEFAULT_SESSIONS;
  }
}

export function saveSessions(sessions: Session[]): void {
  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
  pushFullStateToServer().catch(e => console.warn('Background state push error:', e));
}

export function getActiveSessionId(): string {
  const stored = localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION_ID);
  if (stored) return stored;
  const sessions = getSessions();
  return sessions.length > 0 ? sessions[0].id : '';
}

export function setActiveSessionId(sessionId: string): void {
  localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION_ID, sessionId);
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
}

// Categories & Emotion Dictionary
export function getCategories(): EmotionCategory[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load categories', e);
    return DEFAULT_CATEGORIES;
  }
}

export function saveCategories(categories: EmotionCategory[]): void {
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
}

export function resetCategoriesToDefault(): EmotionCategory[] {
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
  return DEFAULT_CATEGORIES;
}

// Responses
export function getResponses(): ResponseRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RESPONSES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.RESPONSES, JSON.stringify(INITIAL_SAMPLE_RESPONSES));
      return INITIAL_SAMPLE_RESPONSES;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load responses', e);
    return INITIAL_SAMPLE_RESPONSES;
  }
}

export function saveResponses(responses: ResponseRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.RESPONSES, JSON.stringify(responses));
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
}

export async function addResponse(record: Omit<ResponseRecord, 'id' | 'timestamp' | 'date'>): Promise<ResponseRecord> {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  const fullRecord: ResponseRecord = {
    ...record,
    id: `resp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    timestamp: `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`,
    date: `${yyyy}-${mm}-${dd}`,
  };

  const existing = getResponses();
  const updated = [fullRecord, ...existing];
  saveResponses(updated);

  // 1) Push to real-time Cloud Server Sync
  pushResponseToServer(fullRecord).catch(err => {
    console.warn('Real-time server sync push error (non-fatal):', err);
  });

  // 2) If webhook is configured, send to Google Apps Script
  const settings = getAppSettings();
  if (settings.googleSheetWebhookUrl) {
    sendToGoogleSheetWebhook(settings.googleSheetWebhookUrl, fullRecord).catch(err => {
      console.warn('Webhook sync error (non-fatal):', err);
    });
  }

  return fullRecord;
}

export function clearAllResponses(): void {
  localStorage.setItem(STORAGE_KEYS.RESPONSES, JSON.stringify([]));
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
}

export function resetResponsesToSample(): void {
  localStorage.setItem(STORAGE_KEYS.RESPONSES, JSON.stringify(INITIAL_SAMPLE_RESPONSES));
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
}

const DEFAULT_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbzNIgW3wlnWRTwCEXmY3DRf1w56teFxGBW2Kfq7uXdySM9hu15w7IfDxNt-6ELnp1BGHw/exec';

// App Settings
export function getAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      const def: AppSettings = {
        teacherPin: '1234',
        organizationName: '마음 출석부 교육 센터',
        googleSheetWebhookUrl: DEFAULT_WEBHOOK_URL,
        projectKey: 'DEFAULT',
      };
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(def));
      return def;
    }
    const parsed = JSON.parse(raw);
    if (!parsed.googleSheetWebhookUrl) {
      parsed.googleSheetWebhookUrl = DEFAULT_WEBHOOK_URL;
    }
    if (!parsed.projectKey) {
      parsed.projectKey = 'DEFAULT';
    }
    return parsed;
  } catch (e) {
    return { teacherPin: '1234', organizationName: '마음 출석부 교육 센터', googleSheetWebhookUrl: DEFAULT_WEBHOOK_URL, projectKey: 'DEFAULT' };
  }
}

export function saveAppSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  window.dispatchEvent(new CustomEvent('mind_attendance_update'));
}

// Webhook Sender to Google Apps Script
export async function sendToGoogleSheetWebhook(webhookUrl: string, record: ResponseRecord): Promise<{ success: boolean; message?: string }> {
  try {
    const payload = {
      action: 'ADD_RESPONSE',
      timestamp: record.timestamp,
      date: record.date,
      sessionTitle: record.sessionTitle,
      studentName: record.studentName,
      stage: record.stage,
      categoryCode: record.categoryCode,
      categoryId: record.categoryId,
      emotion: record.emotion,
      emotionEmoji: record.emotionEmoji || '✨',
      comment: record.comment || '',
    };

    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors', // standard for GAS web app endpoints
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    return { success: true };
  } catch (error) {
    console.error('Google Sheet Webhook Post Failed:', error);
    return { success: false, message: String(error) };
  }
}

// Batch sync all records to webhook
export async function syncAllResponsesToWebhook(webhookUrl: string, records: ResponseRecord[]): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    let sentCount = 0;
    for (const record of records) {
      await sendToGoogleSheetWebhook(webhookUrl, record);
      sentCount++;
      // Brief stagger to prevent hammering
      await new Promise((r) => setTimeout(r, 80));
    }
    return { success: true, count: sentCount };
  } catch (err) {
    return { success: false, count: 0, error: String(err) };
  }
}

// Matched Pair Helper (Pre & Post by Student & Session)
export function getMatchedPairsForSession(sessionId: string, dateFilter?: string): StudentMatchedPair[] {
  const sessions = getSessions();
  const session = sessions.find(s => s.id === sessionId);
  const responses = getResponses().filter(r => r.sessionId === sessionId);

  const students = session ? session.students : Array.from(new Set(responses.map(r => r.studentName)));
  const pairs: StudentMatchedPair[] = [];

  students.forEach(studentName => {
    const studentResponses = responses.filter(r => r.studentName === studentName);
    const beforeResp = studentResponses.find(r => r.stage === '전');
    const afterResp = studentResponses.find(r => r.stage === '후');

    if (beforeResp || afterResp) {
      pairs.push({
        studentName,
        sessionTitle: session ? session.title : (studentResponses[0]?.sessionTitle || ''),
        date: beforeResp?.date || afterResp?.date || new Date().toISOString().split('T')[0],
        before: beforeResp,
        after: afterResp,
      });
    }
  });

  return pairs;
}

// CSV Export (Excel UTF-8 BOM)
export function exportResponsesToCSV(records: ResponseRecord[], sessionTitle?: string): void {
  const headers = ['타임스탬프', '날짜', '수업명', '이름', '구분(전/후)', '감정 카테고리', '상세 감정', '주관식 멘트(기대/소감)'];
  
  const rows = records.map(r => [
    `"${r.timestamp}"`,
    `"${r.date}"`,
    `"${r.sessionTitle.replace(/"/g, '""')}"`,
    `"${r.studentName.replace(/"/g, '""')}"`,
    `"${r.stage}"`,
    `"${r.categoryCode.replace(/"/g, '""')}"`,
    `"${r.emotion.replace(/"/g, '""')}"`,
    `"${(r.comment || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `마음출석부_기록_${sessionTitle ? sessionTitle.replace(/\s+/g, '_') + '_' : ''}${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Generate Google Apps Script (GAS) Code Template
export function generateGASCode(): string {
  return `/**
 * ==========================================================
 * [마음 출석부] Google Apps Script (GAS) 백엔드 자동 수신 스크립트
 * ==========================================================
 * 
 * [설치 방법]
 * 1. 구글 드라이브에서 새 'Google 스프레드시트'를 생성합니다.
 * 2. 상단 메뉴 [확장 프로그램] > [Apps Script]를 클릭합니다.
 * 3. 기존 코드를 모두 지우고 이 스크립트를 전체 복사하여 붙여넣습니다.
 * 4. 상단 [초기 설정 실행] 함수 선택 후 [실행] 버튼을 눌러 시트를 자동 생성합니다.
 * 5. 우측 상단 [배포] > [새 배포] > [웹 앱] 선택:
 *    - 설명: 마음 출석부 Webhook
 *    - 다음 사용자로 실행: 나(My account)
 *    - 액세스 권한: 모든 사용자 (Anyone)
 * 6. 생성된 '웹 앱 URL'을 복사하여 마음 출석부 관리자 페이지 [구글 시트 연동]에 붙여넣으세요!
 */

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Sheet 1: 응답 기록 (Responses)
  var sheet1 = ss.getSheetByName("응답 기록 (Responses)") || ss.insertSheet("응답 기록 (Responses)");
  sheet1.clear();
  sheet1.appendRow(["타임스탬프", "날짜", "수업명", "이름", "구분", "감정 카테고리", "상세 감정", "주관식 멘트(기대/소감)"]);
  sheet1.getRange("A1:H1").setBackground("#f1f5f9").setFontWeight("bold");
  sheet1.setFrozenRows(1);

  // Sheet 2: 명단 관리 (Roster)
  var sheet2 = ss.getSheetByName("명단 관리 (Roster)") || ss.insertSheet("명단 관리 (Roster)");
  sheet2.clear();
  sheet2.appendRow(["수업명", "참여자 명단"]);
  sheet2.appendRow(["2026 에듀테크 직무연수", "김지수, 이도현, 박서준, 정수아, 최민우, 강하은, 조예준"]);
  sheet2.getRange("A1:B1").setBackground("#f1f5f9").setFontWeight("bold");

  // Sheet 3: 감정 사전 (Emotion Dictionary)
  var sheet3 = ss.getSheetByName("감정 사전 (Emotion Dictionary)") || ss.insertSheet("감정 사전 (Emotion Dictionary)");
  sheet3.clear();
  sheet3.appendRow(["카테고리", "감정 단어"]);
  var sampleEmotions = [
    ["A. 긍정과 에너지", "설레는, 기대되는, 의욕적인, 즐거운, 활기찬, 궁금한, 자신감 있는, 상쾌한, 행복한, 뿌듯한, 반가운, 열정적인, 감사한, 편안한, 집중되는, 보람찬, 이해된"],
    ["B. 차분과 평온", "평온한, 담담한, 진지한, 여유로운, 무난한, 조용한, 생각에 잠긴, 차분한, 안정된, 그저 그런, 수용적인, 신중한, 담백한, 평범한, 멍한"],
    ["C. 피로와 긴장", "피곤한, 졸린, 긴장되는, 걱정되는, 막막한, 어색한, 부담스러운, 지친, 예민한, 혼란스러운, 서툰, 쉬고 싶은, 불안한, 힘든, 조심스러운"]
  ];
  sampleEmotions.forEach(function(row) { sheet3.appendRow(row); });
  sheet3.getRange("A1:B1").setBackground("#f1f5f9").setFontWeight("bold");

  SpreadsheetApp.flush();
}

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("응답 기록 (Responses)") || ss.getActiveSheet();
    var data = JSON.parse(e.postData.contents);

    sheet.appendRow([
      data.timestamp || new Date(),
      data.date || new Date().toISOString().split('T')[0],
      data.sessionTitle || "수업",
      data.studentName || "익명",
      data.stage || "전",
      data.categoryCode || "",
      data.emotion || "",
      data.comment || ""
    ]);

    return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput("마음 출석부 Webhook API가 정상 작동 중입니다.")
    .setMimeType(ContentService.MimeType.TEXT);
}
`;
}
