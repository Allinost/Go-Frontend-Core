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

// 资产管理二级导航：总览 / 规划健康 / 账户资产 / 账务预算 / 保障提醒。
// 复合页面（再平衡、退休、健康、预算）统一通过 ?tab=&sub= 定位内部子页签。
export const assetNavGroups: AssetNavGroup[] = [
  {
    label: '资产总览',
    items: [
      { label: '资产总览', value: 'overview' },
      { label: '财富总览', value: 'wealth' },
      { label: '财务健康', value: 'financehealth' },
    ],
  },
  {
    label: '规划与健康',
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
      {
        label: '个人健康',
        value: 'wellness',
        subs: [
          { label: '健康档案', value: 'profiles' },
          { label: '预算假设', value: 'budgets' },
          { label: '健康寿命情景', value: 'scenarios' },
          { label: '退休事件建议', value: 'suggestions' },
        ],
      },
    ],
  },
  {
    label: '账户与资产',
    items: [
      { label: '主体', value: 'subjects' },
      { label: '账户', value: 'accounts' },
      { label: '储值', value: 'stored' },
      { label: '续费', value: 'renewal' },
      { label: '固定资产', value: 'fixed' },
    ],
  },
  {
    label: '账务与预算',
    items: [
      { label: '流水', value: 'ledger' },
      { label: '凭证', value: 'journals' },
      {
        label: '预算与规则',
        value: 'budget',
        subs: [
          { label: '预算组计划', value: 'groups' },
          { label: '支出洞察', value: 'insights' },
          { label: '预算与分类规则', value: 'legacy' },
        ],
      },
      { label: '账单', value: 'bills' },
      { label: '报表', value: 'report' },
      { label: '回收站', value: 'trash' },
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

export function resolveAssetSub(tab: string, value?: unknown): string {
  const subs = assetSubTabs[tab] || []
  if (!subs.length) return ''
  const key = typeof value === 'string' ? value : ''
  return subs.some((sub) => sub.value === key) ? key : subs[0].value
}
