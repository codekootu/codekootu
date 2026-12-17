/**
 * Cosmetic only: once the game is at peak difficulty, try to break concentration.
 * Never touches the Sim, so server replays are unaffected. No flashing effects.
 */
import { GROUND_Y, PEAK_SCORE, WORLD_W, type Sim } from '@/lib/christmas/engine';

/** Set to 200 to preview the effects, then restore to PEAK_SCORE. */
const START_AT = PEAK_SCORE;
const SLOT_TICKS = 60 * 7; // a new distraction every 7 seconds

const TEXTS = [
  'DID YOU JUST BLINK?',
  'NEW HIGH SCORE!!! …just kidding',
  'your shoelace is untied',
  'DUCK! (or not)',
  'Mom is calling…',
  'Don’t look at the score',
  'JUMP NOW! …maybe',
  'You’re doing great. Too great.',
];
const TINTS = ['rgba(88,28,135,0.22)', 'rgba(6,95,70,0.22)', 'rgba(154,52,18,0.2)', 'rgba(15,23,42,0.35)'];
const SOUNDS: [number, number, OscillatorType][][] = [
  [[1318, 0, 'sine'], [1760, 0.12, 'sine'], [1318, 0.24, 'sine']], // phone-like ping
  [[220, 0, 'sawtooth'], [180, 0.18, 'sawtooth']], // buzzer
  [[988, 0, 'square'], [1319, 0.09, 'square']], // fake coin
];

function play(audio: AudioContext, notes: [number, number, OscillatorType][]) {
  for (const [freq, at, type] of notes) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const t = audio.currentTime + at;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  }
}

export function drawDistractions(
  ctx: CanvasRenderingContext2D,
  sim: Sim,
  lastSlot: { current: number },
  audio: AudioContext | null,
) {
  if (sim.score < START_AT) {
    lastSlot.current = -1;
    return;
  }
  const slot = Math.floor(sim.tick / SLOT_TICKS);
  const age = (sim.tick % SLOT_TICKS) / SLOT_TICKS;
  if (slot !== lastSlot.current) {
    lastSlot.current = slot;
    if (audio) play(audio, SOUNDS[slot % SOUNDS.length]);
  }
  const fade = Math.sin(age * Math.PI); // slow fade in and out

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = TINTS[slot % TINTS.length];
  ctx.fillRect(0, 0, WORLD_W, GROUND_Y);
  ctx.globalAlpha = 1;

  // gifts tumbling through the sky, above the obstacles
  ctx.font = '26px sans-serif';
  for (let i = 0; i < 6; i++) {
    const x = WORLD_W - ((sim.tick * (2 + i * 0.4) + i * 190) % (WORLD_W + 60));
    ctx.fillText(['🎁', '🔔', '⭐'][i % 3], x, 45 + ((i * 37) % 110));
  }

  ctx.globalAlpha = fade;
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#FDE68A';
  ctx.fillText(TEXTS[slot % TEXTS.length], WORLD_W / 2 + Math.sin(sim.tick / 40) * 180, 100);
  ctx.restore();
}
