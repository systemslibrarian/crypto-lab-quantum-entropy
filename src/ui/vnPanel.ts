import { fractionOnes, markovPredictorAccuracy } from '../entropy/measures.ts'
import type { VNResult } from '../entropy/types.ts'
import { vonNeumann } from '../entropy/vonneumann.ts'
import { $, html, pct } from './dom.ts'
import { setConfig, state, subscribe } from './state.ts'

const SHOWN_PAIRS = 24

export function initVNPanel(root: HTMLElement): void {
  html(
    root,
    `
    <p class="kicker">3 · Headline — the classic fix, and its honest limit</p>
    <h2 id="vn-h">Von Neumann debiasing: fair output under a fixed independent bias</h2>
    <p class="lede">
      Von Neumann’s 1951 trick reads bit <em>pairs</em>: opposite pairs are kept (their order is
      the coin flip), equal pairs are thrown away. With independent draws at a fixed nonconstant
      bias p, the two kept pairs have equal probability and the output bits are independent and fair.
      This independent model keeps 2p(1−p) of pairs on average. Step through pairs from the stream
      above, then make the source streaky to see what a frequency check can miss.
    </p>
    <!-- role="list" is not decoration. An aria-label on a role-less <div> is
         PROHIBITED by ARIA and silently discarded, so the name "Von Neumann
         rule" reached no assistive technology at all — and axe files that under
         "incomplete", never "violations", which is why a violations-only gate
         never saw it. These four spans are a list of the four pair rules, the
         same shape .vn-strip below already uses. -->
    <div class="vn-rule" role="list" aria-label="Von Neumann pair rules">
      <span role="listitem">01 → <strong>0</strong></span><span role="listitem">10 → <strong>1</strong></span>
      <span role="listitem">00 → ✕ discard</span><span role="listitem">11 → ✕ discard</span>
    </div>
    <div class="controls">
      <button id="vn-step">Step one pair</button>
      <button id="vn-run" class="secondary">Run remaining pairs</button>
      <button id="vn-reset" class="secondary">Reset animation</button>
    </div>
    <div class="vn-strip" id="vn-strip" role="list" aria-label="First ${SHOWN_PAIRS} bit pairs and what the debiaser does with each"></div>
    <p class="note" id="vn-anim-note"></p>
    <h3 id="vn-out-h">Debiased output (full stream)</h3>
    <div class="bitscroll" tabindex="0" role="region" aria-labelledby="vn-out-h" id="vn-out"></div>
    <div class="stat-grid" id="vn-stats"></div>
    <div class="verdict-pair" role="status" aria-live="polite" id="vn-verdicts"></div>
    <div class="controls">
      <button id="vn-break">Break it: make the source streaky (80% copy probability)</button>
      <button id="vn-fix" class="secondary">Restore independent source</button>
    </div>
    <details>
      <summary>Why a frequency check can miss dependence</summary>
      <div>
        <p class="note">
          In a stationary binary source, 01 and 10 have equal probabilities in an adjacent pair.
          A finite frequency check can still fail or have too little output to score, and successive
          retained bits can be dependent. This lab’s first-order diagnostic fits a predictor to
          the output sample. A quiet diagnostic alone cannot establish independence or security.
        </p>
      </div>
    </details>
  `,
  )

  let vn: VNResult = { output: new Uint8Array(0), steps: [], pairsRead: 0, discarded: 0 }
  let cursor = 0
  let timer: number | undefined

  const strip = $('#vn-strip', root)

  function renderStrip(): void {
    strip.innerHTML = ''
    const shown = vn.steps.slice(0, SHOWN_PAIRS)
    shown.forEach((s, i) => {
      const span = document.createElement('span')
      span.setAttribute('role', 'listitem')
      let cls = 'vn-pair'
      let result = ''
      if (i < cursor) {
        if (s.action === 'discard') {
          cls += ' dropped'
          result = ` <span class="arrow">→</span> <span class="res-drop">✕</span>`
        } else {
          cls += ' emitted'
          result = ` <span class="arrow">→</span> <span class="res-emit">${s.action === 'emit0' ? 0 : 1}</span>`
        }
      } else {
        cls += i === cursor ? ' current' : ' pending'
      }
      span.className = cls
      span.innerHTML = `${s.b1}${s.b2}${result}`
      strip.appendChild(span)
    })
    const emitted = vn.steps
      .slice(0, cursor)
      .filter((s) => s.action !== 'discard')
      .map((s) => (s.action === 'emit0' ? '0' : '1'))
      .join('')
    const dropped = vn.steps.slice(0, cursor).filter((s) => s.action === 'discard').length
    $('#vn-anim-note', root).textContent =
      `Animation shows the first ${SHOWN_PAIRS} pairs (stepped: ${Math.min(cursor, SHOWN_PAIRS)} → kept “${emitted.slice(0, 24)}”, discarded ${dropped}). All statistics below run over the full ${state.raw.length.toLocaleString('en-US')}-bit stream.`
  }

  function step(): void {
    if (cursor < Math.min(SHOWN_PAIRS, vn.steps.length)) {
      cursor++
      renderStrip()
    }
  }

  $('#vn-step', root).addEventListener('click', () => step())
  $('#vn-run', root).addEventListener('click', () => {
    window.clearInterval(timer)
    const end = Math.min(SHOWN_PAIRS, vn.steps.length)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cursor = end
      renderStrip()
      return
    }
    timer = window.setInterval(() => {
      step()
      if (cursor >= end) window.clearInterval(timer)
    }, 140)
  })
  $('#vn-reset', root).addEventListener('click', () => {
    window.clearInterval(timer)
    cursor = 0
    renderStrip()
  })
  $('#vn-break', root).addEventListener('click', () => setConfig({ persistence: 0.8 }))
  $('#vn-fix', root).addEventListener('click', () => setConfig({ persistence: 0 }))

  subscribe(({ raw, cfg }) => {
    window.clearInterval(timer)
    vn = vonNeumann(raw)
    cursor = 0
    renderStrip()

    const outBias = fractionOnes(vn.output)
    const rate = raw.length > 0 ? vn.output.length / raw.length : 0
    const p = fractionOnes(raw)
    const acc = markovPredictorAccuracy(vn.output)
    const stuck = cfg.stuck !== null
    const enoughOutput = vn.output.length > 100
    const expectedRate = stuck ? 0 : (1 - cfg.persistence) * cfg.pOne * (1 - cfg.pOne)

    $('#vn-out', root).textContent =
      vn.output.length > 0 ? bitsPreview(vn.output) : '(no pairs survived)'
    $('#vn-stats', root).innerHTML = `
      <div class="stat"><span class="label">Input bias P(1)</span><span class="value">${pct(p)}</span></div>
      <div class="stat"><span class="label">Output bias P(1)</span><span class="value">${vn.output.length ? pct(outBias) : '—'}</span></div>
      <div class="stat"><span class="label">Throughput</span><span class="value">${pct(rate)}</span>
        <span class="note">${stuck ? 'model expected = 0.0% (stuck)' : `model expected (1−q)p(1−p) = ${pct(expectedRate)}`}</span></div>
      <div class="stat"><span class="label">Bits kept / discarded pairs</span>
        <span class="value">${vn.output.length.toLocaleString('en-US')} / ${vn.discarded.toLocaleString('en-US')}</span></div>
    `

    const biasOK = enoughOutput && Math.abs(outBias - 0.5) < 0.03
    const predictable = enoughOutput && acc > 0.55
    $('#vn-verdicts', root).innerHTML = `
      <div class="verdict-box ${stuck ? 'alarm' : biasOK ? 'ok' : 'warn'}">
        <p class="vb-title">Sample frequency check</p>
        <p class="vb-main">${
          stuck
            ? '✕ no output — equal pairs only'
            : !enoughOutput
              ? '— not enough retained bits to score'
              : biasOK
                ? `✓ PASS — ${pct(outBias)} ones`
                : `⚠ ${pct(outBias)} ones — outside this lab’s tolerance`
        }</p>
        <p class="vb-note">Frequency of ones in the debiased output.</p>
      </div>
      <div class="verdict-box ${stuck || predictable ? 'alarm' : enoughOutput ? 'ok' : 'neutral'}">
        <p class="vb-title">First-order diagnostic — dependence</p>
        <p class="vb-main">${
          stuck
            ? '✕ REJECT — source is dead'
            : !enoughOutput
              ? '— not enough retained bits to score'
              : predictable
                ? `✕ dependence detected — predictor guesses ${pct(acc)} of output bits`
                : `✓ no first-order dependence detected in this sample (predictor at ${pct(acc)})`
        }</p>
        <p class="vb-note">${
          predictable
            ? 'An approximately balanced sample can still be predictable. Pair filtering alone does not guarantee independent output.'
            : 'A first-order predictor is only one diagnostic. Panel 4 uses the configured model to bound the extractor input.'
        }</p>
      </div>
    `
  })
}

function bitsPreview(bits: Uint8Array): string {
  let out = ''
  const max = Math.min(bits.length, 512)
  for (let i = 0; i < max; i++) {
    if (i > 0 && i % 8 === 0) out += ' '
    out += bits[i]
  }
  if (bits.length > max) out += ` … (+${bits.length - max} more)`
  return out
}
