const entries = [
  ['positive', '.topo-face.positive', 'Positive face', '+'],
  ['negative', '.topo-face.negative', 'Negative face', '−'],
  ['lake', '.topo-face.zero', 'Lake', '0'],
  ['shore', '.topo-edge.is-shore', 'Shore edge', ''],
  ['edge', '.topo-edge:not(.is-river, .is-well, .is-shore)', 'Edge', ''],
  ['river', '.topo-edge.is-river', 'River', ''],
  ['well', '.topo-well-ring', 'Well', ''],
  ['mark', '.is-highlighted', 'Path or mark', ''],
  ['selected', '.is-selected', 'Selected', ''],
] as const

/** Paired diagrams and class lists share a key for the features in the group. */
export function renderFigureLegend(host: HTMLElement, diagrams: ParentNode, markLabel = 'Path or mark') {
  host.innerHTML = entries.filter(([,selector]) => diagrams.querySelector(selector))
    .map(([key,,label,symbol]) => `<span><i class="key-${key}" aria-hidden="true">${symbol}</i>${key === 'mark' ? markLabel : label}</span>`).join('')
}
