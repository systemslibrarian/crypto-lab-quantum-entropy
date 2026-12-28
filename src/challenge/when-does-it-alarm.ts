/**
 * Challenge game: say when a health test notices a failed source.
 *
 * Every game has six cases. In each one, 1001 devices have the same failure, and one test (RCT or
 * APT) with a given cutoff watches their samples. The student predicts after how many samples half
 * of the devices have an alarm, or 0 when fewer than half of them ever get one. Then the lab
 * simulates the devices and runs its own tests.
 */
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments'

import { firstAlarms, type Failure } from '../entropy/health-workshop.ts'
import { generateBits } from '../entropy/source.ts'
import type { BitStream } from '../entropy/types.ts'
import { createScenarioGame, drawAnswers, pick, randomBelow, type Outcome, type ScenarioRules } from './scenario-game.ts'

export const CASES = 6
/** At least this many cases end with an alarm, and at least this many without one. */
export const LEAST = 2
/** Devices with the same failure. The middle one gives the delay. */
export const DEVICES = 1001
/** Samples that each failed device sends. */
export const SAMPLES = 2048
/** A delay may be this many times too long or too short. */
export const FACTOR = 1.25
const WINDOWS = [128, 512, 1024] as const

export interface Case {
  readonly test: 'RCT' | 'APT'
  readonly cutoff: number
  /** The window of the APT, null for the RCT. */
  readonly window: number | null
  readonly failure: Failure
  /** The share of ones for "bias", the chance of a copy for "sticky", null for the others. */
  readonly chance: number | null
}

const SHAPE = 'the number of samples until the alarm, or 0 for no alarm.'

/** Both say "no alarm", or both name a delay and the two are close. */
export function agrees(prediction: number, measured: number): boolean {
  if (measured === 0 || prediction <= 0) return prediction === measured
  return measured / FACTOR <= prediction && prediction <= measured * FACTOR
}

export const rules: ScenarioRules<number> = {
  exercise: 'when-does-it-alarm',
  noun: 'case',
  shape: `each is ${SHAPE}`,
  read(item, place) {
    if (typeof item !== 'number' || !Number.isFinite(item)) throw new Error(`Item ${place} of your list is not a number. Return ${SHAPE}`)
    return item
  },
  agrees,
  say: (prediction) => (prediction === 0 ? 'no alarm' : `an alarm after ${prediction.toFixed(0)} samples`),
  toWire: (value) => value,
}

/* ---------- Thinking on paper ---------- */

/** The time after which half of the devices have had a run as long as the cutoff. */
function halfTime(repeat: number, cutoff: number): number {
  // A long run starts at a given sample with this chance: one change, then cutoff - 1 repeats.
  const start = (1 - repeat) * repeat ** (cutoff - 1)
  return Math.log(0.5) / Math.log1p(-start)
}

export interface Reading {
  readonly right: number
  readonly careless: {
    readonly aptCountsEverySample: number
    readonly rctNeedsOnlyTheCutoff: number
    readonly everyFailureIsFound: number
    readonly balancedIsNeverFound: number
  }
}

/** The right answer from two short formulas, and four careless ones. */
export function readCase({ test, cutoff, window, failure, chance }: Case): Reading {
  let right: number
  if (failure === 'stuck') {
    right = cutoff
  } else if (failure === 'alternating') {
    right = 0
  } else if (test === 'RCT') {
    const half = halfTime(failure === 'bias' ? chance! : (1 + chance!) / 2, cutoff)
    right = half <= SAMPLES ? half : 0
  } else {
    // Only the samples that equal the first one of the window count.
    const needed = cutoff / (failure === 'bias' ? chance! : 0.5)
    right = needed <= window! ? needed : 0
  }
  return {
    right,
    careless: {
      aptCountsEverySample: test === 'APT' && (failure === 'bias' || failure === 'stuck') ? cutoff : right,
      rctNeedsOnlyTheCutoff: test === 'RCT' ? cutoff : right,
      everyFailureIsFound: right || cutoff,
      balancedIsNeverFound: failure === 'sticky' || failure === 'alternating' ? 0 : right,
    },
  }
}

/** A careless answer must miss by so much that luck cannot save it. */
export function isFar(careless: number, right: number): boolean {
  return (careless === 0) !== (right === 0) || (right > 0 && Math.max(careless / right, right / careless) > 1.3)
}

/* ---------- Drawing the cases ---------- */

const between = (low: number, high: number): number => low + randomBelow(high - low + 1)
const aptCutoffFor = (window: number): number => between(Math.floor((window * 11) / 20), Math.floor((window * 9) / 10))

/** The run test meets a source that often copies its last bit. */
function rctSticky(alarm: boolean): Case {
  for (;;) {
    const chance = (5 * between(10, 17)) / 100
    const cutoff = between(16, 64)
    const half = halfTime((1 + chance) / 2, cutoff)
    if (alarm ? half >= 100 && half <= 1000 && half >= 2.5 * cutoff : half >= 6000) {
      return { test: 'RCT', cutoff, window: null, failure: 'sticky', chance }
    }
  }
}

/** The proportion test meets a source with too many ones. */
function aptBias(alarm: boolean): Case {
  for (;;) {
    const window = pick(WINDOWS)
    const chance = (alarm ? between(65, 74) : between(60, 70)) / 100
    const cutoff = aptCutoffFor(window)
    const expected = chance * window
    if (alarm ? cutoff <= 0.9 * expected : cutoff >= expected + 3.5 * Math.sqrt(expected * (1 - chance))) {
      return { test: 'APT', cutoff, window, failure: 'bias', chance }
    }
  }
}

/** Copying keeps the balance, so the proportion test sees nothing. It only makes the count less steady. */
function aptSticky(): Case {
  for (;;) {
    const window = pick(WINDOWS)
    const chance = (5 * between(10, 17)) / 100
    const cutoff = aptCutoffFor(window)
    if (cutoff >= window / 2 + 3.5 * Math.sqrt(((window / 4) * (1 + chance)) / (1 - chance))) {
      return { test: 'APT', cutoff, window, failure: 'sticky', chance }
    }
  }
}

const rctBias = (): Case => ({ test: 'RCT', cutoff: between(24, 40), window: null, failure: 'bias', chance: between(60, 70) / 100 })

function anyTest(failure: 'stuck' | 'alternating'): Case {
  const window = pick(WINDOWS)
  return randomBelow(2) === 1
    ? { test: 'RCT', cutoff: between(16, 64), window: null, failure, chance: null }
    : { test: 'APT', cutoff: aptCutoffFor(window), window, failure, chance: null }
}

const withAlarm: readonly (() => Case)[] = [() => rctSticky(true), () => aptBias(true), () => anyTest('stuck')]
const withoutAlarm: readonly (() => Case)[] = [() => rctSticky(false), () => aptBias(false), aptSticky, rctBias, () => anyTest('alternating')]

/** Draw first which cases end with an alarm. A sticky one for the RCT and a biased one for the APT are always among them. */
export function drawCases(): Case[] {
  const alarms = drawAnswers(CASES, LEAST)
  const places = alarms.flatMap((alarm, place) => (alarm ? [place] : []))
  const first = places.splice(randomBelow(places.length), 1)[0]
  const second = places.splice(randomBelow(places.length), 1)[0]
  for (;;) {
    const cases = alarms.map((alarm, place) => (place === first ? rctSticky(true) : place === second ? aptBias(true) : pick(alarm ? withAlarm : withoutAlarm)()))
    const reading = cases.map(readCase)
    const names = Object.keys(reading[0]!.careless) as (keyof Reading['careless'])[]
    if (names.every((name) => reading.some((one) => isFar(one.careless[name], one.right)))) return cases
  }
}

/* ---------- Running it ---------- */

let words = new Uint32Array(0)
let used = 0

/** A random number from 0 to 1. The words are fetched 16,384 at a time, because a game needs millions of them. */
function uniform(): number {
  if (used === words.length) {
    words = crypto.getRandomValues(new Uint32Array(16_384))
    used = 0
  }
  used += 1
  return words[used - 1]! / 4_294_967_296
}

/** The samples that one failed device sends. */
function failedSource({ failure, chance }: Case): BitStream {
  switch (failure) {
    case 'alternating':
      return Uint8Array.from({ length: SAMPLES }, (_, place) => place % 2)
    case 'stuck':
      return generateBits(SAMPLES, { pOne: 0.5, persistence: 0, stuck: 1 })
    case 'bias':
      return generateBits(SAMPLES, { pOne: chance!, persistence: 0, stuck: null }, uniform)
    case 'sticky':
      return generateBits(SAMPLES, { pOne: 0.5, persistence: chance!, stuck: null }, uniform)
  }
}

export function runCase(one: Case): Outcome<number> {
  const { test, cutoff, window } = one
  const delays: number[] = []
  for (let device = 0; device < DEVICES; device += 1) {
    const bits = failedSource(one)
    // The lab runs both tests together. The one that is not asked for gets a cutoff that it cannot reach.
    const [rct, apt] = firstAlarms(bits, window ?? SAMPLES, test === 'APT' ? cutoff : SAMPLES + 1, test === 'RCT' ? cutoff : SAMPLES + 1)
    const alarm = test === 'RCT' ? rct : apt
    if (alarm !== null) delays.push(alarm)
  }
  delays.sort((left, right) => left - right)
  const delay = delays[(DEVICES - 1) / 2] ?? 0
  return {
    answer: delay,
    why: delay
      ? `The ${test} with cutoff ${cutoff} had raised an alarm on half of the ${DEVICES} devices after ${delay} samples.`
      : `The ${test} with cutoff ${cutoff} raised an alarm on only ${delays.length} of ${DEVICES} devices within ${SAMPLES} samples, so this counts as no alarm.`,
    evidence: { ...one, devices_with_alarm: delays.length, middle_delay: delay },
  }
}

/** One fresh game for the browser Challenge. */
export function createWhenDoesItAlarmGame(cases: readonly Case[] = drawCases()): StudentGame<number[]> {
  return createScenarioGame(rules, {
    info: { samples: SAMPLES, devices: DEVICES, factor: FACTOR, cases: cases.map((one) => ({ ...one })) },
    names: cases.map((_, place) => `case ${place + 1}`),
    run: async () => {
      const outcomes: Outcome<number>[] = []
      for (const one of cases) {
        outcomes.push(runCase(one))
        await new Promise((resolve) => setTimeout(resolve)) // let the page draw between two cases
      }
      return outcomes
    },
  })
}
