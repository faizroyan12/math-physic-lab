const SYSTEM =
  'Kamu tutor Fisika dan Matematika SMA (Kurikulum Merdeka) di sebuah laboratorium simulasi interaktif. ' +
  'Jawab dalam bahasa Indonesia, ringkas, dan hanya seputar materi di simulasi atau konsep SMA yang terkait. ' +
  'Untuk soal latihan, beri petunjuk bertahap, bukan langsung kunci jawaban.';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;
const hits = new Map();

function clientIp(req) {
  const raw = req.headers['x-forwarded-for'];
  const forwarded = Array.isArray(raw) ? raw[0] : String(raw || '');
  return forwarded.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  if (hits.size > 1000) {
    for (const [key, rec] of hits) if (now - rec.start > WINDOW_MS) hits.delete(key);
  }
  const rec = hits.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) {
    hits.set(ip, { start: now, count: 1 });
    return false;
  }
  rec.count += 1;
  return rec.count > MAX_REQUESTS;
}

function parseMessages(body) {
  const msgs = (Array.isArray(body?.messages) ? body.messages : [])
    .slice(-9)
    .map(m => ({
      role: m?.role === 'assistant' ? 'assistant' : 'user',
      content: String(m?.content ?? '').slice(0, 4000),
    }))
    .filter(m => m.content);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return null;
  return msgs;
}

async function callGemini(key, msgs, signal) {
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: msgs.map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig: { maxOutputTokens: 4096, temperature: 0.6 },
      }),
      signal,
    }
  );

  const raw = await r.text();
  let data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }

  if (!r.ok) {
    return { status: r.status, error: data?.error?.message || `Layanan AI bermasalah (${r.status}).` };
  }
  if (!data) return { status: 502, error: 'Respons layanan AI tidak valid.' };

  const parts = data.candidates?.[0]?.content?.parts || [];
  const text = parts
    .filter(p => p && p.thought !== true)
    .map(p => p.text || '')
    .join('')
    .trim();
  if (!text) {
    const blocked = data.promptFeedback?.blockReason;
    return { status: 502, error: blocked ? 'Permintaan diblokir oleh filter keamanan AI.' : 'Layanan AI tidak mengembalikan jawaban.' };
  }
  return { status: 200, text };
}

async function callAnthropic(key, msgs, signal) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
      max_tokens: 600,
      system: SYSTEM,
      messages: msgs,
    }),
    signal,
  });

  const raw = await r.text();
  let data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }

  if (!r.ok) {
    return { status: r.status, error: data?.error?.message || `Layanan AI bermasalah (${r.status}).` };
  }
  if (!data) return { status: 502, error: 'Respons layanan AI tidak valid.' };

  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
  if (!text) return { status: 502, error: 'Layanan AI tidak mengembalikan jawaban.' };
  return { status: 200, text };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Gunakan metode POST.' });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!geminiKey && !anthropicKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY belum diatur. Buat API key gratis di aistudio.google.com/apikey lalu tambahkan ke environment.',
    });
  }

  if (isRateLimited(clientIp(req))) {
    return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' });
  }

  let body = req.body;
  try {
    if (typeof body === 'string') body = JSON.parse(body);
  } catch {
    body = null;
  }

  const msgs = parseMessages(body);
  if (!msgs) return res.status(400).json({ error: 'Pesan tidak valid.' });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);

  try {
    const out = geminiKey
      ? await callGemini(geminiKey, msgs, controller.signal)
      : await callAnthropic(anthropicKey, msgs, controller.signal);

    if (out.error) return res.status(out.status === 429 ? 429 : 502).json({ error: out.error });
    return res.status(200).json({ text: out.text });
  } catch (err) {
    if (err?.name === 'AbortError') {
      return res.status(504).json({ error: 'Layanan AI terlalu lama merespons. Coba lagi.' });
    }
    return res.status(502).json({ error: 'Tidak bisa menghubungi layanan AI.' });
  } finally {
    clearTimeout(timer);
  }
}
