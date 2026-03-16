/**
 * AI Layout Generator
 * Claude API를 사용하여 페이지 레이아웃을 생성한다.
 * ANTHROPIC_API_KEY가 없으면 Mock 모드로 동작한다.
 */

import { buildPrompt } from './prompt-builder.js';

const MOCK_LAYOUTS = {
  dashboard: {
    pageType: 'dashboard',
    responsive: { breakpoints: ['desktop', 'tablet', 'mobile'] },
    sections: [
      {
        component: 'header',
        variant: 'default',
        props: { title: 'Revenue Dashboard', subtitle: 'Real-time revenue monitoring' },
      },
      {
        layout: 'grid',
        columns: 12,
        gap: 16,
        children: [
          {
            component: 'statCard',
            variant: 'positive',
            span: { desktop: 4, tablet: 4, mobile: 4 },
            props: { label: 'Total Revenue', value: '$1,284,392', change: '+12.5%', variant: 'positive' },
          },
          {
            component: 'statCard',
            variant: 'negative',
            span: { desktop: 4, tablet: 4, mobile: 4 },
            props: { label: 'Expenses', value: '$842,100', change: '-3.2%', variant: 'negative' },
          },
          {
            component: 'statCard',
            variant: 'positive',
            span: { desktop: 4, tablet: 4, mobile: 4 },
            props: { label: 'Net Profit', value: '$442,292', change: '+18.7%', variant: 'positive' },
          },
        ],
      },
      {
        layout: 'grid',
        columns: 12,
        gap: 16,
        children: [
          {
            component: 'chartCard',
            variant: 'line',
            span: { desktop: 7, tablet: 8, mobile: 4 },
            props: { title: 'Revenue Trend', chartType: 'line', dataSource: 'monthly_revenue' },
          },
          {
            component: 'dataTable',
            variant: 'default',
            span: { desktop: 5, tablet: 4, mobile: 4 },
            props: {
              title: 'Recent Transactions',
              columns: ['Date', 'Description', 'Amount', 'Status'],
              rowCount: 5,
            },
          },
        ],
      },
    ],
  },
  list: {
    pageType: 'list',
    responsive: { breakpoints: ['desktop', 'tablet', 'mobile'] },
    sections: [
      {
        component: 'header',
        variant: 'default',
        props: { title: 'Transactions', subtitle: 'Browse and search all transactions' },
      },
      {
        layout: 'grid',
        columns: 12,
        gap: 16,
        children: [
          {
            component: 'filterBar',
            variant: 'default',
            span: { desktop: 12, tablet: 8, mobile: 4 },
            props: { filters: ['Date Range', 'Status', 'Amount', 'Category'] },
          },
        ],
      },
      {
        layout: 'grid',
        columns: 12,
        gap: 8,
        children: [
          {
            component: 'dataTable',
            variant: 'default',
            span: { desktop: 12, tablet: 8, mobile: 4 },
            props: {
              title: 'Transaction List',
              columns: ['Date', 'Merchant', 'Category', 'Amount', 'Status'],
              rowCount: 10,
            },
          },
        ],
      },
      {
        layout: 'grid',
        columns: 12,
        gap: 16,
        children: [
          {
            component: 'pagination',
            variant: 'default',
            span: { desktop: 12, tablet: 8, mobile: 4 },
            props: { totalPages: 24 },
          },
        ],
      },
    ],
  },
  detail: {
    pageType: 'detail',
    responsive: { breakpoints: ['desktop', 'tablet', 'mobile'] },
    sections: [
      {
        component: 'header',
        variant: 'default',
        props: { title: 'Transaction Detail', subtitle: 'TXN-2024-00142' },
      },
      {
        layout: 'grid',
        columns: 12,
        gap: 16,
        children: [
          {
            component: 'detailCard',
            variant: 'default',
            span: { desktop: 7, tablet: 8, mobile: 4 },
            props: {
              title: 'Transaction Info',
              fields: ['Merchant', 'Date', 'Amount', 'Category', 'Status', 'Reference'],
            },
          },
          {
            component: 'statCard',
            variant: 'default',
            span: { desktop: 5, tablet: 4, mobile: 4 },
            props: { label: 'Transaction Amount', value: '$2,450.00', change: '' },
          },
        ],
      },
      {
        layout: 'grid',
        columns: 12,
        gap: 16,
        children: [
          {
            component: 'dataTable',
            variant: 'default',
            span: { desktop: 7, tablet: 8, mobile: 4 },
            props: {
              title: 'Related Transactions',
              columns: ['Date', 'Description', 'Amount'],
              rowCount: 5,
            },
          },
          {
            component: 'dataTable',
            variant: 'default',
            span: { desktop: 5, tablet: 4, mobile: 4 },
            props: {
              title: 'Activity Log',
              columns: ['Timestamp', 'Action', 'User'],
              rowCount: 8,
            },
          },
        ],
      },
    ],
  },
};

export async function generateLayout(designSystem, registry, request, errors = []) {
  const useMock = !process.env.ANTHROPIC_API_KEY;

  if (useMock) {
    console.log('  [Mock 모드] API 키 미설정 — 샘플 레이아웃 사용');
    const layout = MOCK_LAYOUTS[request.pageType];
    if (!layout) {
      throw new Error(`Mock 레이아웃이 없습니다: ${request.pageType}. 지원: ${Object.keys(MOCK_LAYOUTS).join(', ')}`);
    }
    console.log('  레이아웃 생성 완료');
    return JSON.parse(JSON.stringify(layout));
  }

  // 실제 AI 모드
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic();
  const prompt = buildPrompt(designSystem, registry, request, errors);

  console.log('  AI에게 레이아웃 생성 요청 중...');

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  const text = message.content[0].text;

  // JSON 추출 (마크다운 코드블록 포함 대응)
  let jsonStr = text;
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim();
  }

  try {
    const layout = JSON.parse(jsonStr);
    console.log('  레이아웃 생성 완료');
    return layout;
  } catch (err) {
    throw new Error(`AI 응답을 JSON으로 파싱할 수 없습니다:\n${text}`);
  }
}
