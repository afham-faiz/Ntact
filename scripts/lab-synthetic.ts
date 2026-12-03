/**
 * Scores tracker settings on synthetic fist-and-open sequences at several speeds.
 * Synthetic: produced by the kinematic hand model, no person involved.
 *
 *   npx vite-node scripts/lab-synthetic.ts [inline overrides JSON ...]
 */
import { analyse, type ConfigOverrides } from '../src/lab/analyse';
import { repetitionKeys, synthesise } from '../src/tracking/recording';

const configs: { name: string; overrides: ConfigOverrides }[] = [{ name: 'current', overrides: {} }];
for (const item of process.argv.slice(2)) configs.push({ name: item, overrides: JSON.parse(item) as ConfigOverrides });

for (const move of [0.08, 0.12, 0.2, 0.35, 0.8]) {
  const recording = synthesise(repetitionKeys({ side: 'right', from: 'open', to: 'fist', reps: 4, move, hold: 0.6, rest: 0.6, lead: 1 }), { noise: 0.006, seed: 11 });
  for (const { name, overrides } of configs) {
    const m = analyse(recording, overrides).metrics;
    console.log(
      `move ${move.toFixed(2)} s | ${name.slice(0, 50).padEnd(50)} | rejected ${String(m.rejected).padStart(3)} | holding ${(m.status.holding * 100).toFixed(1).padStart(5)}% | usable ${(m.usable * 100).toFixed(1).padStart(5)}% | usable moving ${(m.usableWhileMoving * 100).toFixed(1).padStart(5)}% | lag ${m.lagMs?.toFixed(0) ?? 'n/a'} ms | trail ${m.trail?.toFixed(0) ?? 'n/a'} | still jitter ${m.stillJitter?.toFixed(2)} raw ${m.rawStillJitter?.toFixed(2)}`,
    );
  }
}
