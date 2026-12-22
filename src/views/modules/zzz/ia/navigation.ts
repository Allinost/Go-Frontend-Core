export interface IaSubTab {
  label: string
  value: string
}

export interface IaNavItem {
  label: string
  value: string
  subs?: IaSubTab[]
}

export interface IaNavGroup {
  label: string
  items: IaNavItem[]
}

// 投资分析二级导航：按“组合总览 → 交易与资金 → 分析报告 → 决策监控 → 账户数据”的职责分组。
// 同源页面整合为带子页签的页面；统一通过 ?tab=&sub= 定位，旧 ?tab= 深链由 resolveIaRouteTab 兼容。
export const iaNavGroups: IaNavGroup[] = [
  {
    label: '组合总览',
    items: [
      { label: '投资总览', value: 'overview' },
      { label: '持仓列表', value: 'positions' },
      { label: '持仓配置', value: 'allocations' },
    ],
  },
  {
    label: '交易与资金',
    items: [
      {
        label: '交易与资金',
        value: 'transactions',
        subs: [
          { label: '交易记录', value: 'transactions' },
          { label: '成本批次', value: 'lots' },
          { label: '定投计划', value: 'dca' },
          { label: '资金流水', value: 'cash' },
          { label: '独立费用', value: 'fees' },
        ],
      },
    ],
  },
  {
    label: '分析报告',
    items: [
      {
        label: '收益与风险',
        value: 'performance',
        subs: [
          { label: '收益曲线', value: 'curve' },
          { label: '收益率', value: 'returns' },
          { label: '风险指标', value: 'risk' },
          { label: '绩效归因', value: 'attribution' },
        ],
      },
      {
        label: '交易与费用报告',
        value: 'trade-reports',
        subs: [
          { label: '交易复盘', value: 'trades' },
          { label: '分红报告', value: 'dividends' },
          { label: '费用报告', value: 'fees' },
        ],
      },
    ],
  },
  {
    label: '决策与监控',
    items: [
      {
        label: '投资机会',
        value: 'market-tools',
        subs: [
          { label: '买卖建议', value: 'advice' },
          { label: '个股筛选', value: 'screen' },
          { label: '指数分析', value: 'index' },
        ],
      },
      { label: '价格告警', value: 'alerts' },
    ],
  },
  {
    label: '账户与数据',
    items: [
      { label: '账户管理', value: 'accounts' },
      { label: '汇率管理', value: 'fx-rates' },
      {
        label: '数据管理',
        value: 'data-tools',
        subs: [
          { label: '标的资料', value: 'assets' },
          { label: '数据导入', value: 'import' },
          { label: '导入待复核', value: 'review' },
          { label: '任务触发', value: 'tasks' },
          { label: '市场数据源', value: 'marketdata' },
        ],
      },
    ],
  },
]

export const iaNavItems = iaNavGroups.flatMap((group) => group.items)
export const iaNavItemMap = Object.fromEntries(iaNavItems.map((item) => [item.value, item]))
export const iaSubTabs: Record<string, IaSubTab[]> = Object.fromEntries(
  iaNavItems.filter((item) => item.subs?.length).map((item) => [item.value, item.subs || []]),
)

// 兼容旧链接：已合并/迁移的入口映射到新页面与子页签。
export const iaLegacyTabs: Record<string, { tab: string; sub?: string }> = {
  risk: { tab: 'performance', sub: 'risk' },
  'equity-curve': { tab: 'performance', sub: 'curve' },
  returns: { tab: 'performance', sub: 'returns' },
  attribution: { tab: 'performance', sub: 'attribution' },
  'trades-review': { tab: 'trade-reports', sub: 'trades' },
  dividends: { tab: 'trade-reports', sub: 'dividends' },
  'fees-report': { tab: 'trade-reports', sub: 'fees' },
  lots: { tab: 'transactions', sub: 'lots' },
  dca: { tab: 'transactions', sub: 'dca' },
  'cash-flows': { tab: 'transactions', sub: 'cash' },
  fees: { tab: 'transactions', sub: 'fees' },
  advice: { tab: 'market-tools', sub: 'advice' },
  screen: { tab: 'market-tools', sub: 'screen' },
  'index-analysis': { tab: 'market-tools', sub: 'index' },
  assets: { tab: 'data-tools', sub: 'assets' },
  import: { tab: 'data-tools', sub: 'import' },
  review: { tab: 'data-tools', sub: 'review' },
  tasks: { tab: 'data-tools', sub: 'tasks' },
  marketdata: { tab: 'data-tools', sub: 'marketdata' },
}

function validSub(tab: string, rawSub: string): string {
  return (iaSubTabs[tab] || []).some((sub) => sub.value === rawSub) ? rawSub : ''
}

export function resolveIaRouteTab(value: unknown, subValue?: unknown): { tab: string; sub?: string } {
  const key = typeof value === 'string' ? value : 'overview'
  const rawSub = typeof subValue === 'string' ? subValue : ''
  // 旧「资金与费用」页：按旧 sub 进入交易与资金对应子页签。
  if (key === 'cash-fees') {
    return { tab: 'transactions', sub: rawSub === 'fees' ? 'fees' : 'cash' }
  }
  // 保留旧复合页默认子页签；新导航点击走 selectTab，不经过这里。
  if (key === 'market-tools') {
    return { tab: 'market-tools', sub: validSub('market-tools', rawSub) || 'advice' }
  }
  if (key === 'data-tools') {
    return { tab: 'data-tools', sub: validSub('data-tools', rawSub) || 'assets' }
  }
  if (key === 'transactions') {
    return { tab: 'transactions', sub: validSub('transactions', rawSub) || 'transactions' }
  }
  if (iaLegacyTabs[key]) return iaLegacyTabs[key]
  if (iaNavItemMap[key]) return { tab: key }
  return { tab: 'overview' }
}

export function resolveIaSub(tab: string, value?: unknown): string {
  const subs = iaSubTabs[tab] || []
  if (!subs.length) return ''
  const key = typeof value === 'string' ? value : ''
  return subs.some((sub) => sub.value === key) ? key : subs[0].value
}
