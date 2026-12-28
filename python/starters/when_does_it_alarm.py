def predict(scenario) -> list[float]:
    info = scenario.info()
    print("Each device sends", info["samples"], "samples.")

    answers = []
    for number, case in enumerate(info["cases"], 1):
        test = case["test"]        # "RCT" or "APT"
        cutoff = case["cutoff"]    # the count that raises the alarm
        window = case["window"]    # the window of the APT, None for the RCT
        failure = case["failure"]  # "stuck", "bias", "sticky" or "alternating"
        chance = case["chance"]    # the share of ones for "bias", the chance of a copy for "sticky"
        print("case", number, "-", test, "- cutoff", cutoff, "- window", window, "-", failure, chance)
        # TODO: after how many samples have half of the devices raised an alarm?
        # For now this says that no failure is ever noticed.
        answers.append(0)

    return answers  # one number for each case, in the same order; 0 means no alarm
