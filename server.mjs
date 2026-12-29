import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HOST = process.env.HOST || '0.0.0.0';
const BASE_PORT = Number(process.env.PORT) || 4173;
const SHOULD_OPEN = process.argv.includes('--open');

const PYTHON_CANDIDATES = [
  process.env.WHISPER_PYTHON,
  'C:\\Users\\sosma\\AppData\\Local\\Programs\\Python\\Python311\\python.exe',
  'python3',
  'python'
].filter(Boolean);

const AUTO_SYNC_SCRIPT = path.join(__dirname, 'auto_sync.py');
const ENV_FILE_PATH = path.join(__dirname, '.env');
const LIBRARY_DIR = path.join(__dirname, 'library');
const WHISPER_CACHE_DIR = path.join(os.homedir(), '.cache', 'whisper');
const MAX_AUDIO_BYTES = 500 * 1024 * 1024; // 500 MB raw audio stream limit
const MAX_COVER_BYTES = 20 * 1024 * 1024; // 20 MB cover image limit
const MAX_LYRICS_BYTES = 2 * 1024 * 1024; // 2 MB lyrics text limit
const MAX_JSON_BODY_BYTES = 52 * 1024 * 1024; // legacy JSON fallback
const WHISPER_TIMEOUT_MS = 15 * 60 * 1000; // 15 min for long tracks/WAV/FLAC
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const pendingLyricsMap = new Map(); // id -> { path, expiresAt }

try { fs.mkdirSync(LIBRARY_DIR, { recursive: true }); } catch {}

function safeLibraryId(raw) {
  const s = String(raw || '').trim();
  return /^[a-zA-Z0-9_-]{6,64}$/.test(s) ? s : '';
}

function generateLibraryId() {
  return `trk_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

function sanitizeImageExt(fileName) {
  const ext = path.extname(String(fileName || '')).toLowerCase();
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  return allowed.includes(ext) ? ext : '.jpg';
}

function sanitizeVideoExt(fileName) {
  const ext = path.extname(String(fileName || '')).toLowerCase();
  const allowed = ['.mp4', '.webm', '.mov', '.mkv'];
  return allowed.includes(ext) ? ext : '.mp4';
}

function getLibraryItemDir(id) {
  return path.join(LIBRARY_DIR, id);
}

function readLibraryMeta(id) {
  const metaPath = path.join(getLibraryItemDir(id), 'meta.json');
  if (!fs.existsSync(metaPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
  } catch {
    return null;
  }
}

function writeLibraryMeta(id, meta) {
  const dir = getLibraryItemDir(id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf-8');
}

function listLibraryItems() {
  const items = [];
  if (!fs.existsSync(LIBRARY_DIR)) return items;
  for (const entry of fs.readdirSync(LIBRARY_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const id = safeLibraryId(entry.name);
    if (!id) continue;
    const meta = readLibraryMeta(id);
    if (meta) items.push(meta);
  }
  items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return items;
}

function streamFileWithRange(req, res, filePath, contentType) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      sendJson(res, 404, { ok: false, error: 'Fayl tapılmadı.' });
      return;
    }
    const total = stats.size;
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
      if (m) {
        let start = m[1] === '' ? 0 : parseInt(m[1], 10);
        let end = m[2] === '' ? total - 1 : parseInt(m[2], 10);
        if (m[1] === '' && m[2] !== '') {
          const suffix = parseInt(m[2], 10);
          start = Math.max(0, total - suffix);
          end = total - 1;
        }
        if (start >= total || start > end || Number.isNaN(start) || Number.isNaN(end)) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` });
          res.end();
          return;
        }
        end = Math.min(end, total - 1);
        res.writeHead(206, {
          'Content-Type': contentType,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(end - start + 1),
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff'
        });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(total),
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(filePath).pipe(res);
  });
}

async function handleLibrarySaveMeta(req, res) {
  let body;
  try {
    body = await readJsonBody(req, 4 * 1024 * 1024);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Məlumat formatı yanlışdır.' });
    return;
  }
  const now = Date.now();
  const id = safeLibraryId(body.id) || generateLibraryId();
  const existing = readLibraryMeta(id) || {};
  const meta = {
    id,
    title: String(body.title ?? existing.title ?? 'Adsız Mahnı').trim().slice(0, 160) || 'Adsız Mahnı',
    artist: String(body.artist ?? existing.artist ?? 'İfaçı Adı').trim().slice(0, 160) || 'İfaçı Adı',
    collection: String(body.collection ?? existing.collection ?? 'Ümumi').trim().slice(0, 60) || 'Ümumi',
    favorite: Boolean(body.favorite ?? existing.favorite ?? false),
    duration: Number.isFinite(Number(body.duration)) ? Number(body.duration) : (existing.duration || 0),
    lrc: typeof body.lrc === 'string' ? body.lrc : (existing.lrc || ''),
    settings: (body.settings && typeof body.settings === 'object') ? body.settings : (existing.settings || {}),
    audioExt: existing.audioExt || '',
    audioName: existing.audioName || '',
    audioSize: existing.audioSize || 0,
    coverExt: existing.coverExt || '',
    videoExt: existing.videoExt || '',
    hasAudio: Boolean(existing.hasAudio),
    hasCover: Boolean(existing.hasCover),
    hasVideo: Boolean(existing.hasVideo),
    createdAt: existing.createdAt || now,
    updatedAt: now
  };
  writeLibraryMeta(id, meta);
  sendJson(res, 200, { ok: true, item: meta });
}

async function handleLibraryFileUpload(req, res, idRaw, kind) {
  const id = safeLibraryId(idRaw);
  if (!id || !['audio', 'cover', 'video'].includes(kind)) {
    sendJson(res, 400, { ok: false, error: 'Yanlış kitabxana sorğusu.' });
    return;
  }
  const meta = readLibraryMeta(id);
  if (!meta) {
    sendJson(res, 404, { ok: false, error: 'Mahnı kitabxanada tapılmadı.' });
    return;
  }
  req.setTimeout(0);
  res.setTimeout(0);

  let rawName = '';
  try { rawName = decodeURIComponent(String(req.headers['x-file-name'] || '')); } catch { rawName = ''; }
  const ext = kind === 'audio'
    ? sanitizeAudioExt(rawName)
    : kind === 'cover'
      ? sanitizeImageExt(rawName)
      : sanitizeVideoExt(rawName);
  const maxBytes = kind === 'cover' ? MAX_COVER_BYTES : MAX_AUDIO_BYTES;
  const dir = getLibraryItemDir(id);
  fs.mkdirSync(dir, { recursive: true });

  // Remove old file of the same kind if extension changed
  for (const f of fs.readdirSync(dir)) {
    if (f.startsWith(`${kind}.`)) {
      try { fs.unlinkSync(path.join(dir, f)); } catch {}
    }
  }
  const destPath = path.join(dir, `${kind}${ext}`);
  try {
    const written = await streamRequestToFile(req, destPath, maxBytes);
    if (written === 0) {
      try { if (fs.existsSync(destPath)) fs.unlinkSync(destPath); } catch {}
      sendJson(res, 400, { ok: false, error: 'Boş fayl göndərilib.' });
      return;
    }
    if (kind === 'audio') {
      meta.audioExt = ext;
      meta.audioName = rawName || `audio${ext}`;
      meta.audioSize = written;
      meta.hasAudio = true;
    } else if (kind === 'cover') {
      meta.coverExt = ext;
      meta.hasCover = true;
    } else {
      meta.videoExt = ext;
      meta.hasVideo = true;
    }
    meta.updatedAt = Date.now();
    writeLibraryMeta(id, meta);
    sendJson(res, 200, { ok: true, item: meta });
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { ok: false, error: 'Fayl ölçüsü limiti aşır.' });
    } else {
      sendJson(res, 400, { ok: false, error: 'Fayl yadda saxlanılmadı.' });
    }
  }
}

function handleLibraryFileGet(req, res, idRaw, kind) {
  const id = safeLibraryId(idRaw);
  if (!id || !['audio', 'cover', 'video'].includes(kind)) {
    sendJson(res, 400, { ok: false, error: 'Yanlış kitabxana sorğusu.' });
    return;
  }
  const meta = readLibraryMeta(id);
  if (!meta) {
    sendJson(res, 404, { ok: false, error: 'Mahnı tapılmadı.' });
    return;
  }
  const ext = kind === 'audio' ? meta.audioExt : kind === 'cover' ? meta.coverExt : meta.videoExt;
  if (!ext) {
    sendJson(res, 404, { ok: false, error: 'Fayl mövcud deyil.' });
    return;
  }
  const filePath = path.join(getLibraryItemDir(id), `${kind}${ext}`);
  const ct = kind === 'cover'
    ? (MIME_TYPES[ext] || 'image/jpeg')
    : audioMimeFromExt(ext);
  streamFileWithRange(req, res, filePath, ct);
}

function handleLibraryDelete(req, res, idRaw) {
  const id = safeLibraryId(idRaw);
  if (!id) {
    sendJson(res, 400, { ok: false, error: 'Yanlış ID.' });
    return;
  }
  const dir = getLibraryItemDir(id);
  try {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    sendJson(res, 200, { ok: true, id });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message || 'Silinmə xətası.' });
  }
}

function loadEnvKey() {
  try {
    if (!fs.existsSync(ENV_FILE_PATH)) return '';
    const lines = fs.readFileSync(ENV_FILE_PATH, 'utf-8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const k = line.slice(0, eq).trim();
      if (k === 'GEMINI_API_KEY' || k === 'GOOGLE_API_KEY') {
        return line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      }
    }
  } catch {}
  return '';
}

function getGeminiApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || loadEnvKey() || '').trim();
}

function saveGeminiApiKeyToEnv(key) {
  const clean = String(key || '').trim();
  let lines = [];
  try {
    if (fs.existsSync(ENV_FILE_PATH)) {
      lines = fs.readFileSync(ENV_FILE_PATH, 'utf-8').split(/\r?\n/)
        .filter((l) => !/^\s*(GEMINI_API_KEY|GOOGLE_API_KEY)\s*=/.test(l));
    }
  } catch {}
  if (clean) {
    lines.push(`GEMINI_API_KEY=${clean}`);
  }
  const content = lines.filter((l, idx, arr) => l !== '' || idx < arr.length - 1).join('\n').trim();
  if (content) {
    fs.writeFileSync(ENV_FILE_PATH, content + '\n', { encoding: 'utf-8', mode: 0o600 });
  } else if (fs.existsSync(ENV_FILE_PATH)) {
    fs.unlinkSync(ENV_FILE_PATH);
  }
}

function isLocalClient(req) {
  const addr = String(req.socket?.remoteAddress || '');
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function audioMimeFromExt(ext) {
  const map = {
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.opus': 'audio/ogg',
    '.flac': 'audio/flac',
    '.aac': 'audio/aac',
    '.webm': 'audio/webm',
    '.mp4': 'video/mp4',
    '.mkv': 'video/x-matroska',
    '.mov': 'video/quicktime'
  };
  return map[ext] || 'audio/mpeg';
}

function formatLrcTime(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  let m = Math.floor(s / 60);
  let sec = Math.floor(s % 60);
  let cs = Math.round((s - Math.floor(s)) * 100);
  if (cs >= 100) { cs = 0; sec += 1; }
  if (sec >= 60) { sec = 0; m += 1; }
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function buildLrc(lines) {
  return lines.map((l) => `[${formatLrcTime(l.time)}] ${l.text}`).join('\n');
}

function httpsRequest(urlStr, options = {}, bodyOrStream = null) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const req = https.request({
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || 443,
      path: parsed.pathname + parsed.search,
      method: options.method || 'GET',
      headers: options.headers || {},
      timeout: options.timeout || 120000
    }, (resp) => {
      const chunks = [];
      resp.on('data', (c) => chunks.push(c));
      resp.on('end', () => {
        resolve({
          status: resp.statusCode || 0,
          headers: resp.headers,
          body: Buffer.concat(chunks).toString('utf-8')
        });
      });
    });
    req.on('timeout', () => req.destroy(new Error('Gemini API sorğusu vaxt aşımına uğradı.')));
    req.on('error', reject);
    if (bodyOrStream && typeof bodyOrStream.pipe === 'function') {
      bodyOrStream.on('error', (err) => req.destroy(err));
      bodyOrStream.pipe(req);
    } else if (bodyOrStream !== null && bodyOrStream !== undefined) {
      req.write(bodyOrStream);
      req.end();
    } else {
      req.end();
    }
  });
}

async function uploadFileToGemini(apiKey, filePath, mimeType, displayName) {
  const stats = fs.statSync(filePath);
  const startUrl = `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`;
  const startResp = await httpsRequest(startUrl, {
    method: 'POST',
    headers: {
      'X-Goog-Upload-Protocol': 'resumable',
      'X-Goog-Upload-Command': 'start',
      'X-Goog-Upload-Header-Content-Length': String(stats.size),
      'X-Goog-Upload-Header-Content-Type': mimeType,
      'Content-Type': 'application/json'
    }
  }, JSON.stringify({ file: { display_name: displayName || 'song-audio' } }));

  if (startResp.status < 200 || startResp.status >= 300) {
    throw new Error(`Gemini upload başlanmadı (HTTP ${startResp.status}): ${startResp.body.slice(0, 220)}`);
  }

  const uploadUrl = startResp.headers['x-goog-upload-url'];
  if (!uploadUrl) {
    throw new Error('Gemini upload URL qaytarmadı.');
  }

  const stream = fs.createReadStream(filePath);
  const finResp = await httpsRequest(uploadUrl, {
    method: 'POST',
    timeout: 10 * 60 * 1000,
    headers: {
      'Content-Length': String(stats.size),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize'
    }
  }, stream);

  if (finResp.status < 200 || finResp.status >= 300) {
    throw new Error(`Gemini fayl yükləmə xətası (HTTP ${finResp.status}): ${finResp.body.slice(0, 220)}`);
  }

  const data = JSON.parse(finResp.body);
  return data.file || data;
}

async function waitForGeminiFileActive(apiKey, fileName) {
  const url = `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${encodeURIComponent(apiKey)}`;
  for (let i = 0; i < 60; i++) {
    const resp = await httpsRequest(url, { method: 'GET', timeout: 15000 });
    if (resp.status >= 200 && resp.status < 300) {
      const info = JSON.parse(resp.body);
      if (info.state === 'ACTIVE') return info;
      if (info.state === 'FAILED') throw new Error('Gemini audio faylını emal edə bilmədi.');
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error('Gemini audio emalı çox uzun çəkdi.');
}

async function deleteGeminiFile(apiKey, fileName) {
  if (!fileName) return;
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${encodeURIComponent(apiKey)}`;
    await httpsRequest(url, { method: 'DELETE', timeout: 10000 });
  } catch {}
}

async function handleGeminiKeyConfig(req, res) {
  if (!isLocalClient(req)) {
    sendJson(res, 403, { ok: false, error: 'Gemini açarını yalnız əsas kompüterdən (localhost) dəyişmək olar.' });
    return;
  }
  let body;
  try {
    body = await readJsonBody(req, 32 * 1024);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Sorğu formatı yanlışdır.' });
    return;
  }
  const key = String(body.apiKey || '').trim();
  try {
    saveGeminiApiKeyToEnv(key);
    sendJson(res, 200, { ok: true, configured: Boolean(getGeminiApiKey()) });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message || 'Açar yadda saxlanılmadı.' });
  }
}

async function handleGeminiAlign(req, res) {
  cleanupExpiredLyrics();
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    sendJson(res, 400, { ok: false, error: 'Gemini API açarı təyin edilməyib. Aşağıdan açarınızı əlavə edin.' });
    return;
  }
  if (isWhisperRunning) {
    sendJson(res, 429, { ok: false, error: 'Hazırda başqa mahnı analiz edilir. Bir az gözləyin.' });
    return;
  }

  req.setTimeout(0);
  res.setTimeout(0);

  const stamp = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  let rawFileName = '';
  try {
    rawFileName = decodeURIComponent(String(req.headers['x-file-name'] || 'audio.mp3'));
  } catch {
    rawFileName = 'audio.mp3';
  }
  const ext = sanitizeAudioExt(rawFileName);
  const mimeType = audioMimeFromExt(ext);
  const language = String(req.headers['x-language'] || 'auto').trim().toLowerCase() || 'auto';
  const lyricsId = String(req.headers['x-lyrics-id'] || '').trim();
  let tmpLyrics = '';
  let lyricsLines = [];
  if (lyricsId && pendingLyricsMap.has(lyricsId)) {
    const entry = pendingLyricsMap.get(lyricsId);
    pendingLyricsMap.delete(lyricsId);
    if (fs.existsSync(entry.path)) {
      tmpLyrics = entry.path;
      const rawText = fs.readFileSync(tmpLyrics, 'utf-8');
      lyricsLines = rawText.split(/\r?\n/)
        .map((l) => l.replace(/^\[\d{2}:\d{2}\.\d{2,3}\]\s*/, '').trim())
        .filter(Boolean);
    }
  }

  const tmpAudio = path.join(os.tmpdir(), `osmanov-gemini-${stamp}${ext}`);
  let geminiFileName = '';
  isWhisperRunning = true;

  try {
    const written = await streamRequestToFile(req, tmpAudio, MAX_AUDIO_BYTES);
    if (written < 200) {
      sendJson(res, 400, { ok: false, error: 'Audio fayl boş və ya zədəlidir.' });
      return;
    }

    const uploaded = await uploadFileToGemini(apiKey, tmpAudio, mimeType, rawFileName);
    geminiFileName = uploaded.name || '';
    const fileUri = uploaded.uri;
    if (!geminiFileName || !fileUri) {
      throw new Error('Gemini upload cavabı yarımçıqdır.');
    }

    if (uploaded.state && uploaded.state !== 'ACTIVE') {
      await waitForGeminiFileActive(apiKey, geminiFileName);
    }

    const langMap = {
      az: 'The song language is Azerbaijani. Use exact Azerbaijani Latin script (ə, ş, ğ, ı, ç, ö, ü). Do NOT confuse it with Turkish.',
      tr: 'The song language is Turkish. Use exact Turkish Latin script (ş, ğ, ı, İ, ç, ö, ü).',
      en: 'The song language is English.',
      ru: 'The song language is Russian. Use Cyrillic script.',
      fa: 'The song language is Persian (Farsi). Use exact Persian script.',
      ar: 'The song language is Arabic. Use exact Arabic script.',
      de: 'The song language is German.',
      fr: 'The song language is French.',
      es: 'The song language is Spanish.',
      it: 'The song language is Italian.',
      uz: 'The song language is Uzbek.',
      kk: 'The song language is Kazakh.',
      hi: 'The song language is Hindi.',
      ko: 'The song language is Korean.',
      ja: 'The song language is Japanese.'
    };
    const langHint = language === 'auto'
      ? 'Detect the EXACT sung language carefully (including Azerbaijani with ə/ş/ğ/ı/ç/ö/ü vs Turkish, Russian, Persian, Arabic, English, etc.). Do NOT translate or transliterate.'
      : (langMap[language] || `The song language is "${language}". Preserve its native script accurately.`);

    const promptText = lyricsLines.length > 0
      ? [
          'You are a precision music lyric forced-alignment expert.',
          langHint,
          'Listen carefully to the ENTIRE song audio from 0.00 seconds to the end, including instrumental intros, verses, choruses, bridges, and repeated lines.',
          'Below is the EXACT ordered list of lyric lines. Return the EXACT timestamp (in seconds, float with 2 decimals) when the vocalist BEGINS singing each line.',
          'RULES:',
          '- Return EVERY single line from the list in the EXACT same order and count.',
          '- Do NOT merge, drop, translate, or alter the wording of any line.',
          '- Respect instrumental intros (do NOT put line 1 at 0.00 unless singing truly begins at 0.00).',
          '- Handle repeated choruses accurately using each actual occurrence in the audio.',
          '- Timestamps MUST be strictly non-decreasing (line[i].time <= line[i+1].time).',
          '',
          'LYRIC LINES:',
          ...lyricsLines.map((l, idx) => `${idx + 1}. ${l}`)
        ].join('\n')
      : [
          'You are a precision music lyric transcription and timestamping expert.',
          langHint,
          'Listen carefully to the ENTIRE song audio and transcribe every sung lyric line with the EXACT timestamp (in seconds, float with 2 decimals) when the vocalist BEGINS singing that line.',
          'RULES:',
          '- Preserve proper Azerbaijani/Turkish/Russian/English spelling (e.g., ə, ş, ğ, ı, ç, ö, ü).',
          '- Do NOT hallucinate words during instrumental intros, solos, or silence.',
          '- Keep each lyric line concise and musical (natural sung phrase).',
          '- Timestamps MUST be strictly non-decreasing.'
        ].join('\n');

    const genUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const reqBody = JSON.stringify({
      contents: [{
        role: 'user',
        parts: [
          { fileData: { mimeType: uploaded.mimeType || mimeType, fileUri } },
          { text: promptText }
        ]
      }],
      generationConfig: {
        temperature: 0.0,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            language: { type: 'STRING' },
            lines: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  time: { type: 'NUMBER' },
                  text: { type: 'STRING' }
                },
                required: ['time', 'text']
              }
            }
          },
          required: ['lines']
        }
      }
    });

    const genResp = await httpsRequest(genUrl, {
      method: 'POST',
      timeout: 6 * 60 * 1000,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(reqBody)
      }
    }, reqBody);

    if (genResp.status < 200 || genResp.status >= 300) {
      throw new Error(`Gemini xətası (HTTP ${genResp.status}): ${genResp.body.slice(0, 260)}`);
    }

    const genData = JSON.parse(genResp.body);
    const outText = genData?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (!outText) {
      throw new Error('Gemini boş cavab qaytardı.');
    }

    const parsed = JSON.parse(outText);
    const rawOut = Array.isArray(parsed.lines) ? parsed.lines : [];
    const lines = [];
    let lastT = 0;

    if (lyricsLines.length > 0) {
      for (let i = 0; i < lyricsLines.length; i++) {
        const gItem = rawOut[i];
        const t = Math.max(lastT, Number(gItem?.time ?? lastT) || lastT);
        lines.push({ time: Number(t.toFixed(2)), text: lyricsLines[i] });
        lastT = t;
      }
    } else {
      for (const item of rawOut) {
        const text = String(item?.text || '').trim();
        if (!text) continue;
        const t = Math.max(lastT, Number(item?.time ?? lastT) || lastT);
        lines.push({ time: Number(t.toFixed(2)), text });
        lastT = t;
      }
    }

    sendJson(res, 200, {
      ok: true,
      mode: lyricsLines.length > 0 ? 'align' : 'transcribe',
      engine: GEMINI_MODEL,
      language: parsed.language || language,
      matchedRatio: 1.0,
      lines,
      lrc: buildLrc(lines)
    });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message || 'Gemini sinxronizasiya xətası.' });
  } finally {
    isWhisperRunning = false;
    await deleteGeminiFile(apiKey, geminiFileName);
    try { if (fs.existsSync(tmpAudio)) fs.unlinkSync(tmpAudio); } catch {}
    try { if (tmpLyrics && fs.existsSync(tmpLyrics)) fs.unlinkSync(tmpLyrics); } catch {}
  }
}

let whisperInfo = {
  available: false,
  pythonPath: null,
  models: [],
  defaultModel: 'base'
};
let isWhisperRunning = false;

function detectWhisper() {
  let models = [];
  try {
    if (fs.existsSync(WHISPER_CACHE_DIR)) {
      models = fs.readdirSync(WHISPER_CACHE_DIR)
        .filter((f) => f.endsWith('.pt'))
        .map((f) => f.replace(/\.pt$/i, ''));
    }
  } catch {
    models = [];
  }

  for (const cand of PYTHON_CANDIDATES) {
    if (path.isAbsolute(cand) && !fs.existsSync(cand)) continue;
    if (fs.existsSync(AUTO_SYNC_SCRIPT)) {
      whisperInfo = {
        available: true,
        pythonPath: cand,
        models: models.length ? models : ['base'],
        defaultModel: models.includes('base') ? 'base' : (models[0] || 'base')
      };
      return;
    }
  }
}

detectWhisper();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/manifest+json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.lrc': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function getLanAddresses() {
  const results = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      const isV4 = net.family === 'IPv4' || net.family === 4;
      if (isV4 && !net.internal) {
        results.push({ name, address: net.address });
      }
    }
  }
  return results;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

function fetchHttpsJson(urlStr, timeoutMs = 9000) {
  return new Promise((resolve, reject) => {
    const req = https.get(urlStr, {
      headers: {
        'User-Agent': 'OsmanovLyricsPWA/1.0 (local music lyrics player)',
        'Accept': 'application/json'
      },
      timeout: timeoutMs
    }, (resp) => {
      const chunks = [];
      resp.on('data', (c) => chunks.push(c));
      resp.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf-8');
        if (resp.statusCode === 404) {
          resolve({ status: 404, data: null });
          return;
        }
        if (resp.statusCode < 200 || resp.statusCode >= 300) {
          reject(new Error(`LRCLIB HTTP ${resp.statusCode}`));
          return;
        }
        try {
          resolve({ status: resp.statusCode, data: JSON.parse(raw) });
        } catch {
          reject(new Error('LRCLIB cavabı oxunmadı.'));
        }
      });
    });
    req.on('timeout', () => req.destroy(new Error('LRCLIB sorğusu vaxt aşımına uğradı.')));
    req.on('error', reject);
  });
}

function readJsonBody(req, maxBytes = MAX_JSON_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        resolve(JSON.parse(raw || '{}'));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeAudioExt(fileName) {
  const ext = path.extname(String(fileName || '')).toLowerCase();
  const allowed = ['.mp3', '.m4a', '.wav', '.ogg', '.opus', '.flac', '.aac', '.webm', '.mp4', '.mkv', '.mov', '.avi', '.m4v'];
  return allowed.includes(ext) ? ext : '.mp3';
}

let cachedFfmpegPath = '';
function resolveFfmpegExe() {
  return new Promise((resolve, reject) => {
    if (cachedFfmpegPath && fs.existsSync(cachedFfmpegPath)) {
      resolve(cachedFfmpegPath);
      return;
    }
    if (!whisperInfo.pythonPath) {
      reject(new Error('ffmpeg tapılmadı (Python/imageio-ffmpeg yoxdur).'));
      return;
    }
    execFile(whisperInfo.pythonPath, ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { windowsHide: true }, (err, stdout) => {
      if (err) { reject(new Error('ffmpeg yolu alınmadı.')); return; }
      const p = String(stdout || '').trim();
      if (!p || !fs.existsSync(p)) { reject(new Error('ffmpeg faylı tapılmadı.')); return; }
      cachedFfmpegPath = p;
      resolve(p);
    });
  });
}

async function handleExtractAudio(req, res) {
  req.setTimeout(0);
  res.setTimeout(0);
  let rawFileName = '';
  try {
    rawFileName = decodeURIComponent(String(req.headers['x-file-name'] || 'video.mp4'));
  } catch {
    rawFileName = 'video.mp4';
  }
  const ext = sanitizeVideoExt(rawFileName);
  const stamp = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const tmpVideo = path.join(os.tmpdir(), `osmanov-vid-${stamp}${ext}`);
  const tmpMp3 = path.join(os.tmpdir(), `osmanov-ext-${stamp}.mp3`);

  try {
    const written = await streamRequestToFile(req, tmpVideo, MAX_AUDIO_BYTES);
    if (written < 256) {
      sendJson(res, 400, { ok: false, error: 'Video fayl boş və ya zədəlidir.' });
      return;
    }
    const ffmpegExe = await resolveFfmpegExe();
    await new Promise((resolve, reject) => {
      const child = spawn(ffmpegExe, [
        '-y', '-nostdin', '-i', tmpVideo,
        '-vn', '-acodec', 'libmp3lame', '-b:a', '192k', '-ar', '44100',
        tmpMp3
      ], { windowsHide: true });
      const errChunks = [];
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error('Videodan səs çıxarma vaxt aşımına uğradı.'));
      }, 5 * 60 * 1000);
      child.stderr.on('data', (c) => errChunks.push(c));
      child.on('error', (err) => { clearTimeout(timer); reject(err); });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code === 0 && fs.existsSync(tmpMp3) && fs.statSync(tmpMp3).size > 200) {
          resolve();
        } else {
          const msg = Buffer.concat(errChunks).toString('utf-8').slice(-260);
          reject(new Error(`Videoda səs yolu tapılmadı və ya oxunmadı: ${msg}`));
        }
      });
    });

    const stats = fs.statSync(tmpMp3);
    const baseName = path.basename(rawFileName, path.extname(rawFileName)).replace(/["\r\n]/g, '') || 'video-audio';
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(stats.size),
      'Cache-Control': 'no-store',
      'X-Extracted-Name': encodeURIComponent(`${baseName}.mp3`),
      'X-Content-Type-Options': 'nosniff'
    });
    const rs = fs.createReadStream(tmpMp3);
    rs.on('close', () => {
      try { if (fs.existsSync(tmpVideo)) fs.unlinkSync(tmpVideo); } catch {}
      try { if (fs.existsSync(tmpMp3)) fs.unlinkSync(tmpMp3); } catch {}
    });
    rs.on('error', () => {
      try { if (fs.existsSync(tmpVideo)) fs.unlinkSync(tmpVideo); } catch {}
      try { if (fs.existsSync(tmpMp3)) fs.unlinkSync(tmpMp3); } catch {}
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'MP3 oxunma xətası.' });
    });
    rs.pipe(res);
  } catch (err) {
    try { if (fs.existsSync(tmpVideo)) fs.unlinkSync(tmpVideo); } catch {}
    try { if (fs.existsSync(tmpMp3)) fs.unlinkSync(tmpMp3); } catch {}
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { ok: false, error: 'Video fayl çox böyükdür (maks. 500 MB).' });
    } else {
      sendJson(res, 500, { ok: false, error: err.message || 'Videodan səs çıxarıla bilmədi.' });
    }
  }
}

function cleanupExpiredLyrics() {
  const now = Date.now();
  for (const [id, entry] of pendingLyricsMap.entries()) {
    if (now > entry.expiresAt) {
      try { if (fs.existsSync(entry.path)) fs.unlinkSync(entry.path); } catch {}
      pendingLyricsMap.delete(id);
    }
  }
}

function streamRequestToFile(req, destPath, maxBytes) {
  return new Promise((resolve, reject) => {
    let total = 0;
    let settled = false;
    const ws = fs.createWriteStream(destPath);

    const fail = (err) => {
      if (settled) return;
      settled = true;
      ws.destroy();
      try { if (fs.existsSync(destPath)) fs.unlinkSync(destPath); } catch {}
      reject(err);
    };

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.pause();
        fail(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
      }
    });

    req.on('aborted', () => fail(new Error('UPLOAD_ABORTED')));
    req.on('error', (err) => fail(err));
    ws.on('error', (err) => fail(err));
    ws.on('finish', () => {
      if (settled) return;
      settled = true;
      resolve(total);
    });

    req.pipe(ws);
  });
}

async function handleWhisperLyricsUpload(req, res) {
  cleanupExpiredLyrics();
  const stamp = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  const tmpLyrics = path.join(os.tmpdir(), `osmanov-lyrics-${stamp}.txt`);
  try {
    const written = await streamRequestToFile(req, tmpLyrics, MAX_LYRICS_BYTES);
    if (written === 0) {
      try { if (fs.existsSync(tmpLyrics)) fs.unlinkSync(tmpLyrics); } catch {}
      sendJson(res, 200, { ok: true, id: '' });
      return;
    }
    pendingLyricsMap.set(stamp, { path: tmpLyrics, expiresAt: Date.now() + 15 * 60 * 1000 });
    sendJson(res, 200, { ok: true, id: stamp });
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { ok: false, error: 'Söz mətni çox böyükdür (maks. 2 MB).' });
    } else {
      sendJson(res, 400, { ok: false, error: 'Sözlər göndərilə bilmədi.' });
    }
  }
}

async function handleLrclib(req, res, parsedUrl) {
  const track = (parsedUrl.searchParams.get('track') || '').trim();
  const artist = (parsedUrl.searchParams.get('artist') || '').trim();
  const durationRaw = Number(parsedUrl.searchParams.get('duration') || '0');
  const duration = Number.isFinite(durationRaw) && durationRaw > 0 ? Math.round(durationRaw) : 0;

  if (!track && !artist) {
    sendJson(res, 400, { ok: false, error: 'Mahnı və ya ifaçı adını daxil edin.' });
    return;
  }

  try {
    // 1. Try exact match when both track and artist exist
    if (track && artist && artist !== 'İfaçı Adı' && track !== 'Mahnı Adı') {
      const qs = new URLSearchParams({ track_name: track, artist_name: artist });
      if (duration) qs.set('duration', String(duration));
      const exact = await fetchHttpsJson(`https://lrclib.net/api/get?${qs.toString()}`);
      if (exact.data && (exact.data.syncedLyrics || exact.data.plainLyrics)) {
        sendJson(res, 200, {
          ok: true,
          found: true,
          source: 'lrclib',
          exact: true,
          item: {
            id: exact.data.id,
            trackName: exact.data.trackName,
            artistName: exact.data.artistName,
            albumName: exact.data.albumName || '',
            duration: exact.data.duration || 0,
            syncedLyrics: exact.data.syncedLyrics || '',
            plainLyrics: exact.data.plainLyrics || ''
          },
          candidates: []
        });
        return;
      }
    }

    // 2. Fallback to fuzzy search
    const qParts = [];
    if (artist && artist !== 'İfaçı Adı') qParts.push(artist);
    if (track && track !== 'Mahnı Adı') qParts.push(track);
    const q = qParts.join(' ').trim() || track || artist;
    const searchRes = await fetchHttpsJson(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`);
    const list = Array.isArray(searchRes.data) ? searchRes.data : [];
    const usable = list
      .filter((x) => x && (x.syncedLyrics || x.plainLyrics))
      .slice(0, 6)
      .map((x) => ({
        id: x.id,
        trackName: x.trackName || '',
        artistName: x.artistName || '',
        albumName: x.albumName || '',
        duration: x.duration || 0,
        syncedLyrics: x.syncedLyrics || '',
        plainLyrics: x.plainLyrics || ''
      }));

    if (!usable.length) {
      sendJson(res, 200, { ok: true, found: false, source: 'lrclib', candidates: [] });
      return;
    }

    // Prefer first synced match, close to duration if known
    usable.sort((a, b) => {
      const aSync = a.syncedLyrics ? 1 : 0;
      const bSync = b.syncedLyrics ? 1 : 0;
      if (aSync !== bSync) return bSync - aSync;
      if (duration) {
        return Math.abs((a.duration || 0) - duration) - Math.abs((b.duration || 0) - duration);
      }
      return 0;
    });

    sendJson(res, 200, {
      ok: true,
      found: true,
      source: 'lrclib',
      exact: false,
      item: usable[0],
      candidates: usable
    });
  } catch (err) {
    sendJson(res, 200, { ok: false, found: false, source: 'lrclib', error: err.message || 'LRCLIB bağlantısı alınmadı.' });
  }
}

async function handleWhisperAlign(req, res) {
  cleanupExpiredLyrics();
  if (!whisperInfo.available) {
    sendJson(res, 503, { ok: false, error: 'Lokal Whisper AI bu kompüterdə tapılmadı.' });
    return;
  }
  if (isWhisperRunning) {
    sendJson(res, 429, { ok: false, error: 'Hazırda başqa mahnı analiz edilir. Bir az gözləyin.' });
    return;
  }

  req.setTimeout(0);
  res.setTimeout(0);

  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  const isJson = contentType.includes('application/json');
  const allowedModels = ['tiny', 'base', 'small', 'medium'];

  const stamp = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  let tmpAudio = '';
  let tmpLyrics = '';
  let model = whisperInfo.defaultModel || 'base';
  let language = 'auto';

  isWhisperRunning = true;
  try {
    if (isJson) {
      // Legacy base64 JSON fallback
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        if (err.message === 'PAYLOAD_TOO_LARGE') {
          sendJson(res, 413, { ok: false, error: 'JSON sorğu çox böyükdür. RAW upload istifadə edin.' });
        } else {
          sendJson(res, 400, { ok: false, error: 'Sorğu formatı yanlışdır.' });
        }
        return;
      }

      const audioBase64 = String(body.audioBase64 || '');
      if (!audioBase64) {
        sendJson(res, 400, { ok: false, error: 'Audio məlumatı göndərilməyib.' });
        return;
      }

      const requestedModel = String(body.model || model);
      model = allowedModels.includes(requestedModel) ? requestedModel : model;
      language = String(body.language || 'auto').trim().toLowerCase() || 'auto';
      const lyricsText = typeof body.lyrics === 'string' ? body.lyrics.trim() : '';
      const ext = sanitizeAudioExt(body.fileName);

      tmpAudio = path.join(os.tmpdir(), `osmanov-audio-${stamp}${ext}`);
      const cleanB64 = audioBase64.includes(',') ? audioBase64.split(',').pop() : audioBase64;
      const audioBuf = Buffer.from(cleanB64, 'base64');
      if (audioBuf.length < 200) {
        sendJson(res, 400, { ok: false, error: 'Audio fayl boş və ya zədəlidir.' });
        return;
      }
      fs.writeFileSync(tmpAudio, audioBuf);
      if (lyricsText) {
        tmpLyrics = path.join(os.tmpdir(), `osmanov-lyrics-${stamp}.txt`);
        fs.writeFileSync(tmpLyrics, lyricsText, 'utf-8');
      }
    } else {
      // Raw binary streaming upload (supports up to 500 MB with minimal RAM)
      let rawFileName = '';
      try {
        rawFileName = decodeURIComponent(String(req.headers['x-file-name'] || 'audio.mp3'));
      } catch {
        rawFileName = 'audio.mp3';
      }
      const ext = sanitizeAudioExt(rawFileName);
      const requestedModel = String(req.headers['x-model'] || model);
      model = allowedModels.includes(requestedModel) ? requestedModel : model;
      language = String(req.headers['x-language'] || 'auto').trim().toLowerCase() || 'auto';

      const lyricsId = String(req.headers['x-lyrics-id'] || '').trim();
      if (lyricsId && pendingLyricsMap.has(lyricsId)) {
        const entry = pendingLyricsMap.get(lyricsId);
        pendingLyricsMap.delete(lyricsId);
        if (fs.existsSync(entry.path)) tmpLyrics = entry.path;
      }

      tmpAudio = path.join(os.tmpdir(), `osmanov-audio-${stamp}${ext}`);
      let written = 0;
      try {
        written = await streamRequestToFile(req, tmpAudio, MAX_AUDIO_BYTES);
      } catch (err) {
        if (err.message === 'PAYLOAD_TOO_LARGE') {
          sendJson(res, 413, { ok: false, error: 'Audio fayl çox böyükdür (maks. 500 MB).' });
        } else if (err.message === 'UPLOAD_ABORTED') {
          sendJson(res, 499, { ok: false, error: 'Yükləmə yarıda kəsildi.' });
        } else {
          sendJson(res, 400, { ok: false, error: 'Audio fayl qəbul edilmədi.' });
        }
        return;
      }
      if (written < 200) {
        sendJson(res, 400, { ok: false, error: 'Audio fayl boş və ya zədəlidir.' });
        return;
      }
    }

    const args = [AUTO_SYNC_SCRIPT, '--audio', tmpAudio, '--model', model, '--language', language];
    if (tmpLyrics) args.push('--lyrics', tmpLyrics);

    const result = await new Promise((resolve, reject) => {
      const child = spawn(whisperInfo.pythonPath, args, {
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
      });

      const outChunks = [];
      const errChunks = [];
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error('Whisper analizi vaxt aşımına uğradı (15 dəq).'));
      }, WHISPER_TIMEOUT_MS);

      child.stdout.on('data', (c) => outChunks.push(c));
      child.stderr.on('data', (c) => errChunks.push(c));
      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        const stdout = Buffer.concat(outChunks).toString('utf-8').trim();
        const stderr = Buffer.concat(errChunks).toString('utf-8').trim();
        const lastLine = stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop() || '';
        if (lastLine) {
          try {
            const parsed = JSON.parse(lastLine);
            if (code === 0 || parsed.ok === false) {
              resolve(parsed);
              return;
            }
          } catch {
            // fall through to error
          }
        }
        reject(new Error(stderr.slice(-300) || `Whisper prosesi xəta ilə bitdi (kod ${code}).`));
      });
    });

    sendJson(res, result.ok ? 200 : 500, result);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message || 'Whisper sinxronizasiya xətası.' });
  } finally {
    isWhisperRunning = false;
    try { if (tmpAudio && fs.existsSync(tmpAudio)) fs.unlinkSync(tmpAudio); } catch {}
    try { if (tmpLyrics && fs.existsSync(tmpLyrics)) fs.unlinkSync(tmpLyrics); } catch {}
  }
}

function safeResolve(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null;
  }
  if (decoded === '/') decoded = '/index.html';
  const normalized = path.normalize(path.join(__dirname, decoded));
  if (!normalized.startsWith(__dirname + path.sep) && normalized !== __dirname) {
    return null;
  }
  return normalized;
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (parsedUrl.pathname === '/api/sync-status' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      lrclib: true,
      gemini: Boolean(getGeminiApiKey()),
      geminiModel: GEMINI_MODEL,
      isLocalClient: isLocalClient(req),
      whisper: whisperInfo.available,
      models: whisperInfo.models,
      defaultModel: whisperInfo.defaultModel,
      busy: isWhisperRunning
    });
    return;
  }

  if (parsedUrl.pathname === '/api/gemini-key' && req.method === 'POST') {
    handleGeminiKeyConfig(req, res);
    return;
  }

  if (parsedUrl.pathname === '/api/gemini-align' && req.method === 'POST') {
    handleGeminiAlign(req, res);
    return;
  }

  if (parsedUrl.pathname === '/api/lrclib' && req.method === 'GET') {
    handleLrclib(req, res, parsedUrl);
    return;
  }

  if (parsedUrl.pathname === '/api/whisper-lyrics' && req.method === 'POST') {
    handleWhisperLyricsUpload(req, res);
    return;
  }

  if (parsedUrl.pathname === '/api/library' && req.method === 'GET') {
    const items = listLibraryItems();
    const colSet = new Set(['Ümumi', 'Sevimlilər']);
    for (const it of items) {
      if (it.collection) colSet.add(it.collection);
    }
    sendJson(res, 200, { ok: true, items, collections: Array.from(colSet) });
    return;
  }

  if (parsedUrl.pathname === '/api/library/item' && req.method === 'POST') {
    handleLibrarySaveMeta(req, res);
    return;
  }

  const libFileUploadMatch = /^\/api\/library\/item\/([^/]+)\/file\/(audio|cover|video)$/.exec(parsedUrl.pathname);
  if (libFileUploadMatch && req.method === 'POST') {
    handleLibraryFileUpload(req, res, libFileUploadMatch[1], libFileUploadMatch[2]);
    return;
  }

  const libFileGetMatch = /^\/api\/library\/file\/([^/]+)\/(audio|cover|video)$/.exec(parsedUrl.pathname);
  if (libFileGetMatch && (req.method === 'GET' || req.method === 'HEAD')) {
    handleLibraryFileGet(req, res, libFileGetMatch[1], libFileGetMatch[2]);
    return;
  }

  const libDelMatch = /^\/api\/library\/item\/([^/]+)$/.exec(parsedUrl.pathname);
  if (libDelMatch && req.method === 'DELETE') {
    handleLibraryDelete(req, res, libDelMatch[1]);
    return;
  }

  if (parsedUrl.pathname === '/api/extract-audio' && req.method === 'POST') {
    handleExtractAudio(req, res);
    return;
  }

  if (parsedUrl.pathname === '/api/whisper-align' && req.method === 'POST') {
    handleWhisperAlign(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const filePath = safeResolve(req.url || '/');
  if (!filePath) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const baseName = path.basename(filePath).toLowerCase();
    const headers = {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': (
        baseName === 'sw.js' ||
        baseName === 'manifest.json' ||
        baseName === 'index.html' ||
        baseName === 'styles.css' ||
        baseName === 'ios-theme.css' ||
        baseName === 'app.js' ||
        baseName === 'library.js'
      )
        ? 'no-cache'
        : 'public, max-age=86400'
    };

    if (baseName === 'sw.js') {
      headers['Service-Worker-Allowed'] = '/';
    }

    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
});

function openBrowser(url) {
  if (process.platform === 'win32') {
    execFile('cmd.exe', ['/c', 'start', '', url], { windowsHide: true }, () => {});
  }
}

function listenOnPort(port, attemptsLeft = 10) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      listenOnPort(port + 1, attemptsLeft - 1);
      return;
    }
    console.error('Server xetasi:', err.message);
    process.exit(1);
  });

  server.listen(port, HOST, () => {
    const localUrl = `http://localhost:${port}/`;
    const lanList = getLanAddresses();
    console.log('');
    console.log('  Osmanov Lyrics serveri aktivdir!');
    console.log(`  Bu komputerde: ${localUrl}`);
    if (lanList.length > 0) {
      console.log('  Eyni Wi-Fi sebekesindeki diger cihazlarda:');
      for (const item of lanList) {
        console.log(`    http://${item.address}:${port}/  (${item.name})`);
      }
    }
    console.log(`  Hibrid Avto-Sinxron: LRCLIB = OK | Gemini = ${getGeminiApiKey() ? `OK (${GEMINI_MODEL})` : 'acar yoxdur'} | Whisper DP = ${whisperInfo.available ? `OK (${whisperInfo.models.join(', ')})` : 'yoxdur'}`);
    console.log('');
    console.log('  Dayandirmaq ucun bu pencereni baglayin ve ya Ctrl+C basin.');
    console.log('');
    if (SHOULD_OPEN) {
      openBrowser(localUrl);
    }
  });
}

// Allow large uploads & long Whisper runs without Node default 5-min request timeout
server.requestTimeout = 0;
server.headersTimeout = 60000;

listenOnPort(BASE_PORT);
