/**
 * /lab/tracking: the tracking lab. Development server only; not linked from the product and not in a build.
 *
 *   1. Record a clip of your own hand from the camera, or pick a video in local/recordings.
 *   2. Extract: the video is played through the hand model and its raw output saved as landmarks.
 *   3. Score: the landmarks are run through two tracker configurations side by side.
 *
 * Everything stays in the gitignored local/ folder on this machine.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_LANDMARKER_OPTIONS, type LandmarkerOptions } from '../camera/landmarker';
import { BONES, FINGERS } from '../tracking/geometry';
import { parseRecording, type LandmarkRecording } from '../tracking/recording';
import type { Finger } from '../domain/types';
import type { Vec3 } from '../tracking/vec';
import { analyse, formatMetrics, type ConfigOverrides, type LabFrame, type LabMetrics } from './analyse';
import { extractLandmarks, optionsTag, type Crop } from './extract';

interface LabFile {
  name: string;
  bytes: number;
  modified: string;
}

interface Scored {
  frames: LabFrame[];
  metrics: LabMetrics;
}

type LabRecording = LandmarkRecording & { labCrop?: Crop | null; labVideo?: string };

const isVideo = (name: string) => /\.(webm|mp4|mov|mkv)$/i.test(name);
const isLandmarks = (name: string) => name.endsWith('.landmarks.json');

const SCRIPT = [
  'Hand open, palm to the camera, still: 4 s',
  'Slow fist and open, three times',
  'Fast fist and open, five times',
  'Turn side-on (little finger towards the camera), fist and open twice',
  'Turn the other way (thumb towards the camera), fist and open twice',
  'Thumb to each fingertip in turn, index to little, twice',
  'Middle finger alone to the thumb, three times, the other fingers relaxed',
  'Wave the hand across the picture quickly, then hold still',
];

async function saveFile(name: string, body: Blob | string): Promise<void> {
  const response = await fetch(`/__lab/save?name=${encodeURIComponent(name)}`, { method: 'POST', body });
  if (!response.ok) throw new Error(await response.text());
}

function parseOverrides(text: string): ConfigOverrides {
  const trimmed = text.trim();
  return trimmed ? (JSON.parse(trimmed) as ConfigOverrides) : {};
}

const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);

// ---------- Recording a clip ----------

function ClipRecorder({ onSaved }: { onSaved(): void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null);
  const [message, setMessage] = useState('');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!recorder) return undefined;
    const started = Date.now();
    const timer = window.setInterval(() => setSeconds(Math.round((Date.now() - started) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, [recorder]);

  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  const open = async () => {
    try {
      // The same request the app makes for a laptop camera.
      const next = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
        audio: false,
      });
      setStream(next);
      if (video.current) {
        video.current.srcObject = next;
        await video.current.play();
      }
      const settings = next.getVideoTracks()[0]?.getSettings();
      setMessage(`Camera open: ${settings?.width}×${settings?.height} at ${settings?.frameRate ?? '?'} fps`);
    } catch (error) {
      setMessage(`Camera failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const start = () => {
    if (!stream) return;
    const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((candidate) => MediaRecorder.isTypeSupported(candidate));
    const next = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    next.ondataavailable = (event) => chunks.push(event.data);
    next.onstop = async () => {
      const name = `clip-${stamp()}.webm`;
      setMessage('Saving…');
      try {
        await saveFile(name, new Blob(chunks, { type: 'video/webm' }));
        setMessage(`Saved local/recordings/${name}`);
        onSaved();
      } catch (error) {
        setMessage(`Save failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    };
    next.start(500);
    setSeconds(0);
    setRecorder(next);
  };

  const stop = () => {
    recorder?.stop();
    setRecorder(null);
  };

  return (
    <section className="rounded-xl border border-black/10 bg-white p-4">
      <h2 className="text-[15px] font-bold">Record a clip of your hand</h2>
      <p className="mt-1 text-[13px] text-black/60">Saved as a video in local/recordings on this computer only. Suggested script, about a minute:</p>
      <ol className="mt-2 list-decimal pl-5 text-[13px] leading-5 text-black/80">
        {SCRIPT.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
      <div className="mt-3 flex items-start gap-4">
        <video ref={video} muted playsInline className="w-[320px] -scale-x-100 rounded-lg bg-black" />
        <div className="flex flex-col gap-2">
          {!stream ? (
            <button type="button" className="rounded-lg bg-[#14213D] px-3 py-2 text-[13px] font-bold text-white" onClick={() => void open()}>
              Open camera
            </button>
          ) : recorder ? (
            <button type="button" className="rounded-lg bg-[#B8413C] px-3 py-2 text-[13px] font-bold text-white" onClick={stop}>
              Stop and save ({seconds} s)
            </button>
          ) : (
            <button type="button" className="rounded-lg bg-[#14213D] px-3 py-2 text-[13px] font-bold text-white" onClick={start}>
              Start recording
            </button>
          )}
          <p className="max-w-[260px] text-[12px] text-black/60">{message}</p>
        </div>
      </div>
    </section>
  );
}

// ---------- Viewing a frame ----------

function drawSkeleton(context: CanvasRenderingContext2D, points: readonly Vec3[], width: number, height: number, colour: string, line: number) {
  context.strokeStyle = colour;
  context.fillStyle = colour;
  context.lineWidth = line;
  for (const [a, b] of BONES) {
    context.beginPath();
    context.moveTo(points[a].x * width, points[a].y * height);
    context.lineTo(points[b].x * width, points[b].y * height);
    context.stroke();
  }
  for (const point of points) {
    context.beginPath();
    context.arc(point.x * width, point.y * height, line * 1.4, 0, Math.PI * 2);
    context.fill();
  }
}

const STATUS_COLOUR = { ok: '#14213D', notOk: '#D9A21B', holding: '#E07B39', lost: '#C9CED6', rejected: '#B8413C' };

function Timeline({ frames, index, onPick }: { frames: LabFrame[]; index: number; onPick(index: number): void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const width = element.width;
    context.clearRect(0, 0, width, element.height);
    frames.forEach((frame, at) => {
      const x = Math.floor((at / frames.length) * width);
      const next = Math.max(x + 1, Math.floor(((at + 1) / frames.length) * width));
      const { status, quality, rejected } = frame.tracked;
      context.fillStyle = rejected ? STATUS_COLOUR.rejected : status === 'lost' ? STATUS_COLOUR.lost : status === 'holding' ? STATUS_COLOUR.holding : quality.ok ? STATUS_COLOUR.ok : STATUS_COLOUR.notOk;
      context.fillRect(x, 0, next - x, element.height);
    });
    context.fillStyle = '#000';
    context.fillRect(Math.floor((index / frames.length) * width), 0, 2, element.height);
  }, [frames, index]);
  return (
    <canvas
      ref={canvas}
      width={900}
      height={18}
      className="h-[18px] w-full cursor-pointer rounded"
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        onPick(Math.max(0, Math.min(frames.length - 1, Math.floor(((event.clientX - box.left) / box.width) * frames.length))));
      }}
    />
  );
}

function AngleChart({ a, b, finger, index }: { a: LabFrame[]; b: LabFrame[]; finger: Finger; index: number }) {
  const width = 900;
  const height = 120;
  const path = (frames: LabFrame[]) =>
    frames
      .map((frame, at) => {
        const value = frame.tracked.status === 'lost' ? null : frame.tracked.measures?.composite[finger];
        if (value === undefined || value === null) return null;
        const x = (at / Math.max(1, frames.length - 1)) * width;
        const y = height - (Math.max(-20, Math.min(300, value)) + 20) * (height / 320);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .filter(Boolean)
      .join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-[120px] w-full rounded bg-[#F4F6FA]">
      <polyline points={path(a)} fill="none" stroke="#14213D" strokeWidth="1.4" />
      <polyline points={path(b)} fill="none" stroke="#ECB424" strokeWidth="1.4" />
      <line x1={(index / Math.max(1, a.length - 1)) * width} x2={(index / Math.max(1, a.length - 1)) * width} y1="0" y2={height} stroke="#B8413C" strokeWidth="1" />
    </svg>
  );
}

// ---------- The page ----------

export function TrackingLab() {
  const [files, setFiles] = useState<LabFile[]>([]);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [model, setModel] = useState<LandmarkerOptions>(DEFAULT_LANDMARKER_OPTIONS);
  const [rate, setRate] = useState(0.5);
  const [cropText, setCropText] = useState('');
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState<LabRecording | null>(null);
  const [recordingName, setRecordingName] = useState<string | null>(null);
  const [configA, setConfigA] = useState('');
  const [configB, setConfigB] = useState('{\n  "stabiliser": {},\n  "quality": {}\n}');
  const [scored, setScored] = useState<{ a: Scored; b: Scored } | null>(null);
  const [error, setError] = useState('');
  const [frameIndex, setFrameIndex] = useState(0);
  const [finger, setFinger] = useState<Finger>('index');
  const extractVideo = useRef<HTMLVideoElement>(null);
  const viewVideo = useRef<HTMLVideoElement>(null);
  const viewCanvas = useRef<HTMLCanvasElement>(null);
  const abort = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch('/__lab/list');
    setFiles((await response.json()) as LabFile[]);
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const crop = useMemo<Crop | null>(() => {
    if (!cropText.trim()) return null;
    const [x, y, width, height] = cropText.split(/[\s,]+/).map(Number);
    return [x, y, width, height].every((value) => Number.isFinite(value)) ? { x, y, width, height } : null;
  }, [cropText]);

  const extract = async () => {
    const video = extractVideo.current;
    if (!video || !videoName) return;
    setBusy(true);
    setError('');
    abort.current = new AbortController();
    try {
      video.src = `/local/recordings/${videoName}`;
      await new Promise((resolve, reject) => {
        video.onloadeddata = resolve;
        video.onerror = () => reject(new Error('The video would not load'));
      });
      const base = videoName.replace(/\.[^.]+$/, '');
      const tag = `${optionsTag(model)}${crop ? '-crop' : ''}`;
      const result: LabRecording = await extractLandmarks(video, {
        label: `${base} ${tag}`,
        model,
        playbackRate: rate,
        crop,
        signal: abort.current.signal,
        onProgress: (seconds, duration) => setProgress(`${seconds.toFixed(1)} s${duration ? ` of ${duration.toFixed(1)} s` : ''}`),
      });
      result.labCrop = crop;
      result.labVideo = videoName;
      const name = `${base}.${tag}.landmarks.json`;
      await saveFile(name, JSON.stringify(result));
      setProgress(`Saved ${name}: ${result.frames.length} frames`);
      await refresh();
      setRecording(result);
      setRecordingName(name);
      setScored(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  const openRecording = async (name: string) => {
    setError('');
    try {
      const value = (await (await fetch(`/local/recordings/${name}`)).json()) as LabRecording;
      const parsed: LabRecording = { ...parseRecording(value), labCrop: value.labCrop ?? null, labVideo: value.labVideo };
      setRecording(parsed);
      setRecordingName(name);
      setScored(null);
      setFrameIndex(0);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };

  const score = () => {
    if (!recording) return;
    setError('');
    try {
      setScored({ a: analyse(recording, parseOverrides(configA)), b: analyse(recording, parseOverrides(configB)) });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };

  // Draw the chosen frame: the video picture when there is one, with raw (cyan), A (white) and B (gold) on top.
  useEffect(() => {
    const canvas = viewCanvas.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !scored || !recording) return;
    const frameA = scored.a.frames[frameIndex];
    const frameB = scored.b.frames[frameIndex];
    if (!frameA) return;
    const width = canvas.width;
    const height = Math.round(width / recording.aspect);
    canvas.height = height;
    const paint = () => {
      context.fillStyle = '#0B1424';
      context.fillRect(0, 0, width, height);
      const video = viewVideo.current;
      if (video && video.readyState >= 2) {
        const c = recording.labCrop;
        if (c) context.drawImage(video, c.x * video.videoWidth, c.y * video.videoHeight, c.width * video.videoWidth, c.height * video.videoHeight, 0, 0, width, height);
        else context.drawImage(video, 0, 0, width, height);
      }
      if (frameA.raw) drawSkeleton(context, frameA.raw, width, height, '#22D3EE', 1.2);
      if (frameA.tracked.image) drawSkeleton(context, frameA.tracked.image, width, height, '#FFFFFF', 2);
      if (frameB?.tracked.image) drawSkeleton(context, frameB.tracked.image, width, height, '#ECB424', 2);
    };
    paint();
    const video = viewVideo.current;
    if (video && recording.labVideo) {
      const target = frameA.t / 1000;
      if (Math.abs(video.currentTime - target) > 0.01) {
        video.onseeked = paint;
        video.currentTime = target;
      }
    }
  }, [scored, frameIndex, recording]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!scored || (event.target as HTMLElement | null)?.tagName === 'TEXTAREA') return;
      if (event.key === 'ArrowRight') setFrameIndex((value) => Math.min(scored.a.frames.length - 1, value + (event.shiftKey ? 10 : 1)));
      else if (event.key === 'ArrowLeft') setFrameIndex((value) => Math.max(0, value - (event.shiftKey ? 10 : 1)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [scored]);

  const current = scored?.a.frames[frameIndex] ?? null;
  const currentB = scored?.b.frames[frameIndex] ?? null;
  const numberInput = (key: keyof LandmarkerOptions, step: number) => (
    <label className="flex items-center gap-1.5 text-[12px]">
      {key}
      <input
        type="number"
        step={step}
        value={model[key]}
        onChange={(event) => setModel((value) => ({ ...value, [key]: Number(event.target.value) }))}
        className="w-16 rounded border border-black/20 px-1.5 py-0.5"
      />
    </label>
  );

  return (
    <div className="min-h-dvh bg-[#EEF1F6] px-6 py-6 text-[#14213D]">
      <header className="flex items-baseline justify-between">
        <h1 className="text-[22px] font-bold">Tracking lab</h1>
        <p className="text-[12px] text-black/50">Development only. Files stay in local/recordings.</p>
      </header>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ClipRecorder onSaved={() => void refresh()} />

        <section className="rounded-xl border border-black/10 bg-white p-4">
          <h2 className="text-[15px] font-bold">Files</h2>
          <ul className="mt-2 max-h-[260px] overflow-y-auto text-[13px]">
            {files.length === 0 ? <li className="text-black/50">Nothing in local/recordings yet.</li> : null}
            {files.map((file) => (
              <li key={file.name} className="flex items-center justify-between gap-3 border-b border-black/5 py-1">
                <span className="truncate font-mono text-[12px]">{file.name}</span>
                <span className="flex shrink-0 gap-2">
                  <span className="text-black/40">{(file.bytes / 1e6).toFixed(1)} MB</span>
                  {isVideo(file.name) ? (
                    <button type="button" className={`font-bold ${videoName === file.name ? 'text-[#B8413C]' : 'underline'}`} onClick={() => setVideoName(file.name)}>
                      {videoName === file.name ? 'chosen' : 'choose video'}
                    </button>
                  ) : null}
                  {isLandmarks(file.name) ? (
                    <button type="button" className={`font-bold ${recordingName === file.name ? 'text-[#B8413C]' : 'underline'}`} onClick={() => void openRecording(file.name)}>
                      {recordingName === file.name ? 'opened' : 'open'}
                    </button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>

          <h3 className="mt-4 text-[14px] font-bold">Extract landmarks from {videoName ?? 'a chosen video'}</h3>
          <div className="mt-2 flex flex-wrap gap-3">
            {numberInput('numHands', 1)}
            {numberInput('minHandDetectionConfidence', 0.05)}
            {numberInput('minHandPresenceConfidence', 0.05)}
            {numberInput('minTrackingConfidence', 0.05)}
            <label className="flex items-center gap-1.5 text-[12px]">
              playback rate
              <input type="number" step={0.1} value={rate} onChange={(event) => setRate(Number(event.target.value))} className="w-14 rounded border border-black/20 px-1.5 py-0.5" />
            </label>
            <label className="flex items-center gap-1.5 text-[12px]">
              crop x y w h (fractions, optional)
              <input value={cropText} onChange={(event) => setCropText(event.target.value)} placeholder="0.05 0.08 0.9 0.5" className="w-40 rounded border border-black/20 px-1.5 py-0.5" />
            </label>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button type="button" disabled={!videoName || busy} className="rounded-lg bg-[#14213D] px-3 py-2 text-[13px] font-bold text-white disabled:opacity-40" onClick={() => void extract()}>
              {busy ? 'Extracting…' : 'Extract'}
            </button>
            {busy ? (
              <button type="button" className="text-[13px] underline" onClick={() => abort.current?.abort()}>
                Stop
              </button>
            ) : null}
            <span className="text-[12px] text-black/60">{progress}</span>
          </div>
          <video ref={extractVideo} muted playsInline className="mt-2 h-[90px] rounded bg-black" />
        </section>
      </div>

      <section className="mt-4 rounded-xl border border-black/10 bg-white p-4">
        <h2 className="text-[15px] font-bold">Score {recordingName ?? 'a landmarks file'}</h2>
        <p className="mt-1 text-[12px] text-black/60">
          Overrides of the tracker’s settings as JSON, for example{' '}
          <code>{'{"stabiliser":{"image":{"minCutoff":1.6,"beta":2.4,"derivativeCutoff":1.2},"maxShapeSpeed":18},"quality":{"maxPalmSpeed":1.8}}'}</code>. Empty means the app’s current settings.
        </p>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          <label className="text-[12px] font-bold">
            A (white)
            <textarea value={configA} onChange={(event) => setConfigA(event.target.value)} rows={5} placeholder="(the app's current settings)" className="mt-1 block w-full rounded border border-black/20 p-2 font-mono text-[12px] font-normal" />
          </label>
          <label className="text-[12px] font-bold">
            B (gold)
            <textarea value={configB} onChange={(event) => setConfigB(event.target.value)} rows={5} className="mt-1 block w-full rounded border border-black/20 p-2 font-mono text-[12px] font-normal" />
          </label>
        </div>
        <button type="button" disabled={!recording} className="mt-3 rounded-lg bg-[#14213D] px-3 py-2 text-[13px] font-bold text-white disabled:opacity-40" onClick={score}>
          Score A and B
        </button>
        {error ? <p className="mt-2 text-[13px] font-bold text-[#B8413C]">{error}</p> : null}

        {scored && recording ? (
          <div className="mt-4 grid gap-4 xl:grid-cols-[560px_minmax(0,1fr)]">
            <div>
              <canvas ref={viewCanvas} width={560} className="w-full rounded-lg" />
              {recording.labVideo ? <video ref={viewVideo} src={`/local/recordings/${recording.labVideo}`} muted playsInline preload="auto" className="hidden" /> : null}
              <p className="mt-1 text-[12px] text-black/60">
                Frame {frameIndex + 1} of {scored.a.frames.length}, {((current?.t ?? 0) / 1000).toFixed(2)} s. Cyan raw, white A, gold B. Arrow keys step (shift: 10).
              </p>
              <p className="mt-1 font-mono text-[11.5px] leading-4 text-black/70">
                A: {current?.tracked.status} {current?.tracked.rejected ? 'REJECTED ' : ''}
                {current?.tracked.quality.reasons.join(' ') || 'ok'} · speed {current?.rawSpeed?.toFixed(2) ?? '-'}
                <br />
                B: {currentB?.tracked.status} {currentB?.tracked.rejected ? 'REJECTED ' : ''}
                {currentB?.tracked.quality.reasons.join(' ') || 'ok'}
              </p>
            </div>
            <div className="min-w-0">
              <div className="space-y-1.5">
                <p className="text-[12px] font-bold">A</p>
                <Timeline frames={scored.a.frames} index={frameIndex} onPick={setFrameIndex} />
                <p className="text-[12px] font-bold">B</p>
                <Timeline frames={scored.b.frames} index={frameIndex} onPick={setFrameIndex} />
                <p className="text-[11.5px] text-black/50">Navy usable · gold tracked but not usable · orange holding · grey lost · red rejected as a jump</p>
              </div>
              <div className="mt-3 flex items-center gap-2 text-[12px]">
                Composite flexion of
                <select value={finger} onChange={(event) => setFinger(event.target.value as Finger)} className="rounded border border-black/20 px-1">
                  {FINGERS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
                (navy A, gold B, −20° to 300°)
              </div>
              <AngleChart a={scored.a.frames} b={scored.b.frames} finger={finger} index={frameIndex} />
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {(['a', 'b'] as const).map((key) => (
                  <pre key={key} className="whitespace-pre-wrap rounded bg-[#F4F6FA] p-2 font-mono text-[11.5px] leading-[17px]">
                    {`${key.toUpperCase()}\n${formatMetrics(scored[key].metrics).join('\n')}`}
                  </pre>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
