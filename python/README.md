# Quantum Entropy Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-quantum-entropy/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/when_does_it_alarm.py` and read it. It prints the six cases of each game.
2. Run it. It says that no failure is ever noticed, so it wins no games yet.

   ```sh
   python3 run_game.py starters/when_does_it_alarm.py
   ```

3. Replace the TODO by your own rule.

On Windows, type `py` instead of `python3`.

## The exercise

A source of random bits has failed. One health test watches its samples, one after the other. In each
case, 1001 devices have the same failure, and each device sends 2048 samples. After how many samples
has the test raised an alarm on half of the devices?

The two tests start fresh with the first failed sample:

- The Repetition Count Test (RCT) counts how often the same value comes in a row. It raises an alarm
  when a run is as long as the cutoff.
- The Adaptive Proportion Test (APT) cuts the samples into windows. In each window it counts the samples
  that equal the first sample of the window, the first one included. It raises an alarm when the count
  reaches the cutoff. With the next window the count starts again.

`scenario.info()` returns a dictionary:

| Name | Value |
| --- | --- |
| `samples` | how many samples each device sends, always 2048 |
| `devices` | how many devices have the same failure, always 1001 |
| `factor` | how many times too long or too short your delay may be, always 1.25 |
| `cases` | a list of six cases |

Each case is a dictionary:

| Name | Value |
| --- | --- |
| `test` | `"RCT"` or `"APT"` |
| `cutoff` | the count that raises the alarm |
| `window` | the window of the APT: 128, 512 or 1024. `None` for the RCT |
| `failure` | `"stuck"`, `"bias"`, `"sticky"` or `"alternating"` |
| `chance` | a number from 0 to 1 for `"bias"` and `"sticky"`, `None` for the others |

| Failure | What the source does |
| --- | --- |
| `"stuck"` | it sends only ones |
| `"bias"` | every sample is new, and it is a one with probability `chance` |
| `"sticky"` | with probability `chance` it copies the sample before; otherwise it sends a new, fair bit |
| `"alternating"` | it sends 0, 1, 0, 1 and so on |

`predict(scenario)` must return a list of six numbers, in the order of the cases: the number of samples
until half of the devices have an alarm, or 0 for no alarm. When fewer than half of the devices raise
an alarm within the 2048 samples, this counts as no alarm.

A delay is right when it is at most 1.25 times too long or too short. You win a game when all six
predictions are right. In every game at least two cases end with an alarm and at least two do not.
Guessing practically never wins.

A right formula practically never loses by bad luck. The delay of the middle device lies more than 1.25
times away from the expected one less than once in a million cases.

You may call `scenario.info()` up to 8 times per game. `run_game.py` prints what happened in each
game, then your success rate with a 95% interval. Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the scenario.
The devices run only after your answer is in. Your program may use 4 seconds for each game. An error, a
broken rule or more time than that ends the whole run, and the stopped game is not a win and not a loss.

## One difference from the page

The page simulates one device after the other. This kit runs all 1001 devices at the same time and
keeps one bit for each of them in a large Python number. The failures and the two tests follow the same
rules, so the delays are the same.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: a worked answer. Try it yourself first.
- `oracle.py`: the drawing of the game, the failed sources and the two tests.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: the frame of the game, the separate process and small helper functions. You do not need
  to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

This is a teaching model. Do not use it to check a real entropy source.
