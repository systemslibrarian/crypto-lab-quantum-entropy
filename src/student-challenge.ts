import starter from '../python/starters/when_does_it_alarm.py?raw';
import solution from '../python/solutions/when_does_it_alarm.py?raw';
import { mountScenarioPanel } from './challenge/panel';
import { createWhenDoesItAlarmGame } from './challenge/when-does-it-alarm';

export function mountQuantumEntropyChallenge(panel: HTMLElement): void {
  mountScenarioPanel(panel, {
    lab: 'quantum-entropy',
    level: 'Advanced',
    goal: 'Predict whether a health test notices a failed random source, and after how many samples.',
    intro:
      'In the health-test workshop above, you changed the cutoffs and watched which failures were found. Now you say it before the test runs. Each case has its own failure and its own cutoff. You write the rule that gives the delay, and then the lab lets 1001 devices fail in the same way and runs its real tests on all of them.',
    rules:
      'Every game has 6 new cases. At least 2 of them end with an alarm and at least 2 do not. Guessing wins fewer than 1 game in 500. A right formula does not lose by bad luck: the delay of the middle device is further away than the factor 1.25 less than once in a million cases. You win a game when all 6 predictions are right. An exception, a wrong return type or a timeout stops the run as an error, and an error is never counted as a win.',
    exercise: {
      id: 'when-does-it-alarm',
      label: 'Say when the alarm goes off',
      description:
        'There are six cases. In each one, a source of random bits has failed, and one test watches its samples from the first failed sample on. The lab simulates 1001 devices with this failure, and each sends 2048 samples. Your program must say after how many samples half of the devices have raised an alarm, or that this never happens.',
      inputHint:
        'Return a list of 6 numbers, in the order of "cases": the number of samples until half of the devices have an alarm, or 0 for no alarm.',
      apiHint:
        'def predict(scenario) -> list[float]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "cases", a list of 6 cases, and with "samples", "devices" and "factor", which are always 2048, 1001 and 1.25. Each case is a dictionary with "test", which is "RCT" or "APT", with "cutoff", the count that raises the alarm, with "window", the window of the APT, which is None for the RCT, with "failure", and with "chance". The failure "stuck" sends only ones. "alternating" sends 0, 1, 0, 1 and so on. With "bias", every sample is new and is a one with probability "chance". With "sticky", the source copies the sample before with probability "chance", and otherwise it sends a new, fair bit. For the first two failures, "chance" is None.',
      explanation:
        'The success rate is the percentage of fresh games for which all your predictions were right. It shows that you know what each test counts for these four failures. It does not show that a source is unpredictable when both tests are silent. The alternating source is completely predictable, and neither test ever notices it.',
      card: {
        construction:
          'The RCT counts how often the same value comes in a row, and it raises an alarm when a run is as long as the cutoff. The APT cuts the samples into windows. In each window it counts the samples that equal the first sample of that window, the first one included. It raises an alarm when the count reaches the cutoff, and it starts again from zero with the next window.',
        game: 'Both tests start fresh with the first failed sample. The delay of a case is the moment when half of the 1001 devices have raised an alarm. When fewer than half of them do so within 2048 samples, this counts as no alarm. Your delay is right when it is at most 1.25 times too long or too short.',
        budget: 'Reading the facts is free, and you may do it up to 8 times. You get one list of answers per game.',
        predict:
          'Suppose that a source sends 70 percent ones and the APT has a window of 1024 and a cutoff of 640. Before you run anything, decide which samples the test counts, and after about how many samples the count reaches 640.',
        notes: [
          'The delays that you see in the workshop above count from the start of the failure too, but there the tests have already seen healthy samples.',
          'The cutoffs in this game are teaching choices, not recommended settings.',
          'In every game, at least two cases end with an alarm and at least two do not.',
        ],
        links: [
          { href: 'https://doi.org/10.6028/NIST.SP.800-90B', label: 'NIST SP 800-90B, section 4.4: the two health tests' },
        ],
      },
      starter,
      solution,
      solutionTitle: 'Ask what the test really counts.',
      prediction: 'Every fresh game is won: 100% success.',
      solutionExplanation:
        'The RCT counts repeats. A sticky source repeats the sample before when it copies, and in half of the other cases too. A run as long as the cutoff needs one change and then only repeats, so its chance is the chance of a change times the chance of a repeat, taken once for each further sample. The program works out after how many samples half of the devices have seen such a run. The APT counts samples that equal the first one of the window. With a biased source, that first sample is a one for most devices, and only the ones move the count. So the delay is the cutoff divided by the share of ones, and it must fit into one window. A sticky or alternating source is balanced, so only about half of the samples count, and the APT stays silent. A program that lets every sample count is wrong in every game.',
      createGame: () => createWhenDoesItAlarmGame(),
    },
    returnShape:
      'In this lab, <code>predict(scenario)</code> returns a list of 6 numbers, for example <code>return [30, 0, 250, 0, 700, 0]</code>.',
    classroom: {
      steps: [
        'Run the starter without changing it. For each case, write down what the test counts and what the failure does to this count.',
        'Write down your six answers before you change the program.',
        'Finish the program and compare your measured success with your prediction.',
        'Find a failure that only the RCT notices and a failure that only the APT notices. Check both in the health-test workshop above.',
        'Describe a source that neither test notices and that an attacker can still predict completely. Say what that means for a certificate that only names these two tests.',
      ],
      handIn: 'Hand in your program, the exported results and your answers to the last two steps.',
    },
  });
}
