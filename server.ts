import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

interface ProjectData {
  projectKey: string;
  sessions?: any[];
  categories?: any[];
  responses?: any[];
  appSettings?: any;
  lastUpdated: number;
}

const app = express();
const PORT = 3000;

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Data storage file path
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'projects_store.json');

// In-memory cache
let projectsStore: Record<string, ProjectData> = {};

function initDataStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      projectsStore = JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to load project data store:', err);
    projectsStore = {};
  }
}

function persistDataStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(projectsStore, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist project data store:', err);
  }
}

initDataStore();

// --- API Routes ---

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Normalize project key (trim, uppercase, fallback to DEFAULT)
function sanitizeKey(key: string): string {
  if (!key) return 'DEFAULT';
  const clean = key.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
  return clean || 'DEFAULT';
}

// Get project state
app.get('/api/projects/:projectKey', (req, res) => {
  const projectKey = sanitizeKey(req.params.projectKey);
  const data = projectsStore[projectKey];

  if (!data) {
    return res.json({
      exists: false,
      projectKey,
      lastUpdated: 0,
      sessions: null,
      categories: null,
      responses: [],
      appSettings: null,
    });
  }

  res.json({
    exists: true,
    projectKey,
    lastUpdated: data.lastUpdated || Date.now(),
    sessions: data.sessions || null,
    categories: data.categories || null,
    responses: data.responses || [],
    appSettings: data.appSettings || null,
  });
});

// Push single response
app.post('/api/projects/:projectKey/responses', (req, res) => {
  const projectKey = sanitizeKey(req.params.projectKey);
  const newResponse = req.body;

  if (!newResponse || !newResponse.id) {
    return res.status(400).json({ error: 'Invalid response payload' });
  }

  if (!projectsStore[projectKey]) {
    projectsStore[projectKey] = {
      projectKey,
      responses: [],
      lastUpdated: Date.now(),
    };
  }

  const project = projectsStore[projectKey];
  const responses = project.responses || [];

  // Deduplicate by ID
  const existingIdx = responses.findIndex((r: any) => r.id === newResponse.id);
  if (existingIdx >= 0) {
    responses[existingIdx] = newResponse;
  } else {
    responses.unshift(newResponse);
  }

  project.responses = responses;
  project.lastUpdated = Date.now();
  persistDataStore();

  res.json({
    success: true,
    projectKey,
    totalResponses: responses.length,
    lastUpdated: project.lastUpdated,
  });
});

// Full Sync: Sync entire project state (sessions, responses, categories, settings)
app.post('/api/projects/:projectKey/sync', (req, res) => {
  const projectKey = sanitizeKey(req.params.projectKey);
  const { sessions, categories, responses, appSettings } = req.body || {};

  const current = projectsStore[projectKey] || {
    projectKey,
    responses: [],
    lastUpdated: 0,
  };

  if (Array.isArray(sessions)) {
    current.sessions = sessions;
  }
  if (Array.isArray(categories)) {
    current.categories = categories;
  }
  if (appSettings) {
    current.appSettings = appSettings;
  }

  // Merge responses cleanly by id
  if (Array.isArray(responses)) {
    const existingMap = new Map<string, any>();
    (current.responses || []).forEach((r: any) => existingMap.set(r.id, r));
    responses.forEach((r: any) => {
      if (r && r.id) existingMap.set(r.id, r);
    });
    // Sort descending by timestamp/id
    current.responses = Array.from(existingMap.values()).sort((a: any, b: any) => {
      return (b.timestamp || '').localeCompare(a.timestamp || '');
    });
  }

  current.lastUpdated = Date.now();
  projectsStore[projectKey] = current;
  persistDataStore();

  res.json({
    success: true,
    projectKey,
    lastUpdated: current.lastUpdated,
    totalResponses: (current.responses || []).length,
    sessionsCount: (current.sessions || []).length,
  });
});

// Reset project responses
app.post('/api/projects/:projectKey/reset-responses', (req, res) => {
  const projectKey = sanitizeKey(req.params.projectKey);
  if (projectsStore[projectKey]) {
    projectsStore[projectKey].responses = [];
    projectsStore[projectKey].lastUpdated = Date.now();
    persistDataStore();
  }
  res.json({ success: true, projectKey });
});

// Start Server with Vite / Static
async function startServer() {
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
    console.log(`[Mind Attendance Server] running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
