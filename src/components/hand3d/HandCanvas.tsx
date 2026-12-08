/**
 * The porcelain 3D hand, drawn with three.js. Loaded lazily through `Hand3D`, so
 * pages without it never download three.js.
 */
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Hand3DOptions } from './index';
import { poseAt, resolvePose } from './poses';
import { applyPose, highlightedDigits, type Rig } from './rig';
import { lightScene, loadModel, mountHand, placeHand } from './scene';

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** How far the hand turns towards the pointer, in degrees, once the pointer is `FOLLOW_REACH` of the window away. */
const FOLLOW_YAW = 30;
const FOLLOW_PITCH = 16;
const FOLLOW_REACH = 0.4;
/** Following the pointer is for a mouse on a wide screen. On a phone or a narrow window the hand keeps still. */
const FOLLOWS_WHERE = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

/**
 * What the camera keeps in view, in metres from the middle of the hand (a third of
 * the way from the middle knuckle to the fingertip), fingers up. `hand` shows the
 * hand to just past the wrist; `arm` adds a little forearm below it.
 */
const FRAMES = {
  hand: { top: 0.1413, bottom: -0.0713, width: 0.2126 },
  arm: { top: 0.13, bottom: -0.123, width: 0.24 },
} as const;
const HALF_FOV = THREE.MathUtils.degToRad(12);

export function HandCanvas({ pose = 'open', sequence, highlight = 'index', side = 'right', yaw = 0, sway = false, turn = 0, follow = false, frame: framing = 'hand' }: Hand3DOptions) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const sequenceKey = sequence ? JSON.stringify(sequence) : '';
  const poseKey = typeof pose === 'string' ? pose : JSON.stringify(pose);
  const highlightKey = highlightedDigits(highlight).sort().join(',');
  // What can change while the hand is on screen. Read every frame, so a new pose or
  // turn never rebuilds the scene: a live guide changes stage several times a second.
  const live = useRef({ pose, sequence, yaw, sway, turn, follow });
  live.current = { pose, sequence, yaw, sway, turn, follow };
  /** Set by the scene: starts the sequence again from its first step and draws. */
  const restart = useRef<(() => void) | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return undefined; // No WebGL: the space stays empty and the label still describes it.
    }
    let disposed = false;
    let frame = 0;
    let rig: Rig | null = null;
    let visible = true;
    const reduced = prefersReducedMotion();
    const pointer = typeof window.matchMedia === 'function' ? window.matchMedia(FOLLOWS_WHERE) : null;
    const follows = () => live.current.follow && !reduced && (pointer?.matches ?? false);
    // Where the pointer asks the hand to look, and where it is looking now, eased towards it each frame.
    const aim = { yaw: 0, pitch: 0 };
    const look = { yaw: 0, pitch: 0 };
    const isAnimated = () => {
      const now = live.current;
      return !reduced && ((now.sequence?.length ?? 0) > 1 || now.sway || now.turn !== 0 || follows() || Math.abs(aim.yaw - look.yaw) + Math.abs(aim.pitch - look.pitch) > 0.05);
    };

    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.NeutralToneMapping;
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const unlight = lightScene(scene, renderer);
    const { turner, upright } = mountHand(scene, side);
    let unplace: (() => void) | null = null;

    // Framed so the hand rises from the bottom edge, with the whole of `view` in sight however wide the space.
    const camera = new THREE.PerspectiveCamera(24, 1, 0.01, 10);
    const view = FRAMES[framing];
    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const middle = (view.top + view.bottom) / 2;
      const distance = Math.max((view.top - view.bottom) / 2, view.width / 2 / camera.aspect) / Math.tan(HALF_FOV);
      camera.position.set(0, middle, distance);
      camera.lookAt(0, middle, 0);
      camera.updateProjectionMatrix();
      if (!isAnimated()) draw(performance.now());
    };

    let start = performance.now();
    const draw = (now: number) => {
      frame = 0;
      if (!rig || disposed) return;
      const { pose: still, sequence: steps = [], yaw: facing, sway: drifting, turn: turning } = live.current;
      const seconds = (now - start) / 1000;
      const current = steps.length > 1 && !reduced ? poseAt(steps, seconds) : resolvePose(steps[0]?.pose ?? still);
      applyPose(rig, current);
      if (!follows()) {
        aim.yaw = 0;
        aim.pitch = 0;
      }
      const swing = turning && !reduced ? (0.5 + 0.5 * Math.sin(seconds / 2.4)) * turning : 0;
      const drift = drifting && !reduced ? Math.sin(seconds / 3.1) * 10 : 0;
      look.yaw += (aim.yaw - look.yaw) * 0.08;
      look.pitch += (aim.pitch - look.pitch) * 0.08;
      const tilt = (drifting && !reduced ? Math.sin(seconds / 2.6) * 0.05 : 0) + THREE.MathUtils.degToRad(look.pitch);
      turner.rotation.set(tilt, THREE.MathUtils.degToRad(facing + drift - swing + look.yaw), 0);
      renderer.render(scene, camera);
      if (isAnimated() && visible && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (visible && !document.hidden && frame === 0) frame = requestAnimationFrame(draw);
    };
    restart.current = () => {
      start = performance.now();
      wake();
    };

    const resizer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    resizer?.observe(host);
    const watcher =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            wake();
          })
        : null;
    watcher?.observe(host);
    document.addEventListener('visibilitychange', wake);
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !follows()) return;
      const box = host.getBoundingClientRect();
      const x = (event.clientX - (box.left + box.width / 2)) / (window.innerWidth * FOLLOW_REACH);
      const y = (event.clientY - (box.top + box.height / 2)) / (window.innerHeight * FOLLOW_REACH);
      // A left hand is drawn mirrored, so it turns the other way to face the same point.
      aim.yaw = Math.max(-1, Math.min(1, x)) * FOLLOW_YAW * (side === 'left' ? -1 : 1);
      aim.pitch = Math.max(-1, Math.min(1, y)) * FOLLOW_PITCH;
      wake();
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    loadModel()
      .then((source) => {
        if (disposed) return;
        const placed = placeHand(source, upright, highlightedDigits(highlight));
        rig = placed.rig;
        unplace = placed.dispose;
        resize();
        draw(performance.now());
        setReady(true);
      })
      .catch(() => undefined); // The model could not load: leave the space empty.

    return () => {
      disposed = true;
      restart.current = null;
      if (frame) cancelAnimationFrame(frame);
      resizer?.disconnect();
      watcher?.disconnect();
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('pointermove', onPointer);
      unplace?.();
      unlight();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
    // Keyed on which digits are gold, not on the identity of the array that lists them.
  }, [highlightKey, side, framing]);

  // A new pose or sequence starts from its beginning; a new turn just draws.
  useEffect(() => {
    restart.current?.();
  }, [poseKey, sequenceKey, yaw, sway, turn, follow]);

  return <div ref={hostRef} className="absolute inset-0 transition-opacity duration-700" style={{ opacity: ready ? 1 : 0 }} />;
}
