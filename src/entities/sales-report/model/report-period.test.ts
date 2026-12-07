import { describe, expect, it } from 'vitest'

import { daysOf, mondayIndex, previousPeriod, reportPeriod } from './report-period'

describe('mondayIndex: 월요일 0 ~ 일요일 6', () => {
  it('요일 번호', () => {
    expect(mondayIndex('2026-12-07')).toBe(0)
    expect(mondayIndex('2026-12-13')).toBe(6)
    expect(mondayIndex('2028-02-29')).toBe(1)
    expect(mondayIndex('2027-01-01')).toBe(4)
  })
})

describe('reportPeriod: 주간(월~일)', () => {
  it('월요일·일요일이 같은 주', () => {
    expect(reportPeriod('week', 0, '2026-12-07')).toEqual({ unit: 'week', from: '2026-12-07', to: '2026-12-13' })
    expect(reportPeriod('week', 0, '2026-12-13')).toEqual({ unit: 'week', from: '2026-12-07', to: '2026-12-13' })
  })

  it('주가 달을 넘는다', () => {
    expect(reportPeriod('week', 0, '2026-12-02')).toEqual({ unit: 'week', from: '2026-11-30', to: '2026-12-06' })
  })

  it('주가 해를 넘는다', () => {
    expect(reportPeriod('week', 0, '2027-01-01')).toEqual({ unit: 'week', from: '2026-12-28', to: '2027-01-03' })
    expect(reportPeriod('week', -1, '2027-01-01')).toEqual({ unit: 'week', from: '2026-12-21', to: '2026-12-27' })
  })

  it('윤일이 든 주', () => {
    expect(reportPeriod('week', 0, '2028-03-01')).toEqual({ unit: 'week', from: '2028-02-28', to: '2028-03-05' })
  })

  it('12주 전', () => {
    expect(reportPeriod('week', -12, '2026-12-07')).toEqual({ unit: 'week', from: '2026-09-14', to: '2026-09-20' })
  })
})

describe('reportPeriod: 월간(1일~말일)', () => {
  it('윤년 2월', () => {
    expect(reportPeriod('month', 0, '2028-02-15')).toEqual({ unit: 'month', from: '2028-02-01', to: '2028-02-29' })
    expect(reportPeriod('month', 0, '2027-02-28')).toEqual({ unit: 'month', from: '2027-02-01', to: '2027-02-28' })
  })

  it('말일에서 거슬러도 달 단위로 간다', () => {
    expect(reportPeriod('month', -1, '2026-01-31')).toEqual({ unit: 'month', from: '2025-12-01', to: '2025-12-31' })
    expect(reportPeriod('month', -1, '2026-03-31')).toEqual({ unit: 'month', from: '2026-02-01', to: '2026-02-28' })
    expect(reportPeriod('month', -12, '2026-03-31')).toEqual({ unit: 'month', from: '2025-03-01', to: '2025-03-31' })
  })
})

describe('previousPeriod', () => {
  it('주간: 7일 앞, 해를 넘는다', () => {
    const period = reportPeriod('week', 0, '2027-01-01')
    expect(previousPeriod(period)).toEqual({ unit: 'week', from: '2026-12-21', to: '2026-12-27' })
  })

  it('월간: 앞 달 1일~말일', () => {
    expect(previousPeriod(reportPeriod('month', 0, '2026-03-15'))).toEqual({
      unit: 'month',
      from: '2026-02-01',
      to: '2026-02-28',
    })
    expect(previousPeriod(reportPeriod('month', 0, '2028-03-15'))).toEqual({
      unit: 'month',
      from: '2028-02-01',
      to: '2028-02-29',
    })
    expect(previousPeriod(reportPeriod('month', 0, '2027-01-10'))).toEqual({
      unit: 'month',
      from: '2026-12-01',
      to: '2026-12-31',
    })
  })
})

describe('daysOf: 양 끝 포함', () => {
  it('윤일을 지난다', () => {
    expect(daysOf('2028-02-27', '2028-03-01')).toEqual(['2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01'])
  })

  it('해를 넘는다', () => {
    expect(daysOf('2026-12-31', '2027-01-01')).toEqual(['2026-12-31', '2027-01-01'])
  })

  it('하루·빈 범위', () => {
    expect(daysOf('2026-12-07', '2026-12-07')).toEqual(['2026-12-07'])
    expect(daysOf('2026-12-08', '2026-12-07')).toEqual([])
  })

  it('한 주는 7일', () => {
    const { from, to } = reportPeriod('week', 0, '2026-12-07')
    expect(daysOf(from, to)).toHaveLength(7)
  })
})
