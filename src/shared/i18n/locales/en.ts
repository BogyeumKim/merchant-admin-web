/** 번역 기준 파일. 키를 추가하면 `ko.ts`도 함께 고친다(빠지면 컴파일 에러). */
export const en = {
  'common.back': 'Back',
  'common.close': 'Close',
  'common.retry': 'Try again',
  'common.unavailable': 'Not in use',
  'common.preparing': 'This screen is coming soon.',
  'common.loading': 'Loading',

  'amount.unit': 'KRW',
  'amount.hidden': '••••••',
  'amount.hiddenLabel': 'Amount hidden',
  'amount.canceled': 'Canceled',

  'date.today': 'Today',
  'date.yesterday': 'Yesterday',

  'tab.transactions': 'Transactions',
  'tab.settlement': 'Settlement',
  'tab.menu': 'Menu',

  'section.sms': 'Text message',
  'section.kakao': 'KakaoTalk',
  'section.cashReceipt': 'Cash receipts',
  'section.support': 'Support',
  'section.account': 'Account',

  'menu.transactionHistory': 'Transaction history',
  'menu.failedTransactions': 'Failed transactions',
  'menu.cancelRequests': 'Cancellation requests',
  'menu.smsRequest': 'Request payment by text',
  'menu.smsHistory': 'Text request history',
  'menu.kakaoRequest': 'Request payment by KakaoTalk',
  'menu.kakaoHistory': 'KakaoTalk request history',
  'menu.cashReceiptHistory': 'Cash receipt history',
  'menu.settlementHistory': 'Settlement history',
  'menu.prepayments': 'Prepayment history',
  'menu.depositReport': 'Deposit report',
  'menu.vatReport': 'VAT filing data',
  'menu.notices': 'Notices',
  'menu.faq': 'FAQ',
  'menu.terms': 'Terms and policies',
  'menu.settings': 'Settings',
  'menu.signOut': 'Sign out',

  'unavailable.notSubscribed.title': 'You haven’t signed up for this service',
  'unavailable.notSubscribed.body': 'To use it, contact your sales representative.',
  'unavailable.suspended.title': 'This service is suspended',
  'unavailable.suspended.body': 'To use it again, contact your sales representative.',

  'error.title': 'Couldn’t load this information',
  'error.FORBIDDEN': 'You don’t have permission to view this.',
  'error.NETWORK_ERROR': 'Check your internet connection and try again.',
  'error.TIMEOUT': 'The server is taking too long. Try again in a moment.',
  'error.SESSION_STORE_UNAVAILABLE': 'Try again in a moment.',
  'error.UNKNOWN': 'Something went wrong. Try again in a moment.',
  'error.notFound': 'This screen doesn’t exist.',

  'openInApp.title': 'Open this in the app',
  'openInApp.body': 'This screen works only inside the merchant admin app.',
} as const

export type MessageKey = keyof typeof en
export type Messages = Record<MessageKey, string>
