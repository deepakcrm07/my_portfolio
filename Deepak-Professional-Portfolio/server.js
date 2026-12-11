'use strict';

require('dotenv').config();
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const express = require('express');
const helmet = require('helmet');
const mysql = require('mysql2/promise');
const { rateLimit } = require('express-rate-limit');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || '');
const SSL_ENABLED = String(process.env.TIDB_ENABLE_SSL ?? 'true').toLowerCase() !== 'false';
const TIDB_CONFIGURED = Boolean(process.env.TIDB_HOST && process.env.TIDB_USER && process.env.TIDB_DATABASE);

if (!ADMIN_EMAIL || ADMIN_PASSWORD.length < 12 || /replace-with|change-me/i.test(ADMIN_PASSWORD)) {
  throw new Error('Set a real ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters in your host environment.');
}
if (!TIDB_CONFIGURED && process.env.NODE_ENV === 'production') {
  throw new Error('Set TIDB_HOST, TIDB_USER, TIDB_PASSWORD and TIDB_DATABASE in your host environment.');
}

const pool = TIDB_CONFIGURED ? mysql.createPool({
  host: process.env.TIDB_HOST,
  port: Number(process.env.TIDB_PORT || 4000),
  user: process.env.TIDB_USER,
  password: process.env.TIDB_PASSWORD || '',
  database: process.env.TIDB_DATABASE,
  ssl: SSL_ENABLED ? {
    minVersion: 'TLSv1.2',
    ...(process.env.TIDB_CA_PATH ? { ca: fs.readFileSync(process.env.TIDB_CA_PATH) } : {})
  } : undefined,
  waitForConnections: true,
  connectionLimit: 8,
  maxIdle: 4,
  idleTimeout: 60000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  timezone: 'Z'
}) : null;

const seed = {
  profile: {
    name: 'Deepak',
    role: 'Computer Science Engineer · Full-stack Developer',
    location: '',
    email: 'deepaktech8798@gmail.com',
    phone: '8860052182',
    headline: 'I turn ideas into useful software.',
    bio: 'I build responsive web applications with thoughtful interfaces, reliable APIs and data-driven features. My work spans Java, React, Node.js, Express and relational databases, with a growing interest in cloud and AI-powered products.',
    about: 'I am a Computer Science & Engineering graduate from SR Institute of Management and Technology, Lucknow. I enjoy solving practical problems with clean, usable software—from student platforms to e-commerce experiences. I care about the details that make a product feel complete: clear interfaces, dependable backend flows and a smooth experience on every screen.',
    avatar: '',
    status: '',
    statusVisible: false,
    cardCopy: { label: 'BUILDING WITH PURPOSE', index: 'DEV', kicker: 'CURRENTLY EXPLORING', exploring: 'Web · Cloud · AI', stack: 'React · Node · SQL', note: 'From concept\nto launch', caption: 'A LITTLE LOGIC. A LOT OF CURIOSITY.' },
    linkedin: '',
    github: '',
    website: ''
  },
  highlights: [
    { label: 'Projects', value: '03', note: 'Built end to end' },
    { label: 'CGPA', value: '7.23', note: 'B.Tech CSE' },
    { label: 'Internship', value: '06 weeks', note: 'Web app development' }
  ],
  gallery: [],
  gallerySettings: { visible: true, kicker: 'COLLECTED MOMENTS', eyebrow: 'A life in frames', heading: 'Moments along\nthe way.', description: 'A personal gallery of projects, places and memories.', interval: 5000 },
  projects: [
    { id: 'college-erp', name: 'College ERP Management System', category: 'Campus platform', summary: 'A centralized ERP concept for student records, attendance, examinations and faculty information.', details: 'Designed to bring everyday academic workflows into one organized platform. The project focuses on structured records and a practical, easy-to-navigate interface.', technologies: ['Java', 'MySQL', 'HTML', 'CSS', 'JavaScript'], liveUrl: '', repoUrl: '', image: '', featured: true },
    { id: 'ecommerce', name: 'E-commerce Website', category: 'Commerce experience', summary: 'A responsive shopping platform with secure sign-in, a product catalogue, cart management and payment gateway integration.', details: 'Built a full-stack commerce experience using a React frontend and a Node.js/Express backend connected to MySQL.', technologies: ['React', 'Node.js', 'Express.js', 'MySQL'], liveUrl: '', repoUrl: '', image: '', featured: true },
    { id: 'study-material', name: 'Study Material Web App', category: 'Learning resource', summary: 'A categorized study library that helps students find learning materials and notes more easily.', details: 'Created a focused web app for organizing study materials and notes by category, using a PHP and MySQL backend.', technologies: ['PHP', 'MySQL', 'HTML', 'CSS', 'JavaScript'], liveUrl: '', repoUrl: '', image: '', featured: true }
  ],
  education: [
    { id: 'btech', qualification: 'B.Tech in Computer Science & Engineering', institution: 'SR Institute of Management and Technology', location: 'Lucknow', period: '2022 – 2026', result: 'CGPA 7.23', details: 'Core focus: software engineering, databases, data structures and web development.' },
    { id: 'intermediate', qualification: 'Intermediate (12th)', institution: 'Saraswati Vidhya Mandir Inter College', location: 'Mahoba, Uttar Pradesh', period: '2022', result: '68%', details: 'UP Board' },
    { id: 'high-school', qualification: 'High School (10th)', institution: 'Shree Bala Ji Adarsh High School', location: 'Mudhahri, Uttar Pradesh', period: '2020', result: '87%', details: 'UP Board' }
  ],
  experience: [
    { id: 'web-intern', role: 'Web App Development Intern', organization: '', period: '6 weeks', location: '', summary: 'Worked on responsive, dynamic web applications using React, Node.js and MySQL.', points: ['Improved frontend responsiveness and usability', 'Integrated backend APIs with web interfaces', 'Applied deployment and software development best practices'] }
  ],
  skillGroups: [
    { id: 'languages', name: 'Programming languages', items: ['Java', 'C', 'Python'] },
    { id: 'web', name: 'Web development', items: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express.js'] },
    { id: 'data', name: 'Databases', items: ['MySQL', 'Oracle'] },
    { id: 'tools', name: 'Tools & platforms', items: ['GitHub', 'VS Code', 'Postman'] },
    { id: 'foundations', name: 'Computer science foundations', items: ['Data structures', 'OOP', 'Operating systems', 'Computer networks', 'DBMS', 'Software engineering'] }
  ],
  certifications: [
    { id: 'genai-udemy', name: 'Generative AI', issuer: 'Udemy', date: '', image: '', credentialUrl: '' },
    { id: 'java-gfg', name: 'Java Online Course', issuer: 'GeeksforGeeks', date: '', image: '', credentialUrl: '' },
    { id: 'flutter-udemy', name: 'Flutter Web Development', issuer: 'Udemy', date: '', image: '', credentialUrl: '' },
    { id: 'powerbi', name: '30-Days Power BI Micro Course', issuer: 'eLearning Platform', date: '', image: '', credentialUrl: '' },
    { id: 'html-course', name: 'HTML Full Course', issuer: 'Additional training', date: '', image: '', credentialUrl: '' },
    { id: 'software-workshop', name: 'Workshop on Software Development', issuer: 'Workshop', date: '', image: '', credentialUrl: '' },
    { id: 'agile-seminar', name: 'Seminar on Agile Methodologies', issuer: 'Seminar', date: '', image: '', credentialUrl: '' },
    { id: 'daily-quiz', name: 'Daily Quiz on Unstop', issuer: 'Unstop', date: '', image: '', credentialUrl: '' }
  ],
  achievements: [],
  sports: [],
  interests: ['Chess', 'Reading biographies', 'Cooking & experimenting with new dishes'],
  customSections: [],
  appearance: {
    sections: {
      hero: { color: '#101a2b', image: '' },
      about: { color: '#f5f6f2', image: '' },
      projects: { color: '#eef2ed', image: '' },
      experience: { color: '#f7f7f3', image: '' },
      education: { color: '#eef2ed', image: '' },
      skills: { color: '#101a2b', image: '' },
      certifications: { color: '#f7f7f3', image: '' },
      achievements: { color: '#eef2ed', image: '' },
      gallery: { color: '#101a2b', text: '#f5f6ef', image: '' },
      sports: { color: '#f5f6f2', image: '' },
      interests: { color: '#f5f6f2', image: '' },
      contact: { color: '#101a2b', image: '' }
    },
    accent: '#c4f06b',
    font: 'Manrope'
  },
  settings: { siteTitle: 'Deepak | Software Developer', tagline: 'Computer Science Engineer · Full-stack Developer', showResume: true, resume: { file: '', filename: 'Deepak-Resume.pdf', label: 'Download résumé' } }
};

const adminSalt = crypto.randomBytes(16);
const adminHash = crypto.scryptSync(ADMIN_PASSWORD, adminSalt, 64);
const sessionCookie = 'deepak_portfolio_admin';
const sessionTtlSeconds = 12 * 60 * 60;
const sessions = new Map();
const localContentPath = path.join(__dirname, 'data', 'local-content.json');
let localMode = false;
let localContent = null;
let localUpdatedAt = null;

app.disable('x-powered-by');
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      imgSrc: ["'self'", 'data:', 'https:'], fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'], connectSrc: ["'self'"],
      objectSrc: ["'none'"], baseUri: ["'self'"], frameAncestors: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));
app.use(express.json({ limit: '4mb' }));

function parseCookies(header = '') {
  const result = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) result[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return result;
}

function sameOrigin(req, res, next) {
  const origin = req.get('origin');
  if (!origin) return res.status(403).json({ error: 'Request origin missing.' });
  try {
    if (new URL(origin).host !== req.get('host')) return res.status(403).json({ error: 'Cross-site request blocked.' });
  } catch { return res.status(403).json({ error: 'Invalid request origin.' }); }
  next();
}

async function adminOnly(req, res, next) {
  try {
    const token = parseCookies(req.headers.cookie)[sessionCookie];
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return res.status(401).json({ error: 'Please sign in again.' });
    const digest = crypto.createHash('sha256').update(token).digest('hex');
    if (localMode) {
      const expiresAt = sessions.get(digest);
      if (!expiresAt || expiresAt <= Date.now()) {
        sessions.delete(digest);
        return res.status(401).json({ error: 'Your admin session has expired.' });
      }
    } else {
      const [rows] = await pool.execute('SELECT token_hash FROM portfolio_admin_sessions WHERE token_hash=? AND expires_at > UTC_TIMESTAMP() LIMIT 1', [digest]);
      if (!rows.length) return res.status(401).json({ error: 'Your admin session has expired.' });
    }
    req.sessionDigest = digest;
    next();
  } catch (error) { next(error); }
}

function normaliseContent(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !value.profile || !Array.isArray(value.projects)) {
    const error = new Error('Portfolio data is incomplete.'); error.status = 400; throw error;
  }
  if (!String(value.profile.name || '').trim()) { const error = new Error('Your name is required.'); error.status = 400; throw error; }
  const encoded = JSON.stringify(value);
  if (Buffer.byteLength(encoded, 'utf8') > 3_500_000) { const error = new Error('Portfolio content is too large. Reduce the size of uploaded images.'); error.status = 413; throw error; }
  return encoded;
}

function matchesStarterContent(value) {
  const candidate = structuredClone(value);
  const baseline = structuredClone(seed);
  delete candidate.sports;
  delete baseline.sports;
  if (candidate.appearance?.sections) delete candidate.appearance.sections.sports;
  if (baseline.appearance?.sections) delete baseline.appearance.sections.sports;
  return isDeepStrictEqual(candidate, baseline);
}

function readLocalContent() {
  if (!fs.existsSync(localContentPath)) return null;
  const parsed = JSON.parse(fs.readFileSync(localContentPath, 'utf8'));
  const upgraded = {
    ...seed,
    ...parsed,
    profile: { ...seed.profile, ...(parsed.profile || {}) },
    gallerySettings: { ...seed.gallerySettings, ...(parsed.gallerySettings || {}) },
    settings: { ...seed.settings, ...(parsed.settings || {}), resume: { ...seed.settings.resume, ...(parsed.settings?.resume || {}) } },
    sports: Array.isArray(parsed.sports) ? parsed.sports : [],
    gallery: Array.isArray(parsed.gallery) ? parsed.gallery : [],
    appearance: {
      ...seed.appearance,
      ...(parsed.appearance || {}),
      sections: { ...seed.appearance.sections, ...(parsed.appearance?.sections || {}) }
    }
  };
  normaliseContent(upgraded);
  return upgraded;
}

function writeLocalContent(value) {
  const encoded = normaliseContent(value);
  fs.mkdirSync(path.dirname(localContentPath), { recursive: true });
  fs.writeFileSync(localContentPath, encoded, 'utf8');
  localContent = JSON.parse(encoded);
  localUpdatedAt = new Date().toISOString();
}

function initialiseLocalStorage() {
  const saved = readLocalContent();
  if (saved) {
    writeLocalContent(saved);
  } else {
    writeLocalContent(seed);
  }
}

app.get('/api/health', async (req, res, next) => {
  if (localMode) return res.json({ status: 'degraded', database: 'unavailable', storage: 'local-file' });
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch (error) { next(error); }
});

app.get('/api/content', async (req, res, next) => {
  if (localMode) return res.set('Cache-Control', 'no-store').json({ content: localContent, updatedAt: localUpdatedAt, storageMode: 'local' });
  try {
    const [rows] = await pool.execute('SELECT content, updated_at FROM portfolio_content WHERE id=1');
    if (!rows.length) return res.status(503).json({ error: 'Portfolio content is initializing. Reload in a few seconds.' });
    const stored = rows[0].content;
    const storedContent = typeof stored === 'string' ? JSON.parse(stored) : stored;
    const parsed = {
      ...seed,
      ...storedContent,
      profile: { ...seed.profile, ...(storedContent.profile || {}) },
      gallerySettings: { ...seed.gallerySettings, ...(storedContent.gallerySettings || {}) },
      settings: { ...seed.settings, ...(storedContent.settings || {}), resume: { ...seed.settings.resume, ...(storedContent.settings?.resume || {}) } },
      gallery: Array.isArray(storedContent.gallery) ? storedContent.gallery : [],
      appearance: {
        ...seed.appearance,
        ...(storedContent.appearance || {}),
        sections: { ...seed.appearance.sections, ...(storedContent.appearance?.sections || {}) }
      }
    };
    res.set('Cache-Control', 'no-store').json({ content: parsed, updatedAt: rows[0].updated_at });
  } catch (error) { next(error); }
});

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many sign-in attempts. Please wait 15 minutes and try again.' } });

app.post('/api/admin/login', sameOrigin, loginLimiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (email !== ADMIN_EMAIL || password.length > 200) return res.status(401).json({ error: 'Email or password is incorrect.' });
    const supplied = crypto.scryptSync(password, adminSalt, 64);
    if (!crypto.timingSafeEqual(supplied, adminHash)) return res.status(401).json({ error: 'Email or password is incorrect.' });
    const token = crypto.randomBytes(32).toString('hex');
    const digest = crypto.createHash('sha256').update(token).digest('hex');
    const expires = new Date(Date.now() + sessionTtlSeconds * 1000);
    if (localMode) sessions.set(digest, expires.getTime());
    else await pool.execute('INSERT INTO portfolio_admin_sessions (token_hash, expires_at) VALUES (?, ?)', [digest, expires]);
    res.cookie(sessionCookie, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: sessionTtlSeconds * 1000 });
    res.json({ ok: true, storageMode: localMode ? 'local' : 'tidb' });
  } catch (error) { next(error); }
});

app.get('/api/admin/session', adminOnly, (req, res) => res.json({ authenticated: true, email: ADMIN_EMAIL, storageMode: localMode ? 'local' : 'tidb' }));
app.put('/api/admin/content', sameOrigin, adminOnly, async (req, res, next) => {
  try {
    const encoded = normaliseContent(req.body?.content);
    if (localMode) writeLocalContent(JSON.parse(encoded));
    else await pool.execute('UPDATE portfolio_content SET content=? WHERE id=1', [encoded]);
    res.json({ ok: true, updatedAt: new Date().toISOString(), storageMode: localMode ? 'local' : 'tidb' });
  } catch (error) { next(error); }
});
app.post('/api/admin/logout', sameOrigin, adminOnly, async (req, res, next) => {
  try {
    if (localMode) sessions.delete(req.sessionDigest);
    else await pool.execute('DELETE FROM portfolio_admin_sessions WHERE token_hash=?', [req.sessionDigest]);
    res.clearCookie(sessionCookie, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' });
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.use(express.static(PUBLIC_DIR, { extensions: ['html'], maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0 }));
app.get('/admin', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));
app.get('/admin.html', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));
app.get('*', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error(error.message);
  const status = Number(error.status || error.statusCode) || 500;
  res.status(status).json({ error: status >= 500 ? 'A server error occurred. Please try again.' : error.message });
});

async function initialiseDatabase() {
  if (!pool) throw new Error('TiDB connection values are not configured.');
  await pool.query(`CREATE TABLE IF NOT EXISTS portfolio_content (
    id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
    content JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS portfolio_admin_sessions (
    token_hash CHAR(64) NOT NULL PRIMARY KEY,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_admin_session_expiry (expires_at)
  )`);
  const localSaved = readLocalContent();
  const [contentRows] = await pool.execute('SELECT content FROM portfolio_content WHERE id=1');
  if (!contentRows.length) {
    await pool.execute('INSERT INTO portfolio_content (id, content) VALUES (1, ?)', [JSON.stringify(localSaved || seed)]);
  } else {
    const stored = typeof contentRows[0].content === 'string' ? JSON.parse(contentRows[0].content) : contentRows[0].content;
    if (matchesStarterContent(stored)) {
      const next = localSaved && !isDeepStrictEqual(localSaved, seed) ? localSaved : seed;
      await pool.execute('UPDATE portfolio_content SET content=? WHERE id=1', [JSON.stringify(next)]);
    }
  }
  await pool.execute('DELETE FROM portfolio_admin_sessions WHERE expires_at <= UTC_TIMESTAMP()');
}

async function start() {
  try {
    await initialiseDatabase();
  } catch (error) {
    const detail = error?.message || error?.code || String(error || 'Unknown TiDB startup error');
    if (process.env.NODE_ENV === 'production') throw error;
    localMode = true;
    initialiseLocalStorage();
    console.error(`TiDB is unavailable; admin changes will be saved locally until the connection is restored: ${detail}`);
  }
  const host = localMode ? '127.0.0.1' : '0.0.0.0';
  app.listen(PORT, host, () => console.log(`Deepak portfolio ready on http://${host}:${PORT} (${localMode ? 'local storage' : 'TiDB'})`));
}

start().catch(error => {
  const detail = error?.message || error?.code || String(error || 'Unknown startup error');
  console.error('Could not start portfolio:', detail);
  process.exit(1);
});
