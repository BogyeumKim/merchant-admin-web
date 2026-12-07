import { describe, expect, it } from 'vitest'

import { daysBetween, upcomingVatFilings } from './vat-schedule'

describe('daysBetween: b - a 날 수', () => {
  it('같은 날·앞뒤', () => {
    expect(daysBetween('2026-12-07', '2026-12-07')).toBe(0)
    expect(daysBetween('2026-12-07', '2026-12-08')).toBe(1)
    expect(daysBetween('2026-12-08', '2026-12-07')).toBe(-1)
  })

  it('월말·연말', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1)
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
  })

  it('윤년', () => {
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2)
    expect(daysBetween('2027-02-28', '2027-03-01')).toBe(1)
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365)
    expect(daysBetween('2028-01-01', '2029-01-01')).toBe(366)
  })

  it('기기 시간대의 서머타임 전환을 지나도 정수 날 수', () => {
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2)
    expect(daysBetween('2026-10-31', '2026-11-02')).toBe(2)
  })
})

describe('upcomingVatFilings: 다가오는 신고(마감 순, 오늘 마감 포함)', () => {
  it('새해 첫날: 지난해 2기 확정부터', () => {
    expect(upcomingVatFilings('2026-01-01')).toEqual([
      { kind: 'final2', taxYear: 2025, start: '2026-01-01', end: '2026-01-25' },
      { kind: 'prelim1', taxYear: 2026, start: '2026-04-01', end: '2026-04-25' },
      { kind: 'final1', taxYear: 2026, start: '2026-07-01', end: '2026-07-25' },
      { kind: 'prelim2', taxYear: 2026, start: '2026-10-01', end: '2026-10-25' },
    ])
  })

  it('마감일 당일은 아직 다가오는 신고다', () => {
    expect(upcomingVatFilings('2026-01-25')[0]).toEqual({
      kind: 'final2',
      taxYear: 2025,
      start: '2026-01-01',
      end: '2026-01-25',
    })
    expect(upcomingVatFilings('2026-01-26')[0]).toEqual({
      kind: 'prelim1',
      taxYear: 2026,
      start: '2026-04-01',
      end: '2026-04-25',
    })
  })

  it('반기 경계: 1기 확정 마감 다음 날은 2기 예정', () => {
    expect(upcomingVatFilings('2026-07-25')[0]?.kind).toBe('final1')
    expect(upcomingVatFilings('2026-07-26')[0]?.kind).toBe('prelim2')
  })

  it('연말: 올해 2기 확정(다음 해 1월)부터 다음 해 치', () => {
    expect(upcomingVatFilings('2026-12-07')).toEqual([
      { kind: 'final2', taxYear: 2026, start: '2027-01-01', end: '2027-01-25' },
      { kind: 'prelim1', taxYear: 2027, start: '2027-04-01', end: '2027-04-25' },
      { kind: 'final1', taxYear: 2027, start: '2027-07-01', end: '2027-07-25' },
      { kind: 'prelim2', taxYear: 2027, start: '2027-10-01', end: '2027-10-25' },
    ])
  })
})
