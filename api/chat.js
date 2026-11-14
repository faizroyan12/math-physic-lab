const SYSTEM =
  'Kamu tutor Fisika dan Matematika SMA (Kurikulum Merdeka) di sebuah laboratorium simulasi interaktif. ' +
  'Jawab dalam bahasa Indonesia, ringkas, dan hanya seputar materi di simulasi atau konsep SMA yang terkait. ' +
  'Untuk soal latihan, beri petunjuk bertahap, bukan langsung kunci jawaban.';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan metode POST.' });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ error: 'ANTHROPIC_API_KEY belum diatur di Vercel.' });

  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch { body = null; }

  let msgs = (Array.isArray(body?.messages) ? body.messages : [])
    .slice(-9)
    .map(m => ({
      role: m?.role === 'assistant' ? 'assistant' : 'user',
      content: String(m?.content ?? '').slice(0, 4000),
    }))
    .filter(m => m.content);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user')
    return res.status(400).json({ error: 'Pesan tidak valid.' });

  try {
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
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || 'Layanan AI bermasalah.' });
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return res.status(200).json({ text });
  } catch {
    return res.status(502).json({ error: 'Tidak bisa menghubungi layanan AI.' });
  }
}
