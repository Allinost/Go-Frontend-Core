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

// 资产管理二级导航：按“总览诊断 / 规划退休 / 主体账户 / 资产支出 / 账务 / 预算报表 / 保障提醒”职责分组。
// 复合页面（再平衡、退休、预算）统一通过 ?tab=&sub= 定位内部子页签。
export const assetNavGroups: AssetNavGroup[] = [
  {
    label: '总览与诊断',
    items: [
      { label: '资产总览', value: 'overview' },
      { label: '财富总览', value: 'wealth' },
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
    label: '主体与账户',
    items: [
      { label: '主体', value: 'subjects' },
      { label: '账户', value: 'accounts' },
    ],
  },
  {
    label: '资产与支出',
    items: [
      { label: '储值', value: 'stored' },
      { label: '续费', value: 'renewal' },
      { label: '固定资产', value: 'fixed' },
    ],
  },
  {
    label: '账务管理',
    items: [
      { label: '收支流水', value: 'ledger' },
      { label: '记账凭证', value: 'journals' },
      { label: '凭证回收站', value: 'trash' },
    ],
  },
  {
    label: '预算与报表',
    items: [
      {
        label: '预算与规则',
        value: 'budget',
        subs: [
          { label: '预算组计划', value: 'groups' },
          { label: '支出洞察', value: 'insights' },
          { label: '预算与分类规则', value: 'legacy' },
        ],
      },
      { label: '月度账单', value: 'bills' },
      { label: '年度报表', value: 'report' },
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
