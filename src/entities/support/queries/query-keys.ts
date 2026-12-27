export const SUPPORT_QUERY_KEYS = {
  all: ['support'] as const,
  noticeList: ['support', 'notices', 'list'] as const,
  noticeDetail: (id: string) => ['support', 'notices', 'detail', id] as const,
  customerCenter: ['support', 'customer-center'] as const,
  faqList: ['support', 'faqs'] as const,
  interestFreeEvents: ['support', 'interest-free-events'] as const,
  termsList: ['support', 'terms', 'list'] as const,
  termsDetail: (id: string) => ['support', 'terms', 'detail', id] as const,
  openSourceLicenses: ['support', 'open-source-licenses'] as const,
}
