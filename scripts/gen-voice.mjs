// Çekim modu seslendirmesi: Gemini TTS ile her sahne için hazır ses dosyası üretir.
// Kullanım: GEMINI_API_KEY=... node scripts/gen-voice.mjs [--voice=Algenib] [--out=public/voice] [--only=1,2] [--sample]
// Anahtar yalnızca bu komutta kullanılır; repoya ya da siteye girmez. Çıktı: <out>/scene-N.mp3 + manifest.json
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split('=').slice(1).join('=');
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error('GEMINI_API_KEY gerekli'); process.exit(1); }
const VOICE = arg('voice', 'Algenib');
const OUT = arg('out', 'public/voice');
const ONLY = arg('only', '').split(',').filter(Boolean).map(Number);
const SAMPLE = process.argv.includes('--sample');
const MODELS = (process.env.TTS_MODEL ?? 'gemini-2.5-pro-preview-tts,gemini-2.5-flash-preview-tts').split(',');

const STYLE = process.env.TTS_STYLE ?? 'Sen 1940\'ların kara film (film noir) dünyasından, yorgun, derin ve hafif kısık sesli bir dedektifsin. Aşağıdaki Türkçe metni gizemli, ağırbaşlı ama akıcı bir tempoda, gece yarısı bir vaka dosyasını anlatır gibi oku. Metni değiştirme:';

const src = readFileSync(new URL('../src/director/scenes.ts', import.meta.url), 'utf8');
const narr = [...src.matchAll(/narration:\s*'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
const scenes = SAMPLE ? [{ n: 0, text: narr[0] }] : narr.map((text, i) => ({ n: i + 1, text })).filter((s) => !ONLY.length || ONLY.includes(s.n));

async function tts(text) {
  let lastErr;
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
        body: JSON.stringify({
          // TTS_STYLE_MODE=system: stil komutu metne değil systemInstruction'a gider (bazı modeller metindeki komutu sesli okuyor)
          ...(process.env.TTS_STYLE_MODE === 'system' && STYLE ? { systemInstruction: { parts: [{ text: STYLE }] } } : {}),
          contents: [{ parts: [{ text: process.env.TTS_STYLE_MODE === 'system' || !STYLE ? text : `${STYLE}\n\n${text}` }] }],
          generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
        }),
      });
      const j = await r.json().catch(() => ({}));
      const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
      if (r.ok && part) return { pcm: Buffer.from(part.inlineData.data, 'base64'), model, mime: part.inlineData.mimeType };
      lastErr = `${model}: ${r.status} ${j.error?.message ?? 'ses yok'}`;
      if (r.status === 404 || r.status === 400) break; // model yok → sıradakine geç
      if (r.status === 429 && /per ?day/i.test(lastErr)) throw new Error(lastErr); // günlük kota: bekleme işe yaramaz
      const retry = Number(/retry in ([\d.]+)s/i.exec(lastErr)?.[1] ?? 0);
      if (r.status === 429) console.log(`  kota: ${Math.ceil(retry || 20)} sn bekleniyor`);
      await new Promise((res) => setTimeout(res, r.status === 429 ? (retry || 20) * 1000 + 2000 : 2000 * (attempt + 1)));
    }
  }
  throw new Error(lastErr);
}

mkdirSync(OUT, { recursive: true });
const files = [];
for (const s of scenes) {
  const { pcm, model, mime } = await tts(s.text);
  const rate = Number(/rate=(\d+)/.exec(mime ?? '')?.[1] ?? 24000);
  const name = SAMPLE ? `sample-${VOICE}.mp3` : `scene-${s.n}.mp3`;
  const raw = join(OUT, `.tmp-${s.n}.pcm`);
  writeFileSync(raw, pcm);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse', '-b:a', '64k', join(OUT, name)]);
  rmSync(raw);
  const sec = pcm.length / 2 / rate;
  files.push({ scene: s.n, file: name, sec: Math.round(sec * 10) / 10 });
  console.log(`${name}  ${sec.toFixed(1)} sn  (${model}, ${VOICE})`);
}
if (!SAMPLE) {
  let prev = { files: [] };
  try { prev = JSON.parse(readFileSync(join(OUT, 'manifest.json'), 'utf8')); } catch {}
  const merged = [...prev.files.filter((f) => !files.some((x) => x.scene === f.scene)), ...files].sort((a, b) => a.scene - b.scene);
  writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ voice: VOICE, engine: 'Gemini TTS', files: merged }, null, 2));
  console.log('toplam', merged.reduce((t, f) => t + f.sec, 0).toFixed(1), 'sn');
}
