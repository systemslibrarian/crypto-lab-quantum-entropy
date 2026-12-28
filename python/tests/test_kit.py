"""Checks for the take-home kit. Run from the kit's folder: python3 -m unittest discover -s tests"""

import json
import math
import unittest

from kit_checks import ROOT, FrameChecks, oracle, run_game

CASES = json.loads((ROOT / "fixtures" / "cases.json").read_text(encoding="utf-8"))["cases"]

# If 42 to 58 in 100 devices would give the same verdict, luck cannot change it: with 1001 devices,
# 0.079 is 5 standard deviations of the part that has alarmed by a given moment.
LUCK = 5 * math.sqrt(0.25 / oracle.DEVICES)


def runs_by_sample(cutoff, chance):
    """The exact share of sticky devices with an RCT alarm after 1, 2, 3 ... samples."""
    repeat = (1 + chance) / 2
    run, alarmed, shares = [1.0] + [0.0] * (cutoff - 2), 0.0, [0.0]
    for _ in range(oracle.SAMPLES - 1):
        alarmed += run[-1] * repeat
        run = [sum(run) * (1 - repeat)] + [share * repeat for share in run[:-1]]
        shares.append(alarmed)
    return shares


class QuantumEntropyTests(FrameChecks, unittest.TestCase):
    EXERCISE = "when-does-it-alarm"
    SOLUTION = STARTER = "when_does_it_alarm.py"
    # This program lets the APT count every sample, not only those that equal the first one.
    CONTROL = ("delay = cutoff / share", "delay = cutoff")
    WRONG_ITEMS = ("23", None, True, [23], {"delay": 23})

    def wrong(self, answer):
        return answer * 1.8 if answer else 100

    def test_cases_worked_out_by_hand_are_reproduced(self):
        cases = [one["case"] for one in CASES]
        predicted = self.program()(run_game.open_oracle(oracle.create_game(self.EXERCISE, cases))[0])
        for one, prediction, outcome in zip(CASES, predicted, oracle.replay(cases), strict=True):
            with self.subTest(one["why"]):
                self.assertAlmostEqual(prediction, one["delay"], delta=0.6)
                self.assertAlmostEqual(oracle.read_case(one["case"])[0], one["delay"], delta=0.6)
                self.assertTrue(oracle.agrees(one["delay"], outcome.answer), outcome.why)

    def test_both_parts_of_the_rule_count(self):
        for prediction, measured, right in ((0, 0, True), (0, 100, False), (100, 0, False), (80, 100, True), (79.9, 100, False),
                                            (125, 100, True), (125.1, 100, False), (-1, 0, False), (-5, 100, False)):
            self.assertEqual(oracle.agrees(prediction, measured), right, (prediction, measured))

    def test_every_game_catches_each_careless_rule(self):
        kinds = set()
        for _ in range(1500):
            cases = oracle.draw_cases()
            reading = [oracle.read_case(case) for case in cases]
            alarms = sum(right > 0 for right, _ in reading)
            self.assertTrue(oracle.LEAST <= alarms <= oracle.CASES - oracle.LEAST)
            for name in reading[0][1]:
                self.assertTrue(any(oracle.far(careless[name], right) for right, careless in reading), name)
            for case, (right, _) in zip(cases, reading):
                self.assertEqual(case["window"] is None, case["test"] == "RCT")
                self.assertEqual(case["chance"] is None, case["failure"] in ("stuck", "alternating"))
                kinds.add((case["test"], case["failure"], right > 0))
        self.assertEqual(len(kinds), 10)

    def test_the_formula_for_sticky_sources_is_close_to_the_exact_delay(self):
        checked = 0
        for chance in (0.5, 0.65, 0.8, 0.85):
            for cutoff in range(16, 65, 3):
                case = oracle.case_of("RCT", cutoff, None, "sticky", chance)
                half = oracle.read_case(case)[0]
                shares = runs_by_sample(cutoff, chance)
                if 100 <= half <= 1000 and half >= 2.5 * cutoff:
                    early = next(k for k, share in enumerate(shares, 1) if share >= 0.5 - LUCK)
                    late = next(k for k, share in enumerate(shares, 1) if share >= 0.5 + LUCK)
                    self.assertTrue(0.79 < early / half and late / half < 1.26, case)
                    checked += 1
                elif half == 0 and shares[-1] < 0.2:
                    checked += 1
        self.assertGreater(checked, 30)

    def test_the_counters(self):
        counters = oracle.Counters(3)
        for ones, expected in ((0b11, 0), (0b01, 0), (0b11, 0b01), (0b10, 0b11)):
            counters.add(ones)
            self.assertEqual(counters.reached() & 0b11, expected)
        counters.keep(0b01)
        counters.add(0b11)
        self.assertEqual(counters.digits[0] & 0b11, 0b10)
        for chance in (0.05, 0.65):
            count = sum(oracle.happens(chance).bit_count() for _ in range(400))
            self.assertLess(abs(count / 400 / oracle.DEVICES - chance), 0.005)


if __name__ == "__main__":
    unittest.main()
