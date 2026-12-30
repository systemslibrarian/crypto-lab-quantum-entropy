# Quantum Entropy — crypto-lab

**QRNG · min-entropy · randomness extraction.** A *modeled* biased beam-splitter QRNG — the bits come from the browser CSPRNG, not from photons — feeding real entropy accounting and a real extractor that turns a partially predictable stream into fewer bits with an explicit statistical-distance bound.

## What It Is

An interactive, browser-only demo of the front half of a randomness stack: a **modeled beam-splitter QRNG** feeding **real entropy measurements** (Shannon entropy vs min-entropy, `H∞ = −log₂ max p`), **real von Neumann debiasing**, a **real Toeplitz-matrix randomness extractor** (2-universal hashing over GF(2), with Leftover Hash Lemma accounting), and **continuous health tests illustrating the RCT and APT defined by NIST SP 800-90B §4.4** — stateful monitors whose run/window state survives emission boundaries, whose cutoffs derive from a commissioned entropy claim, and whose alarms latch and block the extractor until an explicit recommissioning action. The whole pipeline is placed in the SP 800-90C architecture: entropy source → health tests → conditioning → DRBG seed → DRBG.

**Two lanes, kept separate on purpose.** Every number used for cryptographic accounting (the extraction budget k, the health-test claim, the whole-block one-guess probability) comes from the **configured source model** — for this repeat-or-fresh Markov model, the exact probability of its most likely 256-bit path, computed by dynamic program and verified against exhaustive enumeration in tests. Statistics measured on the emitted sample (bias p̂, predictor accuracy) are displayed as **observed diagnostics** and are never promoted into a guarantee — measuring your own input and calling it a bound is the classic accounting sin this lab exists to teach.

Quantum measurements can supply randomness under a specified device and adversary model. A physical source may produce biased or correlated bits, or leak information about them through its hardware. The security claim depends on the source and readout assumptions and on what the adversary can observe. A qualified min-entropy bound and the extractor's assumptions determine the number of output bits that can be bounded close to uniform. For an example with a characterized measurement device and an untrusted source, see [Cao et al., §§ I–II](https://doi.org/10.1103/PhysRevX.6.011020).

**What's real vs modeled:** the photon source is a labeled **model** (the browser CSPRNG plays the role of the quantum process, so the imperfections — detector mismatch, afterpulsing correlation, a stuck detector — are learner-controllable). Everything downstream of the raw bit stream is real math running on those actual bits: the entropy measurements, the debiaser, the GF(2) matrix–vector multiply, the LHL arithmetic, and the 800-90B tests with their spec-derived cutoffs.

**Security model & honesty:** no real quantum hardware, no device-independent certification, and no claim that passing anything here certifies entropy. This demo does **not** prove any generated bits are random — it shows the *accounting* by which real systems bound what an attacker faces. Not production crypto — a teaching demo. All bit material is per-session, in memory only.

## Exhibits

1. **The source** — a modeled beam-splitter QRNG, drawn as a live diagram (photon → half-silvered mirror → detectors A/B with click percentages), with learner-controlled detector mismatch (bias), afterpulsing (lag-1 correlation), and a stick-the-detector failure switch. Emits 4,096-bit raw streams.
2. **Shannon vs min-entropy** — the chart plots both entropies against the observed frequency of the more common bit. At a configured 53/47 bias, the independent source has Shannon entropy 0.9974 and min-entropy 0.9159 bits per bit. A separate display gives the probability of one optimal guess for a complete 256-bit block. This probability uses the configured source model, including its persistence. The predictor score describes the sample.
3. **Von Neumann debiasing** — step through pairs (01→0, 10→1, 00/11→discard). Independent draws at a fixed nonconstant bias p yield independent, fair retained bits. In the stationary repeat-or-fresh model, q is the probability of copying the previous bit. A fresh draw can also match it. The expected retained bits per input bit are (1−q)p(1−p), or zero for a stuck source. A streaky stream can pass the sample frequency check while still showing first-order dependence.
4. **Toeplitz extraction** — a real m×256 Toeplitz matrix from a fresh, uniform seed independent of the raw input, and a real GF(2) matrix–vector multiply. The Leftover Hash Lemma supplies an upper bound ½·√(2^(m−k)) on the distance from uniform output with the public seed. Requiring that bound to be at most a target ε gives m ≤ k + 2 − 2·log₂(1/ε). The budget k is model block min-entropy. Changing m or the input clears the old output and its worked example. The accept/warn lines (2⁻³²/2⁻¹⁰) are this lab's teaching policy.
5. **Continuous health tests (SP 800-90B §4.4 RCT + APT)** — cutoffs derive from a *commissioned* per-sample entropy claim (0.915 bit/sample for the default 53/47 device — claiming H = 1 for it would false-alarm the APT roughly a thousand times too often, a mistake an earlier version of this lab made and now teaches). Monitor state persists across emissions, runs and windows straddle chunk boundaries correctly, and an alarm **latches**: the extractor refuses input until you repair the source and explicitly recommission. Stick a detector: bits keep flowing while the boundary slams shut — a dead source outputs a beautiful constant.
6. **The architecture** — where this sits in SP 800-90C, which stages the sibling demos own, and how a Bell-certified device-independent protocol can reduce device trust under its own assumptions. The linked e91 CHSH exhibit introduces the Bell test.
7. **Challenge** — write a Python program that predicts when a health test notices a failed source.

### High entropy rate versus uniformity

Exhibit 4 includes a separate 1,000-bit distribution model: vary a public zero prefix of length d while the remaining bits are independent and fair. It calculates min-entropy 1,000−d, entropy rate, and total variation distance 1−2⁻ᵈ. At d=10, the rate is 99% but distance from uniform is 1023/1024. An exhaustive small-distribution test checks the calculation and both endpoints. This is not a physical-source certificate, quantum implementation, or change to the existing 256-bit extractor.

Related research: Jain, Mutreja and Roberts, [Certified Randomness with Optimal Rate](https://arxiv.org/abs/2609.38945), 30 September 2026 (preprint, quantum random oracle model). The example illustrates a distinction between guarantees; it does not reproduce or refute the paper. Secrecy also depends on adversary information: published beacon output is not a secret OTP.

## Challenge: When Does the Test Notice?

The [Challenge panel](https://systemslibrarian.github.io/crypto-lab-quantum-entropy/#challenge) lets students write and run Python in the page. It has one exercise, at advanced level.

| The program receives | It must return |
| --- | --- |
| six failed sources, each with the health test that watches it (RCT or APT), its cutoff and window, and the kind and strength of the failure | a list of six numbers: the samples until half of the devices have an alarm, or `0` for no alarm |

A game is won only when all answers agree with the lab. The lab computes no outcome before it has the answers. It then simulates 1,001 devices with each failure and runs this page's own health tests on 2,048 samples of each device. A delay may be 1.25 times too long or too short.

| Program | Predicted wins | Why |
| --- | --- | --- |
| The worked solution | every game | It asks how fast long runs start, and how fast equal samples add up in a window. |
| The starter, which answers `0` for everything | none | In every game two to four cases end with an alarm. |
| A program that lets the APT count every sample | none | In every game a biased source meets the APT, which counts only samples equal to the first one. |
| The best guess without the facts | fewer than 1 in 500 | The cases with an alarm are drawn first, and the 50 possible lists are equally likely. |

The page counts wins over 10 to 20 fresh games and shows the success rate with a 95% interval. An exception, a wrong return type or a timeout stops the run as an error and is never counted as a win. The delay of the middle device is steady: a right formula loses to bad luck in fewer than 1 of 200,000 games.

The rules of the game are in `src/challenge/when-does-it-alarm.ts`. Python runs in the browser with Pyodide, which is served from this site and is loaded only after the first run.

**Python kit.** The panel links to `quantum-entropy-python-kit.zip`, which plays the same game on your own computer. It needs Python 3.10 or newer and nothing else. Its source is in [`python/`](python/), with its own [README](python/README.md).

## When to Use It

- To understand why "quantum RNG" on a spec sheet is the *start* of a security argument, not the end of one.
- To see the difference between Shannon entropy and min-entropy on the same data, and why NIST SP 800-90B counts only the latter.
- To learn what a randomness extractor actually buys and what it costs (a seed, and output length as a security parameter).
- **Do NOT use it** to generate key material, to evaluate a real entropy source (a real SP 800-90B assessment involves far more than the two measures shown), or as an implementation reference for production conditioning.

## Live Demo

**<https://systemslibrarian.github.io/crypto-lab-quantum-entropy/>**

Emit photons from an imperfect device, watch the two entropy numbers diverge, step von Neumann pairs, break the debiaser with correlation, extract with a real Toeplitz matrix and overdraw the entropy budget, and trip the 800-90B health tests with a stuck detector.

## What Can Go Wrong

- **Interpreting a bit count as guesswork.** For 256 independent bits with P(1) = 0.53, the Shannon entropy is about 255.3 bits. The block min-entropy is about 234.5 bits, so the most likely block has probability about 2⁻²³⁴·⁵. The average number of guesses requires the probabilities of all blocks and their guess order.
- **Debiasing a dependent source.** For a stationary binary source, the two unequal adjacent pairs have equal marginal probabilities. A particular finite sample can still be unbalanced and successive retained bits can remain dependent. A constant source emits no retained bits.
- **Measuring your own input and calling it a bound.** An empirical bias or an in-sample predictor score is a diagnostic, not a min-entropy guarantee for the input distribution. The extraction budget must come from a validated model or assessment — here, the exact most-likely-path bound of the configured model.
- **Extracting more than you have.** Exceeding the entropy budget rapidly weakens the Leftover Hash Lemma guarantee: under this lab's convention, ε = ½·√(2^(m−k)) is 0.5 at m = k, about 0.7071 at m = k + 1, and 1 at m = k + 2. The upper bound becomes mathematically vacuous at m ≥ k + 2; a bound below 1 can still miss a cryptographic target by an enormous margin. The lab's accept/warn thresholds are teaching policy, not the vacuity boundary. The theorem requires a uniform seed independent of the source; no output-facing test establishes those assumptions.
- **Claiming more entropy than the device has.** Health-test cutoffs derive from the claim; claim H = 1 for a 53/47 device and the APT false-alarms ~1,000× its nominal 2⁻²⁰ rate. Commissioning ties the claim to the model bound, and degradation below the claim is flagged instead of silently reinterpreted.
- **Confusing health tests with entropy estimation.** RCT/APT detect death and gross degradation. A manufacturer-keyed PRNG can pass both while remaining predictable to its manufacturer.

## Real-World Usage

The discipline shown here — characterize a physical source's min-entropy, run continuous health tests, condition the raw output, then seed a deterministic generator — is the shape mandated by NIST SP 800-90B/90C for validated entropy sources, and variants of it appear across real systems: commercial QRNG products publish min-entropy claims and run continuous tests; Toeplitz hashing is a standard conditioning step in quantum-key-distribution post-processing; OS randomness pools and hardware sources (e.g. `/dev/random`'s input pool, RDSEED's conditioning stage) apply the same estimate → test → condition pattern in their own architectures. The architectures, parameters, and assurance claims differ per system — this lab teaches the shared accounting, not any one product's design.

## How to Run Locally

```bash
npm ci
npm run dev        # Vite dev server
npm test           # Vitest unit tests, formula/procedure KATs and exhaustive oracles
npm run build      # typecheck + production build
npm run test:a11y  # axe WCAG 2.1 A/AA gate (dark theme) + health-gate + responsive checks, port 4337
```

## Build & Verify

- **Unit tests** (Vitest, colocated `src/**/*.test.ts`); the current CI run records the test count and outcome.
- **8 formula/procedure known-answer tests:** Shannon/min-entropy at p = 0.53 (0.9974 / 0.9159), p = 0.5 and p = 0.75; von Neumann's 1951 pairing procedure; a hand-computed 4×4 Toeplitz GF(2) vector; SP 800-90B RCT cutoffs (the publication's worked example H = 2 → C = 11, and H = 1 → C = 21); the binary APT cutoff (W = 1024, α = 2⁻²⁰ → C = 589).
- **Oracle and invariant tests:** the block min-entropy dynamic program proven equal to exhaustive enumeration over all sequences for n ≤ 10 across a bias/persistence grid, with its i.i.d. (n·H∞) and stuck (k = 0) reductions; RCT/APT monitors alarm at identical lifetime positions under every tested chunk split, including a cross-boundary run that per-chunk batch evaluation provably misses; alarms latch against healthy data; the LHL output-length solve honors its target ε and fails it at m+1; GF(2) linearity; exhaustive 2-universality at m = n = 3; exact debiasing; ~p(1−p) throughput; the debiaser-passes-bias-while-predictable failure; and fail-closed domain validation on the mathematical API.
- **Browser gate:** `npm run build && npm run test:a11y` — zero axe-core WCAG 2.1 A/AA violations in the dark theme, the only theme, against the production build with every panel driven into its post-interaction states (including latched-alarm states); a semantic check that the latched health alarm disables extraction until repair + recommission; and no horizontal overflow at desktop width and at 380 px in those states (also at 320 px for the KDF calculator and the Challenge, and at 390 px for the health-test workshop). Enforced in CI before deploy.

The Challenge adds:

- 11 unit tests: scenarios worked out by hand and run with the lab's own code, the win and lose check, fresh scenarios, and every refused answer.
- 16 tests of the Python kit, which run with `npm test` and need only Python 3.10 or newer.
- 13 browser tests that run real Python in the page, with an axe check of the finished panel at three widths.
- `npm run test:challenge-mutations`, which makes 5 deliberate mistakes in the rules, one at a time, and requires a named test to fail for each. The record is `mutation-evidence-challenge.json`.

## Performance

Everything runs in-browser on 4,096-bit streams. One game of the Challenge generates about 12 million samples, which takes up to a second. The heaviest operation is a 256-row GF(2) Toeplitz matrix–vector multiply (~65k bit operations) plus a 511-bit seed draw — small enough that no workers or backend are involved.

## System construction bridge

The live demo now links the [SP 800-90C final](https://csrc.nist.gov/pubs/sp/800/90/c/final) construction classes to source health, conditioning and fresh-input dependencies. DRBG Arena’s class chooser is a source-request model, not a validated RBG or a replacement for the existing compromise experiments.

## Health-test workshop and attribution

The “source has failed” workshop compares bias, repeat dependence, a stuck detector, and predictable alternation. Adjust the APT window and alarm count or the RCT run cutoff; compare early false alarms, eligible detections, missed failures, and detection delays over 64 reproducible public-seed trials. The separate commissioned monitor and extractor gate keep their existing settings. Small simulations cannot establish rare-event rates: the panel separately calculates the binary IID APT probability, including its random reference and initial count. Exhaustive short-sequence enumeration checks that calculation.

**Credit:** Joshua E. Hill, *[The SP 800-90B Approved Health Tests and Their Cutoffs](https://www.untruth.org/~josh/sp80090b/N23A%20HillJ%20The%20SP800-90B%20Approved%20Health%20Tests%20and%20Their%20Cutoffs.pdf)*, ICMC, version 20240919, especially slides 2–8 and 13–17, informs the lesson on failure-specific power, threshold selection, and window/delay tradeoffs. Crypto Lab wrote the experiment, models, probability calculations, and tests; no slide graphics, code, or numerical tables were copied. Hill has not reviewed or endorsed this lab. Normative test definitions remain [NIST SP 800-90B §4.4](https://csrc.nist.gov/pubs/sp/800/90/b/final); alternate settings in the workshop are educational, not validated configurations.

## Restricted KDF bounds calculator

[Open the calculator](https://systemslibrarian.github.io/crypto-lab-quantum-entropy/#kdf-calculator). Compare the 128-bit and 138-bit source examples from Dodis, Pietrzak and Wichs, [Key Derivation Without Entropy Waste](https://eprint.iacr.org/2013/708) (6 February 2014), Corollaries 4.3 and 4.5. For integer baseline exponents b = 6…256, the lesson exposes source length, assumed min-entropy, output length, application game, public seed and hash-family requirements. Unsupported inputs clear the result and explain the limitation.

These are conditional sufficient application-failure bounds for an illustrative model, not entropy estimates, HKDF guarantees, generated keys, or device security certificates. The direct forward argument does not require a converse. The separate unrestricted deterministic converse in Lemma 3.6 is false as written: an exact counterexample exposes a whole-outcome acceptance-budget issue. The [resolution and proofs](https://github.com/systemslibrarian/crypto-lab/blob/main/docs/kdf-converse-resolution-2026-11-04.md) give the corrected floor-adjusted statement, recover the original ratio for integer-aligned budgets, and distinguish the stronger randomized-test premise. The calculator explains this beside the result; its supported formulas are unchanged.

Unit tests independently check the underlying tail inequalities with exact integer arithmetic at every supported exponent; browser tests exercise both examples, refusal states, the corrected-converse explanation, direct links and accessibility in the supported dark theme. The proof correction is a project derivation, not an author-issued erratum or a certification of every result in the paper.

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **QRNG construction reference.** Zhu Cao, Hongyi Zhou, Xiao Yuan, Xiongfeng Ma. Source-Independent Quantum Random Number Generation. Physical Review X, 2016, article 011020. [doi:10.1103/PhysRevX.6.011020](https://doi.org/10.1103/PhysRevX.6.011020). The published quantum-randomness paper already referenced by the lab.
- **Bias found in commercial quantum generators.** Darren Hurley-Smith, Julio Hernandez-Castro. Quantum Leap and Crash: Searching and Finding Bias in Quantum Random Number Generators. ACM Transactions on Privacy and Security 23(3), pp. 1–25, 2020. [doi:10.1145/3398726](https://doi.org/10.1145/3398726). Tests commercial quantum random number generators and two online quantum services with five statistical batteries, finds issues in their output with the newer tests, questions certification that relies largely on the SP 800-22 and Diehard suites, and calls for mandatory post-processing: the real-device side of the biased source that the source, entropy and debiasing exhibits model.
- **Entropy-source guidance.** Meltem Sönmez Turan, Elaine Barker, John Kelsey, Kerry McKay, Mary Baish, Michael Boyle. Recommendation for the Entropy Sources Used for Random Bit Generation. NIST SP 800-90B, NIST, 2018. [doi:10.6028/NIST.SP.800-90B](https://doi.org/10.6028/NIST.SP.800-90B). The NIST entropy-source specification used by the implementation discussion.
- **Random-bit generator constructions.** Elaine Barker, John Kelsey, Kerry McKay, Allen Roginsky, Meltem Sönmez Turan. Recommendation for Random Bit Generator (RBG) Constructions. NIST SP 800-90C, NIST, 2025. [doi:10.6028/NIST.SP.800-90C](https://doi.org/10.6028/NIST.SP.800-90C). The NIST construction reference for combining entropy sources with random-bit generation.
- **Universal-hashing foundation.** J.Lawrence Carter, Mark N. Wegman. Universal classes of hash functions. Journal of Computer and System Sciences 18(2), pp. 143–154, 1979. [doi:10.1016/0022-0000(79)90044-8](https://doi.org/10.1016/0022-0000(79)90044-8). The foundational universal-hash-family paper supplies background for the 2-universal hashing abstraction used by the Toeplitz extractor. It is not the source of the lab’s full leftover-hash-lemma bound or a certification of its modeled photon source.
- **Leftover hashing against quantum side information.** Marco Tomamichel, Christian Schaffner, Adam Smith, Renato Renner. Leftover Hashing Against Quantum Side Information. IEEE Transactions on Information Theory 57(8), pp. 5524–5535, 2011. [doi:10.1109/TIT.2011.2158473](https://doi.org/10.1109/TIT.2011.2158473). States the Leftover Hash Lemma behind the Toeplitz exhibit’s output budget and proves a version that still holds, for almost two-universal hash families, when the adversary’s side information is the state of a quantum system rather than classical data.
- **Physical attack hidden by Toeplitz extraction.** Yi-Fan Chen, Dong Wang, Yi-Bo Zhao, Liang Cheng, Yi Zhang, Yang Zhang. Statistical Invisibility of a Physical Attack on QRNGs After Randomness Extraction. arXiv:2508.21498, 2025 (preprint). [doi:10.48550/arxiv.2508.21498](https://doi.org/10.48550/arxiv.2508.21498). Compromises a quantum generator with a power-supply ripple attack whose raw output fails the NIST tests, then shows that a standard Toeplitz extraction turns it into output that passes them: a published case of the rule this lab follows, which charges extraction to the model’s min-entropy bound and never to tests run on the output.
- **Key derivation without entropy waste.** Yevgeniy Dodis, Krzysztof Pietrzak, Daniel Wichs. Key Derivation without Entropy Waste. Advances in Cryptology — EUROCRYPT 2014, pp. 93–110, 2014. [doi:10.1007/978-3-642-55220-5_6](https://doi.org/10.1007/978-3-642-55220-5_6). Starts from the roughly 2·log(1/δ) bits of min-entropy beyond the key length that a seeded extractor needs to serve every application, a loss known to be tight in general, and studies when restricting the source or the application wastes less; the restricted KDF bounds calculator works through two of its examples.

<!-- END GENERATED FURTHER READING -->

The page and this list share `src/reading.json`. Run `npm run reading:write` in the application directory after editing it; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [DRBG Arena](https://systemslibrarian.github.io/crypto-lab-drbg-arena/)
- [Entropy Collapse](https://systemslibrarian.github.io/crypto-lab-entropy-collapse/)
- [Corrupted Oracle](https://systemslibrarian.github.io/crypto-lab-corrupted-oracle/)
- [BB84](https://systemslibrarian.github.io/crypto-lab-bb84/)
- [E91](https://systemslibrarian.github.io/crypto-lab-e91/)

<!-- END GENERATED RELATED DEMOS -->

---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*
