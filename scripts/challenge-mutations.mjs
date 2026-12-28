/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/when-does-it-alarm.ts';
export const testFile = 'src/challenge';

const frame = 'src/challenge/scenario-game.ts';
const byHand = "reproduces every case that was worked out by hand, with the real health tests";

export const mutations = [
  // The win and lose check.
  { name: 'a game with a wrong prediction is won', owner: 'is won only when every prediction is right', file: frame,
    before: 'won: right === cases.length',
    after: 'won: right >= cases.length - 1' },
  { name: 'a wrong prediction counts as right', owner: "is won in fresh games by the right formulas, and never when the APT counts every sample",
    before: "return measured / FACTOR <= prediction && prediction <= measured * FACTOR",
    after: "return !(measured / FACTOR <= prediction && prediction <= measured * FACTOR)" },
  // The lab's own outcome.
  { name: "the paper rule counts every sample", owner: byHand,
    before: "const needed = cutoff / (failure === 'bias' ? chance! : 0.5)",
    after: "const needed = cutoff" },
  { name: "a device without an alarm counts as a late one", owner: byHand,
    before: "if (alarm !== null) delays.push(alarm)",
    after: "delays.push(alarm ?? SAMPLES)" },
  { name: "the two tests are mixed up", owner: byHand,
    before: "const [rct, apt] = firstAlarms(",
    after: "const [apt, rct] = firstAlarms(" },
];
