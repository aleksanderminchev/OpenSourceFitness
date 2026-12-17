// Builds src/data/feel-it.json (SPEC 4.5): the 60 texts written one by one (src/data/feel-it.common.json),
// plus a draft for every other exercise from its movement pattern, muscles and equipment.
// Everything is a draft until reviewed. Free: no API involved. Usage: node scripts/draft-feel-it.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const catalogue = JSON.parse(readFileSync('src/data/exercises.json', 'utf8'));
const written = JSON.parse(readFileSync('src/data/feel-it.common.json', 'utf8'));

// Everyday names; each is one of the words the feel-it rules accept for that muscle.
const NAME = {
  abdominals: 'abs', abductors: 'outer hips (abductors)', adductors: 'inner thighs (adductors)', biceps: 'biceps',
  calves: 'calves', chest: 'chest', forearms: 'forearms', glutes: 'glutes', hamstrings: 'hamstrings', lats: 'lats',
  'lower back': 'lower back', 'middle back': 'middle back', neck: 'neck', quadriceps: 'quads', shoulders: 'shoulders',
  traps: 'traps', triceps: 'triceps',
};

// Per movement pattern: two or three cues and the common mistake. General technique, never "push through" anything.
const PATTERN = {
  horizontal_push: { cues: ['Set your shoulder blades back and down before the first rep.', 'Lower under control to a full stretch across the chest.', 'Press with your elbows about 45° from your body.'], watchOut: 'Elbows flared wide: the front of the shoulders takes over.' },
  vertical_push: { cues: ['Brace your stomach and squeeze your glutes.', 'Press straight up, finishing over the middle of your foot.', 'Lower to about chin height under control.'], watchOut: 'Leaning back to finish the rep: the lower back takes the strain.' },
  horizontal_pull: { cues: ['Keep your back flat and your chest up.', 'Pull with your elbows, not your hands.', 'Squeeze your shoulder blades together, then let them open forward.'], watchOut: 'Swinging the torso: momentum replaces the back muscles.' },
  vertical_pull: { cues: ['Pull your shoulders down before you bend your arms.', 'Drive your elbows down towards your sides.', 'Let your arms straighten fully at the top.'], watchOut: 'Pulling with the hands and biceps: think elbows.' },
  squat: { cues: ['Brace your stomach before each rep.', 'Keep your knees in line with your toes.', 'Stand up through the middle of your foot.'], watchOut: 'Hips rising before the shoulders: the lower back takes over.' },
  lunge: { cues: ['Take a step long enough to keep the front shin fairly upright.', 'Lower the back knee towards the floor.', 'Drive up through the front heel.'], watchOut: 'Pushing off the back foot: the front leg does less.' },
  hinge: { cues: ['Push your hips back with soft knees.', 'Keep your back flat and the weight close to your legs.', 'Stand up by squeezing your glutes.'], watchOut: 'Rounding the back to reach lower: stop where it stays flat.' },
  hip_extension: { cues: ['Drive through your heels.', 'Squeeze your glutes hard at the top.', 'Keep your ribs down so the lower back stays neutral.'], watchOut: 'Arching the lower back at the top: the glutes stop short.' },
  knee_extension: { cues: ['Line your knee up with the pivot or the pad.', 'Straighten your leg fully and squeeze.', 'Lower slowly.'], watchOut: 'Kicking the weight up: momentum does the work.' },
  knee_flexion: { cues: ['Keep your hips still and pressed down.', 'Curl your heels towards your glutes.', 'Lower slowly to almost straight.'], watchOut: 'Hips lifting: the lower back helps out.' },
  hip_abduction: { cues: ['Sit or stand tall and keep your hips still.', 'Push your knees or leg out to the side.', 'Pause at the widest point.'], watchOut: 'Rocking the torso: the outer hips do less.' },
  hip_adduction: { cues: ['Keep your torso still.', 'Squeeze your legs together from the inner thighs.', 'Return slowly to a comfortable stretch.'], watchOut: 'Letting the weight snap back: control the way out.' },
  calf_raise: { cues: ['Lower your heels for a full stretch.', 'Pause at the bottom.', 'Rise as high as you can onto your toes.'], watchOut: 'Bouncing fast reps: the calves do little.' },
  chest_fly: { cues: ['Keep a soft, fixed bend in your elbows.', 'Open until you feel a stretch across the chest.', 'Bring your hands together as if hugging a barrel.'], watchOut: 'Bending the elbows more as you go: it turns into a press.' },
  shoulder_raise: { cues: ['Lead with your elbows.', 'Raise to shoulder height, no higher.', 'Lower slowly.'], watchOut: 'Shrugging and swinging: the traps take over.' },
  rear_delt: { cues: ['Keep a soft bend in your elbows.', 'Move your arms out and back, not up.', 'Pause with your arms wide.'], watchOut: 'Squeezing the shoulder blades hard: the upper back takes over.' },
  shrug: { cues: ['Lift your shoulders straight up towards your ears.', 'Pause at the top.', 'Lower all the way slowly.'], watchOut: 'Rolling the shoulders or bending the elbows: go straight up and down.' },
  elbow_flexion: { cues: ['Keep your elbows still at your sides.', 'Squeeze at the top.', 'Lower slowly to a straight arm.'], watchOut: 'Swinging the body: the biceps miss the hardest part.' },
  elbow_extension: { cues: ['Keep your upper arms still.', 'Straighten your arms fully and squeeze.', 'Return under control to a full bend.'], watchOut: 'Elbows drifting or flaring: the triceps lose tension.' },
  wrist: { cues: ['Rest your forearms so only the wrists move.', 'Move through the full range slowly.', 'Pause at the top.'], watchOut: 'Using the arms to move the weight: only the wrists should move.' },
  neck: { cues: ['Move slowly and only through a comfortable range.', 'Keep your shoulders still.', 'Use light resistance.'], watchOut: 'Jerky or loaded movements: keep neck work slow and light.' },
  core_flexion: { cues: ['Curl your ribs towards your hips.', 'Breathe out as you curl.', 'Lower slowly without dropping.'], watchOut: 'Pulling with the arms or hips: the abs do less.' },
  core_rotation: { cues: ['Turn from your ribs, not just your arms.', 'Keep your hips steady unless the move needs them.', 'Move slowly and under control.'], watchOut: 'Swinging the weight: momentum replaces the core.' },
  core_stability: { cues: ['Brace as if about to be poked in the stomach.', 'Keep your ribs down and glutes tight.', 'Hold still: no sagging or piking.'], watchOut: 'Lower back sagging: shorten the hold or the reach.' },
  olympic: { cues: ['Keep the bar close to your body.', 'Drive with your legs first, then pull.', 'Receive the bar with a braced, stable position.'], watchOut: 'Pulling with the arms too early: the legs and hips lose their drive.' },
  carry: { cues: ['Stand tall and brace your stomach.', 'Take short, quick steps.', 'Keep your shoulders level.'], watchOut: 'Leaning to one side: the load moves off your trunk muscles.' },
  jump: { cues: ['Land softly with bent knees and hips.', 'Keep your knees in line with your toes.', 'Reset between reps when you need to.'], watchOut: 'Landing stiff-legged: the knees and ankles take the impact.' },
  cardio: { cues: ['Start easy for the first few minutes.', 'Keep a pace you could still speak at, unless the plan says otherwise.', 'Stand or sit tall.'], watchOut: 'Starting too fast: the session ends early.' },
  mobility: { cues: ['Ease in until you feel a gentle pull.', 'Breathe slowly and relax into it.', 'Hold still; no bouncing.'], watchOut: 'Forcing the range: stop at a gentle pull.' },
  other: { cues: ['Move slowly and under control.', 'Keep your trunk braced.', 'Stop a rep before your form changes.'], watchOut: 'Rushing the movement: control is what makes it work.' },
};

const SETUP = {
  machine: 'Set the seat and pads to fit you before the first set.',
  smith: 'Set the bench or your feet so the bar moves where you would move it.',
  cable: 'Set the pulley height so the cable pulls along the line of the move.',
};

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

function draft(e) {
  const p = PATTERN[e.pattern] ?? PATTERN.other;
  const main = e.primaryMuscles.map((m) => NAME[m] ?? m);
  const helpers = e.secondaryMuscles.filter((m) => !e.primaryMuscles.includes(m)).slice(0, 2).map((m) => NAME[m] ?? m);
  const feelWhere = e.category === 'stretching'
    ? `${cap(list(main))}: a gentle, even stretch.`
    : `${cap(list(main))}${helpers.length ? `, with the ${list(helpers)} helping` : ''}.`;
  const setup = SETUP[e.resistance];
  const cues = setup ? [setup, ...p.cues.slice(0, 3)] : p.cues.slice(0, 3);
  return { feelWhere, cues, watchOut: p.watchOut, source: 'pattern', reviewed: false };
}

const out = {};
for (const e of catalogue) {
  out[e.id] = written[e.id] ? { ...written[e.id], source: 'written', reviewed: false } : draft(e);
}
writeFileSync('src/data/feel-it.json', JSON.stringify(out) + '\n');
const n = Object.values(out).filter((x) => x.source === 'written').length;
console.log(`Wrote src/data/feel-it.json: ${n} written one by one, ${catalogue.length - n} drafted from their pattern`);
