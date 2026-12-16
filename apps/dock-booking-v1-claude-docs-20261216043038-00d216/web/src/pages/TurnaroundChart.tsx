// The box plot is split into its own chunk: it brings the chart engine with it.
import '@c2n/components/chart/boxplot-chart'
import '@c2n/components/chart/chart-series'
import type { Group } from './Turnaround'
import { on } from '../lib/ui'

export default function TurnaroundChart({ groups, cap, locale, onSelect, phone }: { groups: Group[]; cap: number; locale: string; onSelect: (group: Group) => void; phone: boolean }) {
  const data = groups.map(g => ({ label: g.label, minutes: { min: g.min, q1: g.q1, median: g.median, q3: g.q3, max: g.max, count: g.count, outliers: g.outliers.filter(v => v <= cap) } }))
  return (
    <c2-boxplot-chart className="boxplot" style={{ ['--c2-chart--height' as string]: `${Math.max(260, groups.length * (phone ? 44 : 40) + 80)}px` }} orientation="horizontal" label-field="label" value-suffix=" min" precision={0} legend="none" locale={locale} data={data} aria-label="Spread of minutes on site per group"
      ref={on({ 'point-click': e => { const g = groups[e.detail.index]; if (g) onSelect(g) } })}>
      <c2-chart-series field="minutes" label="Minutes on site" />
    </c2-boxplot-chart>
  )
}
