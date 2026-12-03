/**
 * Scores tracker settings on saved lab landmarks, from the command line.
 *
 *   npx vite-node scripts/lab-score.ts local/recordings/<file>.landmarks.json [overrides.json ...]
 *
 * With no overrides it scores the app's current settings. Each overrides file holds
 * `{ "stabiliser": {...}, "quality": {...} }`, or a JSON string can be given inline.
 */
import { readFileSync } from 'node:fs';
import { analyse, formatMetrics, type ConfigOverrides } from '../src/lab/analyse';
import { parseRecording } from '../src/tracking/recording';

const [file, ...rest] = process.argv.slice(2);
if (!file) {
  console.error('Usage: npx vite-node scripts/lab-score.ts <landmarks.json> [overrides.json | inline JSON ...]');
  process.exit(1);
}

const recording = parseRecording(JSON.parse(readFileSync(file, 'utf8')));
const configs: { name: string; overrides: ConfigOverrides }[] = [{ name: 'current', overrides: {} }];
for (const item of rest) {
  const text = item.trim().startsWith('{') ? item : readFileSync(item, 'utf8');
  configs.push({ name: item.length > 60 ? `${item.slice(0, 57)}...` : item, overrides: JSON.parse(text) as ConfigOverrides });
}

for (const { name, overrides } of configs) {
  const { metrics } = analyse(recording, overrides);
  console.log(`\n== ${name}`);
  for (const line of formatMetrics(metrics)) console.log(`   ${line}`);
}
