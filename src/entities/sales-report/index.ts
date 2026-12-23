/**
 * 거래 데이터 리포트(차트 메뉴) 도메인. 지금은 매출 리포트 하나이고, 새 리포트는 `api/<name>-report-api.ts` +
 * `<name>-report-dummy.ts` + `queries/`를 더해 여기서 내보낸다. 기간 규칙(`reportPeriod`)은 리포트끼리 같이 쓴다.
 */
export {
  fetchSalesReport,
  SALES_METHODS,
  type SalesMethod,
  type SalesReport,
  type SalesReportParams,
} from './api/sales-report-api'
export {
  daysOf,
  mondayIndex,
  previousPeriod,
  REPORT_MAX_BACK,
  REPORT_UNITS,
  reportPeriod,
  type ReportPeriod,
  type ReportUnit,
} from './model/report-period'
export { cumulative, peakIndex, salesChange, type SalesChange } from './model/sales-insights'
export { SALES_REPORT_QUERY_KEYS, useSalesReportData } from './queries/use-sales-report-data'
export { type SalesOverview } from './api/sales-overview-api'
export { useSalesOverviewData } from './queries/use-sales-overview-data'
