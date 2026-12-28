import { describe, expect, it } from 'vitest'

import fixture from '../../python/fixtures/cases.json'
import { agrees, CASES, createWhenDoesItAlarmGame, drawCases, isFar, readCase, runCase, type Case } from './when-does-it-alarm.ts'

/** Cases with delays worked out by hand. The Python kit reproduces the same file. */
const byHand = fixture.cases.map((one) => ({ ...one, case: one.case as Case }))

/** A student's program, written again here from the rules of the game. It steps through the samples one by one. */
const judge = ({ test, cutoff, window, failure, chance }: Case, aptCountsEverySample = false): number => {
  if (failure === 'stuck') return cutoff
  if (failure === 'alternating') return 0
  if (test === 'APT') {
    if (failure === 'sticky') return 0 // The cutoff is always far above one half of the window.
    if (aptCountsEverySample) return cutoff
    return cutoff / chance! <= window! ? cutoff / chance! : 0
  }
  const repeat = failure === 'bias' ? chance! : 0.5 + chance! / 2
  // The chance that no run of the cutoff has started yet falls by this factor with every sample.
  const quiet = 1 - (1 - repeat) * repeat ** (cutoff - 1)
  let left = 1
  for (let sample = 1; sample <= 2048; sample += 1) {
    left *= quiet
    if (left <= 0.5) return sample
  }
  return 0
}

describe('When does the test notice Challenge', () => {
  it('reproduces every case that was worked out by hand, with the real health tests', () => {
    expect(byHand).toHaveLength(11)
    for (const { why, case: one, delay } of byHand) {
      expect(agrees(delay, runCase(one).answer), why).toBe(true)
      expect(Math.abs(readCase(one).right - delay), why).toBeLessThanOrEqual(0.6)
      expect(agrees(judge(one), delay), why).toBe(true)
    }
  }, 30_000)

  it('gives the program the cases and the size of the experiment, and nothing about the outcome', async () => {
    const cases = byHand.slice(0, 6).map((one) => one.case)
    expect(await createWhenDoesItAlarmGame(cases).oracles.info!(null)).toEqual({ samples: 2048, devices: 1001, factor: 1.25, cases })
  })

  it('is won in fresh games by the right formulas, and never when the APT counts every sample', async () => {
    for (let trial = 0; trial < 5; trial += 1) {
      const cases = drawCases()
      const game = createWhenDoesItAlarmGame(cases)
      expect(await game.finish(game.parseResult(cases.map((one) => judge(one))))).toMatchObject({ won: true, title: 'All 6 predictions are right' })
      const careless = createWhenDoesItAlarmGame(cases)
      const lost = await careless.finish(careless.parseResult(cases.map((one) => judge(one, true))))
      expect(lost.won).toBe(false)
      expect(lost.detail).toMatch(/^Your program predicted an alarm after \d+ samples\. The APT with cutoff \d+ (had raised an alarm on half|raised an alarm on only \d+) of /)
    }
  }, 60_000)

  it('draws all 50 lists of alarms, and all four careless rules miss by far every time', () => {
    const lists = new Set<string>()
    for (let draw = 0; draw < 2000; draw += 1) {
      const cases = drawCases()
      expect(cases).toHaveLength(CASES)
      const readings = cases.map(readCase)
      cases.forEach((one, place) => expect(isFar(judge(one), readings[place]!.right), JSON.stringify(one)).toBe(false))
      const careless = Object.keys(readings[0]!.careless) as (keyof (typeof readings)[0]['careless'])[]
      expect(careless).toHaveLength(4)
      for (const rule of careless) expect(readings.some((one) => isFar(one.careless[rule], one.right)), rule).toBe(true)
      lists.add(readings.map((one) => one.right > 0).join())
    }
    // Some list is missing after 2,000 draws with a chance below 1 in 10^15.
    expect(lists.size).toBe(50)
  }, 30_000)

  it('accepts a delay that is at most 1.25 times too long or too short, and 0 only for no alarm', () => {
    expect([80, 100, 125].map((prediction) => agrees(prediction, 100))).toEqual([true, true, true])
    expect([79, 126, 0, -100].map((prediction) => agrees(prediction, 100))).toEqual([false, false, false, false])
    expect([0, 1, 2048].map((prediction) => agrees(prediction, 0))).toEqual([true, false, false])
  })
})
