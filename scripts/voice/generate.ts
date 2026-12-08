/**
 * Records the session's spoken instructions with ElevenLabs.
 *
 *   npx vite-node scripts/voice/generate.ts credits
 *   npx vite-node scripts/voice/generate.ts voices            British voices on the account
 *   npx vite-node scripts/voice/generate.ts library           British voices in the shared library
 *   npx vite-node scripts/voice/generate.ts sample <voiceId>  three lines, into local/voice-samples/
 *   npx vite-node scripts/voice/generate.ts all [voiceId]     every line, into public/voice/ (Archer if no voice is given)
 *
 * The API key is read from ELEVENLABS_API_KEY, in the environment or in
 * .env.local (which git ignores). It is never printed or written anywhere else.
 * `all` skips lines already recorded with the same voice, so a rerun costs
 * only the new lines.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { voiceFileOf, voiceLines } from '../../src/features/movement/voiceLines';

const ROOT = resolve(import.meta.dirname ?? '.', '..', '..');
const API = 'https://api.elevenlabs.io';
const MODEL = process.env.ELEVENLABS_MODEL ?? 'eleven_v4';
/** The voice chosen for the trial: Archer, a conversational British man in his thirties, from the shared library. */
export const CHOSEN_VOICE = 'Fahco4VZzobUeiPqni1S';
/** Calm and even: a person talking someone through a movement, not an advert. */
const SETTINGS = { stability: 0.5, similarity_boost: 0.8, style: 0.1, use_speaker_boost: true, speed: 0.95 };

function apiKey(): string {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim();
  const file = join(ROOT, '.env.local');
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = /^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\s]+)"?\s*$/.exec(line);
      if (match) return match[1];
    }
  }
  throw new Error('No ELEVENLABS_API_KEY in the environment or in .env.local.');
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${API}${path}`, { ...init, headers: { 'xi-api-key': apiKey(), ...(init.headers ?? {}) } });
  if (!response.ok) throw new Error(`${init.method ?? 'GET'} ${path}: ${response.status} ${(await response.text()).slice(0, 300)}`);
  return response;
}

async function credits(): Promise<void> {
  const sub = (await (await call('/v1/user/subscription')).json()) as Record<string, unknown>;
  const used = Number(sub.character_count);
  const limit = Number(sub.character_limit);
  const reset = typeof sub.next_character_count_reset_unix === 'number' ? new Date(sub.next_character_count_reset_unix * 1000).toISOString().slice(0, 10) : 'unknown';
  console.log(`Plan: ${sub.tier}. Credits used ${used} of ${limit}, ${limit - used} left. Resets ${reset}.`);
  console.log(`All ${voiceLines().length} lines: about ${voiceLines().reduce((sum, line) => sum + line.length, 0)} characters.`);
}

interface Voice {
  voice_id: string;
  name: string;
  category?: string;
  labels?: Record<string, string>;
  description?: string;
  accent?: string;
  gender?: string;
  age?: string;
  use_case?: string;
  public_owner_id?: string;
}

async function voices(): Promise<void> {
  const data = (await (await call('/v2/voices?page_size=100')).json()) as { voices: Voice[] };
  for (const voice of data.voices) {
    const labels = voice.labels ?? {};
    const british = /brit|english|uk|london|scot|irish|welsh|rp/i.test(`${labels.accent ?? ''} ${voice.description ?? ''}`);
    if (!british) continue;
    console.log(`${voice.voice_id}  ${voice.name}  [${voice.category}]  ${labels.gender ?? ''} ${labels.age ?? ''} ${labels.accent ?? ''} ${labels.use_case ?? labels.description ?? ''}`);
  }
}

async function library(): Promise<void> {
  const query = new URLSearchParams({ page_size: '30', language: 'en', accent: 'british', sort: 'usage_character_count_1y', use_cases: 'conversational' });
  const data = (await (await call(`/v1/shared-voices?${query}`)).json()) as { voices: Voice[] };
  for (const voice of data.voices) {
    console.log(`${voice.voice_id}  ${voice.name}  ${voice.gender ?? ''} ${voice.age ?? ''} ${voice.accent ?? ''} ${voice.use_case ?? ''}  owner ${voice.public_owner_id}  ${(voice.description ?? '').slice(0, 90)}`);
  }
}

async function speak(voiceId: string, text: string, out: string): Promise<void> {
  const response = await call(`/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: SETTINGS }),
  });
  writeFileSync(out, Buffer.from(await response.arrayBuffer()));
}

async function sample(voiceId: string): Promise<void> {
  const dir = join(ROOT, 'local', 'voice-samples');
  mkdirSync(dir, { recursive: true });
  const lines = ['Open your hand, fingers straight', 'Close your hand into a comfortable fist', 'That’s your range today. Hold it there'];
  for (const [index, line] of lines.entries()) {
    const out = join(dir, `${voiceId}-${MODEL}-${index + 1}.mp3`);
    await speak(voiceId, line, out);
    console.log(`Wrote ${out}`);
  }
}

interface Manifest {
  voice: string;
  model: string;
  note: string;
  lines: Record<string, string>;
}

async function all(voiceId: string): Promise<void> {
  const dir = join(ROOT, 'public', 'voice');
  mkdirSync(dir, { recursive: true });
  const manifestFile = join(dir, 'manifest.json');
  const previous: Manifest | null = existsSync(manifestFile) ? (JSON.parse(readFileSync(manifestFile, 'utf8')) as Manifest) : null;
  const same = previous?.voice === voiceId && previous.model === MODEL;
  const manifest: Manifest = { voice: voiceId, model: MODEL, note: 'Recorded with ElevenLabs (voice Archer). Served with the site.', lines: {} };
  let spent = 0;
  for (const line of voiceLines()) {
    const file = voiceFileOf(line);
    if (!(same && existsSync(join(dir, file)))) {
      await speak(voiceId, line, join(dir, file));
      spent += line.length;
      console.log(`Recorded: ${line}`);
    }
    manifest.lines[line] = file;
  }
  writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${Object.keys(manifest.lines).length} lines in public/voice/manifest.json. About ${spent} characters used this run.`);
}

const [command, voiceId] = process.argv.slice(2);
const run = async () => {
  if (command === 'credits') return credits();
  if (command === 'voices') return voices();
  if (command === 'library') return library();
  if (command === 'sample' && voiceId) return sample(voiceId);
  if (command === 'all') return all(voiceId ?? CHOSEN_VOICE);
  console.log('Usage: credits | voices | library | sample <voiceId> | all <voiceId>');
};
run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
