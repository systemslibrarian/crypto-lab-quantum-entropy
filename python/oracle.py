"""The Quantum Entropy game: a source fails, and a health test may or may not notice.

Your job is to say whether the test raises an alarm, and after how many samples.

This file is a separate Python version of the game on the page. It watches 1001 devices with the same
failure at the same time. To be fast, it keeps one bit for each device inside a large Python number,
so that one operation such as `now ^ before` handles all the devices together.
"""

import math
import secrets

from labkit.scenario import Game, Outcome, Round, Rules, draw_answers

EXERCISES = ("when-does-it-alarm",)
CASES = 6
LEAST = 2          # at least this many cases end with an alarm, and at least this many without one
DEVICES = 1001     # devices with the same failure; the middle one gives the delay
SAMPLES = 2048     # samples that each failed device sends
FACTOR = 1.25      # a delay may be this many times too long or too short
WINDOWS = (128, 512, 1024)
SHAPE = "the number of samples until the alarm, or 0 for no alarm."


# ---------- The rules ----------

def read(item, place):
    if isinstance(item, bool) or not isinstance(item, (int, float)):
        raise TypeError(f"Item {place} of your list is not a number. Return {SHAPE}")
    return float(item)


def agrees(prediction, measured):
    """Both say "no alarm", or both name a delay and the two are close."""
    if measured == 0 or prediction <= 0:
        return prediction == measured
    return measured / FACTOR <= prediction <= measured * FACTOR


RULES = Rules("case", f"each is {SHAPE}", read, agrees,
              lambda prediction: "no alarm" if prediction == 0 else f"an alarm after {prediction:.0f} samples")


# ---------- Thinking on paper ----------

def read_case(case):
    """The right answer from two short formulas, and four careless ones."""
    test, cutoff, window, failure, chance = (case[name] for name in ("test", "cutoff", "window", "failure", "chance"))
    if failure == "stuck":
        right = cutoff
    elif failure == "alternating":
        right = 0
    elif test == "RCT":
        repeat = chance if failure == "bias" else (1 + chance) / 2
        half = math.log(0.5) / math.log(1 - (1 - repeat) * repeat ** (cutoff - 1))
        right = half if half <= SAMPLES else 0
    else:
        needed = cutoff / (chance if failure == "bias" else 0.5)
        right = needed if needed <= window else 0
    return right, {
        "every sample counts for the APT": cutoff if test == "APT" and failure in ("bias", "stuck") else right,
        "the RCT alarms after as many samples as its cutoff": cutoff if test == "RCT" else right,
        "every failure is found": right or cutoff,
        "a balanced failure is never found": 0 if failure in ("sticky", "alternating") else right,
    }


# ---------- Drawing the cases ----------

def between(low, high):
    return low + secrets.randbelow(high - low + 1)


def percent(low, high):
    return between(low, high) / 100


def case_of(test, cutoff, window, failure, chance):
    return {"test": test, "cutoff": cutoff, "window": window, "failure": failure, "chance": chance}


def rct_sticky(alarm):
    """The run test meets a source that often copies its last bit."""
    while True:
        chance, cutoff = 5 * between(10, 17) / 100, between(16, 64)
        repeat = (1 + chance) / 2
        half = math.log(0.5) / math.log(1 - (1 - repeat) * repeat ** (cutoff - 1))
        if (100 <= half <= 1000 and half >= 2.5 * cutoff) if alarm else half >= 6000:
            return case_of("RCT", cutoff, None, "sticky", chance)


def apt_bias(alarm):
    """The proportion test meets a source with too many ones."""
    while True:
        window, chance = secrets.choice(WINDOWS), percent(65, 74) if alarm else percent(60, 70)
        cutoff, expected = between(window * 11 // 20, window * 9 // 10), chance * window
        if cutoff <= 0.9 * expected if alarm else cutoff >= expected + 3.5 * math.sqrt(expected * (1 - chance)):
            return case_of("APT", cutoff, window, "bias", chance)


def apt_sticky():
    """Copying keeps the balance of zeros and ones, so the proportion test sees nothing. It only makes the count less steady."""
    while True:
        window, chance = secrets.choice(WINDOWS), 5 * between(10, 17) / 100
        cutoff = between(window * 11 // 20, window * 9 // 10)
        if cutoff >= window / 2 + 3.5 * math.sqrt(window / 4 * (1 + chance) / (1 - chance)):
            return case_of("APT", cutoff, window, "sticky", chance)


def any_cutoff(failure):
    window = secrets.choice(WINDOWS)
    if secrets.randbelow(2):
        return case_of("RCT", between(16, 64), None, failure, None)
    return case_of("APT", between(window * 11 // 20, window * 9 // 10), window, failure, None)


def rct_bias():
    return case_of("RCT", between(24, 40), None, "bias", percent(60, 70))


WITH_ALARM = (lambda: rct_sticky(True), lambda: apt_bias(True), lambda: any_cutoff("stuck"))
WITHOUT_ALARM = (lambda: rct_sticky(False), lambda: apt_bias(False), apt_sticky, rct_bias, lambda: any_cutoff("alternating"))


def draw_cases():
    """Draw first which cases end with an alarm. A sticky one for the RCT and a biased one for the APT are always among them."""
    alarms = draw_answers(CASES, LEAST)
    places = [place for place, alarm in enumerate(alarms) if alarm]
    first = places.pop(secrets.randbelow(len(places)))
    second = places.pop(secrets.randbelow(len(places)))
    while True:
        cases = [WITH_ALARM[0]() if place == first else WITH_ALARM[1]() if place == second else
                 secrets.choice(WITH_ALARM if alarm else WITHOUT_ALARM)() for place, alarm in enumerate(alarms)]
        reading = [read_case(case) for case in cases]
        if all(any(far(careless[name], right) for right, careless in reading) for name in reading[0][1]):
            return cases


def far(careless, right):
    """A careless answer must miss by so much that luck cannot save it."""
    return (careless == 0) != (right == 0) or (right > 0 and max(careless / right, right / careless) > 1.3)


# ---------- The devices and the two tests ----------

EVERY = 2**DEVICES - 1


def happens(chance):
    """For each device: 1 with this chance. It reads the chance as a binary fraction of 20 digits."""
    digits, result = round(chance * 2**20), 0
    for place in range(20):
        coin = secrets.randbits(DEVICES)
        result = coin | result if digits >> place & 1 else coin & result
    return result


def samples_of(failure, chance):
    """The bits of all devices, one large number for each moment."""
    before = secrets.randbits(DEVICES)
    for moment in range(SAMPLES):
        if failure == "stuck":
            now = EVERY
        elif failure == "alternating":
            now = EVERY if moment % 2 else 0
        elif failure == "bias":
            now = happens(chance)
        else:  # sticky: copy the bit before, or draw a fair one
            copy = happens(chance)
            now = copy & before | ~copy & secrets.randbits(DEVICES)
        yield moment, now
        before = now


class Counters:
    """A counter for each device. Digit number k of all the counters is kept in one large number."""

    def __init__(self, cutoff):
        self.digits, self.cutoff = [0] * cutoff.bit_length(), cutoff

    def add(self, ones):
        for place, digit in enumerate(self.digits):
            self.digits[place], ones = digit ^ ones, digit & ones

    def keep(self, devices):
        """Set the counters of all other devices back to zero."""
        self.digits = [digit & devices for digit in self.digits]

    def reached(self):
        """The devices whose counter shows exactly the cutoff."""
        result = EVERY
        for place, digit in enumerate(self.digits):
            result &= digit if self.cutoff >> place & 1 else ~digit
        return result


def watch(case):
    """Return after how many samples half of the devices have an alarm, and how many alarm at all if it is fewer."""
    counters, alarmed, before, reference = Counters(case["cutoff"]), 0, 0, 0
    for moment, now in samples_of(case["failure"], case["chance"]):
        if case["test"] == "RCT":  # the length of the current run of equal samples
            counters.keep(EVERY ^ before ^ now if moment else 0)
            counters.add(EVERY)
        else:                      # how often the first sample of the window has come
            if moment % case["window"] == 0:
                reference = now
                counters.keep(0)
            counters.add(EVERY ^ reference ^ now)
        alarmed |= counters.reached()
        if alarmed.bit_count() > DEVICES // 2:
            return moment + 1, alarmed.bit_count()
        before = now
    return 0, alarmed.bit_count()


def replay(cases):
    outcomes = []
    for case in cases:
        delay, count = watch(case)
        name = f"The {case['test']} with cutoff {case['cutoff']}"
        outcomes.append(Outcome(delay, f"{name} had raised an alarm on half of the {DEVICES} devices after {delay} samples." if delay else
                                f"{name} raised an alarm on only {count} of {DEVICES} devices within {SAMPLES} samples, so this counts as no alarm."))
    return outcomes


def create_game(exercise, dealt=None):
    if exercise not in EXERCISES:
        raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
    cases = dealt or draw_cases()
    names = [f"case {number}" for number in range(1, len(cases) + 1)]
    return Game(RULES, Round({"samples": SAMPLES, "devices": DEVICES, "factor": FACTOR, "cases": cases}, names, lambda: replay(cases)))
