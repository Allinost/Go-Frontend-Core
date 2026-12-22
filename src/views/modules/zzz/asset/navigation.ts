export interface AssetSubTab {
  label: string
  value: string
}

export interface AssetNavItem {
  label: string
  value: string
  subs?: AssetSubTab[]
}

export interface AssetNavGroup {
  label: string
  items: AssetNavItem[]
}

// 资产管理二级导航：按“总览诊断 / 规划退休 / 主体资产 / 账务报表 / 保障提醒”职责分组。
// 同源页面整合为带子页签的页面；统一通过 ?tab=&sub= 定位，旧 ?tab= 深链由 resolveAssetRouteTab 兼容。
export const assetNavGroups: AssetNavGroup[] = [
  {
    label: '总览与诊断',
    items: [
      {
        label: '财富总览',
        value: 'wealth',
        subs: [
          { label: '综合财富', value: 'wealth' },
          { label: '资产总览', value: 'overview' },
        ],
      },
      { label: '财务健康', value: 'financehealth' },
    ],
  },
  {
    label: '规划与退休',
    items: [
      { label: '理财目标', value: 'goals' },
      {
        label: '资产再平衡',
        value: 'rebalance',
        subs: [
          { label: '配置模型', value: 'profiles' },
          { label: '目标权重', value: 'targets' },
          { label: '再平衡工作表', value: 'worksheet' },
        ],
      },
      {
        label: '退休规划',
        value: 'retirement',
        subs: [
          { label: '概览', value: 'overview' },
          { label: '方案与数据源', value: 'plan' },
          { label: '阶段与收支', value: 'stages' },
          { label: '延迟福利', value: 'benefits' },
          { label: '资产与事件', value: 'assets' },
          { label: '情景对比', value: 'scenarios' },
          { label: '风险与记录', value: 'risk' },
        ],
      },
    ],
  },
  {
    label: '主体与资产',
    items: [
      {
        label: '主体与账户',
        value: 'entities',
        subs: [
          { label: '主体', value: 'subjects' },
          { label: '账户', value: 'accounts' },
        ],
      },
      {
        label: '资产条目',
        value: 'items',
        subs: [
          { label: '储值', value: 'stored' },
          { label: '续费', value: 'renewal' },
          { label: '固定资产', value: 'fixed' },
        ],
      },
    ],
  },
  {
    label: '账务与报表',
    items: [
      {
        label: '账务管理',
        value: 'ledger',
        subs: [
          { label: '收支流水', value: 'ledger' },
          { label: '记账凭证', value: 'journals' },
          { label: '凭证回收站', value: 'trash' },
        ],
      },
      {
        label: '预算与报表',
        value: 'budget',
        subs: [
          { label: '预算组计划', value: 'groups' },
          { label: '支出洞察', value: 'insights' },
          { label: '预算与分类规则', value: 'legacy' },
          { label: '月度账单', value: 'bills' },
          { label: '年度报表', value: 'report' },
        ],
      },
    ],
  },
  {
    label: '保障与提醒',
    items: [
      { label: '保险', value: 'insurance' },
      { label: '提醒', value: 'reminders' },
    ],
  },
]

export const assetNavItems = assetNavGroups.flatMap((group) => group.items)
export const assetNavItemMap = Object.fromEntries(assetNavItems.map((item) => [item.value, item]))
export const assetSubTabs: Record<string, AssetSubTab[]> = Object.fromEntries(
  assetNavItems.filter((item) => item.subs?.length).map((item) => [item.value, item.subs || []]),
)

export const assetLegacyTabs: Record<string, { tab: string; sub?: string }> = {
  overview: { tab: 'wealth', sub: 'overview' },
  subjects: { tab: 'entities', sub: 'subjects' },
  accounts: { tab: 'entities', sub: 'accounts' },
  'stored': { tab: 'items', sub: 'stored' },
  renewal: { tab: 'items', sub: 'renewal' },
  fixed: { tab: 'items', sub: 'fixed' },
  journals: { tab: 'ledger', sub: 'journals' },
  trash: { tab: 'ledger', sub: 'trash' },
  bills: { tab: 'budget', sub: 'bills' },
  report: { tab: 'budget', sub: 'report' },
}

function validSub(tab: string, rawSub: string): string {
  return (assetSubTabs[tab] || []).some((sub) => sub.value === rawSub) ? rawSub : ''
}

export function resolveAssetRouteTab(value: unknown, subValue?: unknown): { tab: string; sub?: string } {
  const key = typeof value === 'string' ? value : ''
  const rawSub = typeof subValue === 'string' ? subValue : ''
  if (!key) return { tab: 'wealth', sub: 'wealth' }
  // 合并后的规范页：保留合法 sub；旧无 sub 入口进入兼容默认子页签。
  if (key === 'wealth') {
    return { tab: 'wealth', sub: validSub('wealth', rawSub) || (rawSub ? 'wealth' : 'wealth') }
  }
  if (key === 'entities') {
    return { tab: 'entities', sub: validSub('entities', rawSub) || 'subjects' }
  }
  if (key === 'items') {
    return { tab: 'items', sub: validSub('items', rawSub) || 'stored' }
  }
  if (key === 'ledger') {
    return { tab: 'ledger', sub: validSub('ledger', rawSub) || 'ledger' }
  }
  if (key === 'budget') {
    return { tab: 'budget', sub: validSub('budget', rawSub) || 'groups' }
  }
  if (key === 'rebalance') {
    return { tab: 'rebalance', sub: validSub('rebalance', rawSub) || 'profiles' }
  }
  if (key === 'retirement') {
    return { tab: 'retirement', sub: validSub('retirement', rawSub) || 'overview' }
  }
  if (assetLegacyTabs[key]) return assetLegacyTabs[key]
  if (assetNavItemMap[key]) return { tab: key }
  return { tab: 'wealth', sub: 'wealth' }
}

export function resolveAssetSub(tab: string, value?: unknown): string {
  const subs = assetSubTabs[tab] || []
  if (!subs.length) return ''
  const key = typeof value === 'string' ? value : ''
  return subs.some((sub) => sub.value === key) ? key : subs[0].value
}
