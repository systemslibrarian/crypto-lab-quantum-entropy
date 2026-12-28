import math


def predict(scenario) -> list[float]:
    info = scenario.info()
    answers = []
    for case in info["cases"]:
        cutoff, failure, chance = case["cutoff"], case["failure"], case["chance"]
        if failure == "stuck":
            # Every sample is the same, so both tests count every sample.
            delay = cutoff
        elif failure == "alternating":
            # No sample repeats the one before, and only half of a window equals its first sample.
            delay = 0
        elif case["test"] == "RCT":
            # How likely is it that a sample equals the one before? A fair new bit also does so half of the time.
            repeat = chance if failure == "bias" else chance + (1 - chance) / 2
            # A long run can start at any sample: one change, and then cutoff - 1 repeats.
            start = (1 - repeat) * repeat ** (cutoff - 1)
            # After this many samples, half of the devices have had such a run.
            delay = math.log(0.5) / math.log(1 - start)
            if delay > info["samples"]:
                delay = 0
        else:
            # The APT counts only the samples that equal the first one of the window.
            share = chance if failure == "bias" else 1 / 2
            delay = cutoff / share
            if delay > case["window"]:
                delay = 0  # the window ends first, and the count starts again
        answers.append(delay)
    return answers
