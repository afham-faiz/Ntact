/**
 * Tracking lab: runs a video file through the hand model, frame by frame, and keeps
 * what the model reported for each frame, before any processing.
 *
 * The video plays (slowed down, so the model keeps up with every frame) and each
 * presented frame is handed to the model with its own media time, exactly as the
 * live camera's frames are. The result is a `LandmarkRecording` with origin
 * "recorded": landmark coordinates only, no picture.
 *
 * Local development only. The videos are the developer's own, kept in the
 * gitignored `local/` folder.
 */
import { createLandmarker, type LandmarkerHandle, type LandmarkerOptions } from '../camera/landmarker';
import { packObservation, type LandmarkRecording, type RecordedFrame } from '../tracking/recording';

/** A part of the picture to use, in fractions of the frame. For screen recordings with the camera inside a mock-up. */
export interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExtractOptions {
  label: string;
  model: LandmarkerOptions;
  /** Slower than 1 gives the model time for every frame. */
  playbackRate?: number;
  crop?: Crop | null;
  onProgress?(seconds: number, duration: number | null): void;
  signal?: AbortSignal;
}

type FrameCallback = (now: number, metadata: { mediaTime: number }) => void;
type FrameVideo = HTMLVideoElement & { requestVideoFrameCallback?(callback: FrameCallback): number };

export async function extractLandmarks(video: HTMLVideoElement, options: ExtractOptions): Promise<LandmarkRecording> {
  const element = video as FrameVideo;
  if (!element.requestVideoFrameCallback) throw new Error('This browser cannot step through video frames. Use Chrome or Edge.');
  const landmarker: LandmarkerHandle = await createLandmarker(options.model);
  const crop = options.crop ?? null;
  const canvas = crop ? document.createElement('canvas') : null;
  const context = canvas?.getContext('2d') ?? null;

  const frames: RecordedFrame[] = [];
  let aspect = 0;
  let first: number | null = null;
  // The model was warmed up at timestamp 1 when it was created; frames must come strictly after it,
  // or the first frame throws and the model stops answering for the rest of the run.
  const STAMP_OFFSET = 1000;
  let lastStamp = STAMP_OFFSET;

  try {
    video.muted = true;
    video.playbackRate = options.playbackRate ?? 0.5;
    video.currentTime = 0;
    await new Promise<void>((resolve, reject) => {
      const finish = () => {
        video.removeEventListener('ended', finish);
        resolve();
      };
      video.addEventListener('ended', finish);
      options.signal?.addEventListener('abort', () => {
        video.pause();
        reject(new DOMException('Stopped', 'AbortError'));
      });

      const onFrame: FrameCallback = (_now, metadata) => {
        if (options.signal?.aborted) return;
        const mediaMs = metadata.mediaTime * 1000;
        if (first === null) first = mediaMs;
        // The model wants strictly increasing timestamps.
        const stamp = Math.max(lastStamp + 1, Math.round(mediaMs - first) + STAMP_OFFSET + 1);
        lastStamp = stamp;
        let source: HTMLVideoElement | HTMLCanvasElement = video;
        if (crop && canvas && context) {
          const sx = crop.x * video.videoWidth;
          const sy = crop.y * video.videoHeight;
          const sw = crop.width * video.videoWidth;
          const sh = crop.height * video.videoHeight;
          if (canvas.width !== Math.round(sw)) canvas.width = Math.round(sw);
          if (canvas.height !== Math.round(sh)) canvas.height = Math.round(sh);
          context.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          source = canvas;
          aspect = sw / sh;
        } else {
          aspect = video.videoWidth / video.videoHeight;
        }
        let hands: RecordedFrame['hands'] = [];
        try {
          hands = landmarker.detect(source, stamp).map(packObservation);
        } catch {
          hands = [];
        }
        frames.push({ t: mediaMs - first, hands });
        options.onProgress?.((mediaMs - first) / 1000, Number.isFinite(video.duration) ? video.duration : null);
        element.requestVideoFrameCallback?.(onFrame);
      };
      element.requestVideoFrameCallback?.(onFrame);
      video.play().catch(reject);
    });
  } finally {
    landmarker.close?.();
  }

  const span = frames.length > 1 ? frames[frames.length - 1].t - frames[0].t : 0;
  return {
    format: 'ntact-landmarks',
    version: 1,
    origin: 'recorded',
    label: options.label,
    note: `Raw model output from a video file in the tracking lab. Model options ${JSON.stringify(options.model)}${crop ? `, cropped ${JSON.stringify(crop)}` : ''}.`,
    aspect: aspect || 16 / 9,
    fps: span > 0 ? Math.round(((frames.length - 1) * 1000) / span) : 30,
    createdAt: new Date().toISOString(),
    frames,
  };
}

/** A short tag for a set of model options, used in file names. */
export function optionsTag(options: LandmarkerOptions): string {
  const two = (value: number) => String(Math.round(value * 100)).padStart(2, '0');
  return `h${options.numHands}-d${two(options.minHandDetectionConfidence)}-p${two(options.minHandPresenceConfidence)}-t${two(options.minTrackingConfidence)}`;
}
