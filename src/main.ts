import './style.css'
import { $ } from './ui/dom.ts'
import { initEntropyPanel } from './ui/entropyPanel.ts'
import { initHealthPanel } from './ui/healthPanel.ts'
import { initHealthWorkshop } from './ui/healthWorkshop.ts'
import { initSourcePanel } from './ui/sourcePanel.ts'
import { regenerate } from './ui/state.ts'
import { initToeplitzPanel } from './ui/toeplitzPanel.ts'
import { initVNPanel } from './ui/vnPanel.ts'
import { initKdfPanel } from './ui/kdfPanel.ts'
import { mountExhibitStrip } from './ui/exhibitStrip.ts'
import { mountQuantumEntropyChallenge } from './student-challenge.ts'

initSourcePanel($('#panel-source'))
initEntropyPanel($('#panel-entropy'))
initVNPanel($('#panel-vn'))
initToeplitzPanel($('#panel-toeplitz'))
initHealthPanel($('#panel-health'))
initHealthWorkshop($('#panel-health-workshop'))
initKdfPanel($('#kdf-calculator'))
mountQuantumEntropyChallenge($('#challenge'))

// Initial stream so every panel shows the default 53/47 device on load.
regenerate()

// Mark the strip link of the exhibit being read, once the panels have content.
mountExhibitStrip()
