import { fractionOnes } from '../entropy/measures.ts'
import { $, bitsToText, html, pct } from './dom.ts'
import { regenerate, setConfig, state, subscribe, STREAM_LEN } from './state.ts'

export function initSourcePanel(root: HTMLElement): void {
  html(
    root,
    `
    <p class="kicker">1 · The source</p>
    <h2 id="source-h">A beam-splitter QRNG — unpredictable by physics, imperfect by engineering</h2>
    <p class="lede">
      Each photon meets a half-silvered mirror and lands on detector A (bit 0) or detector B
      (bit 1). In the ideal physics, that outcome is undetermined before detection — no
      measurement of the device beforehand predicts it. A real device is another matter: you are
      trusting the manufacturer’s characterization of its imperfections, and those imperfections
      are exactly what this lab is about. If detector B is slightly more efficient, the stream is
      biased; if a click tends to repeat into the next time slot, it is correlated. Set the
      imperfections, then emit photons.
    </p>
    <div class="chart-wrap" style="max-width: 30rem">
      <svg viewBox="0 0 420 175" role="img" id="src-diagram"
        aria-label="Beam-splitter diagram: a photon source fires at a half-silvered mirror; transmitted photons reach detector A and record a 0, reflected photons reach detector B and record a 1. The percentage of clicks at each detector is shown next to it and updates with the stream.">
        <!-- fill="none", so the stroke IS the box. --border is a SURFACE divider
             and measured 1.34:1 dark / 1.41:1 light against the panel behind
             this figure, while the two detector boxes beside it (--ok-ink,
             --warn-ink) were at 6.0:1 to 9.9:1 — the same shape, one hue left
             out. --chart-grid is the diagram-geometry token. -->
        <rect x="8" y="78" width="78" height="30" rx="6" fill="none" stroke="var(--chart-grid)"/>
        <text x="47" y="97" text-anchor="middle" style="fill: var(--text)">photon</text>
        <line x1="86" y1="93" x2="196" y2="93" stroke="var(--accent-ink)" stroke-dasharray="5 4" stroke-width="2"/>
        <line x1="188" y1="110" x2="222" y2="76" stroke="var(--text-dim)" stroke-width="3"/>
        <text x="205" y="132" text-anchor="middle">half-silvered</text>
        <text x="205" y="146" text-anchor="middle">mirror</text>
        <line x1="212" y1="93" x2="322" y2="93" stroke="var(--accent-ink)" stroke-width="2"/>
        <polygon points="322,88 332,93 322,98" fill="var(--accent-ink)"/>
        <line x1="205" y1="86" x2="205" y2="40" stroke="var(--accent-ink)" stroke-width="2"/>
        <polygon points="200,40 205,30 210,40" fill="var(--accent-ink)"/>
        <rect x="334" y="76" width="78" height="34" rx="6" fill="none" stroke="var(--ok-ink)" stroke-width="1.5"/>
        <text x="373" y="90" text-anchor="middle" style="fill: var(--text); font-weight: 700">A → 0</text>
        <text x="373" y="104" text-anchor="middle" id="src-diag-a">—</text>
        <rect x="166" y="4" width="78" height="24" rx="6" fill="none" stroke="var(--warn-ink)" stroke-width="1.5"/>
        <text x="205" y="20" text-anchor="middle" style="fill: var(--text); font-weight: 700">B → 1</text>
        <text x="255" y="20" id="src-diag-b" text-anchor="start">—</text>
      </svg>
      <p class="note" style="margin: 0.3rem 0 0">
        In theory each photon takes either path with probability ½ — genuinely undecided until
        detection. The percentages show where this device's clicks actually landed.
      </p>
    </div>
    <div class="controls">
      <div class="field">
        <label for="src-bias">Detector mismatch — P(detector B) = <output id="src-bias-out">53%</output></label>
        <input type="range" id="src-bias" min="50" max="70" step="1" value="53" />
      </div>
      <div class="field">
        <label for="src-corr">Persistence — chance to copy the previous bit = <output id="src-corr-out">0%</output></label>
        <input type="range" id="src-corr" min="0" max="90" step="5" value="0" />
      </div>
      <button id="src-generate">Emit ${STREAM_LEN.toLocaleString('en-US')} photons</button>
      <button id="src-stick" class="secondary" aria-pressed="false">Stick detector B (failure)</button>
    </div>
    <div class="stat-grid" id="src-stats"></div>
    <h3 id="src-stream-h">Raw bit stream</h3>
    <div class="bitscroll" tabindex="0" role="region" aria-labelledby="src-stream-h" id="src-stream"></div>
    <p class="model-note">
      <strong>This source is a model</strong> — those words exactly: the photons are simulated from
      the browser CSPRNG so the imperfections are controllable. The correlation control implements
      a repeat-or-fresh Markov model. With probability q, copy the previous bit; otherwise,
      draw a fresh bit with the same configured bias. A fresh draw can also equal the previous
      bit. Real afterpulsing and dead-time physics
      behave differently. Everything downstream of the raw stream — the entropy measurements, the
      debiaser, the extractor, the health tests — is real math running on these actual bits.
    </p>
  `,
  )

  const bias = $('#src-bias', root) as HTMLInputElement
  const corr = $('#src-corr', root) as HTMLInputElement

  // Label tracks the thumb live; the model commits (and the stream regenerates,
  // with its assistive-technology announcements) once, on release.
  bias.addEventListener('input', () => {
    $('#src-bias-out', root).textContent = `${bias.value}%`
  })
  bias.addEventListener('change', () => setConfig({ pOne: Number(bias.value) / 100 }))
  corr.addEventListener('input', () => {
    $('#src-corr-out', root).textContent = `${corr.value}%`
  })
  corr.addEventListener('change', () => setConfig({ persistence: Number(corr.value) / 100 }))
  $('#src-generate', root).addEventListener('click', () => regenerate())
  // The toggle is rendered FROM state, never from a local copy of it: panel 5's
  // "Break it: stick detector B" / "Repair the source" buttons drive the same
  // cfg.stuck. Tracking it here instead left this button labelled "Stick
  // detector B (failure)" with aria-pressed="false" over an already-stuck
  // source — and its next click un-stuck the detector it offered to stick.
  const stickBtn = $('#src-stick', root)
  stickBtn.addEventListener('click', () => setConfig({ stuck: state.cfg.stuck === null ? 1 : null }))

  subscribe(({ cfg, raw }) => {
    stickBtn.setAttribute('aria-pressed', String(cfg.stuck !== null))
    stickBtn.textContent =
      cfg.stuck !== null ? 'Un-stick detector B' : 'Stick detector B (failure)'

    // Panel 3's "Break it: make the source streaky" / "Restore independent
    // source" buttons set cfg.persistence, so these controls have to be
    // rendered from the config too. Left tracking only their own events, the
    // persistence slider read 0% while the source ran
    // at 80% and every other panel reported the dependence.
    const biasPct = Math.round(cfg.pOne * 100)
    const corrPct = Math.round(cfg.persistence * 100)
    bias.value = String(biasPct)
    $('#src-bias-out', root).textContent = `${biasPct}%`
    corr.value = String(corrPct)
    $('#src-corr-out', root).textContent = `${corrPct}%`

    const ones = fractionOnes(raw)
    $('#src-stats', root).innerHTML = `
      <div class="stat"><span class="label">Photons emitted</span>
        <span class="value">${raw.length.toLocaleString('en-US')}</span></div>
      <div class="stat"><span class="label">Detector A clicks (0)</span>
        <span class="value">${(raw.length - Math.round(ones * raw.length)).toLocaleString('en-US')}</span></div>
      <div class="stat"><span class="label">Detector B clicks (1)</span>
        <span class="value">${Math.round(ones * raw.length).toLocaleString('en-US')}</span></div>
      <div class="stat"><span class="label">Measured bias P(1)</span>
        <span class="value">${pct(ones)}</span>
        <span class="note">${cfg.stuck !== null ? 'detector stuck — constant output' : `set point ${pct(cfg.pOne, 0)}`}</span></div>
    `
    $('#src-stream', root).textContent = bitsToText(raw)
    $('#src-diag-a', root).textContent = cfg.stuck === 1 ? '0% — silent' : pct(1 - ones)
    $('#src-diag-b', root).textContent =
      cfg.stuck === 1 ? '100% — stuck!' : cfg.stuck === 0 ? '0% — silent' : pct(ones)
  })
}
