/** 이어진 개월은 묶는다: [2, 3, 4, 6, 10, 11, 12] → "2~4, 6, 10~12" */
export function monthRanges(months: readonly number[]): string {
  const ranges: { from: number; to: number }[] = []
  for (const month of months.toSorted((a, b) => a - b)) {
    const last = ranges.at(-1)
    if (last && month <= last.to + 1) last.to = month
    else ranges.push({ from: month, to: month })
  }
  return ranges.map(({ from, to }) => (from === to ? String(from) : `${from}~${to}`)).join(', ')
}
