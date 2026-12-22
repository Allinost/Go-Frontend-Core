import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import AdminLayout from '@/components/AdminLayout.vue'

const WELLNESS_TABS = new Set(['profiles', 'budgets', 'scenarios', 'suggestions'])

function wellnessRedirectQuery(query: Record<string, any>) {
  const rawTab = typeof query.tab === 'string' ? query.tab : ''
  const rawSub = typeof query.sub === 'string' ? query.sub : ''
  const tab = WELLNESS_TABS.has(rawTab) ? rawTab : WELLNESS_TABS.has(rawSub) ? rawSub : 'profiles'
  const next: Record<string, any> = { ...query, tab }
  delete next.sub
  return next
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/LoginView.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/',
    component: AdminLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/admin/DashboardView.vue'),
        meta: { title: '仪表盘' },
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('@/views/admin/users/UserListView.vue'),
        meta: { title: '用户管理', requiresAdmin: true },
      },
      {
        path: 'users/login3rd',
        name: 'Login3rd',
        component: () => import('@/views/admin/login3rd/index.vue'),
        meta: { title: '第三方登录管理' },
      },
      {
        path: 'users/login3rd/remote/:id',
        name: 'Login3rdRemote',
        component: () => import('@/views/admin/login3rd/RemoteLoginView.vue'),
        meta: { title: '远程登录', parent: '/users/login3rd' },
      },
      {
        path: 'users/:id',
        name: 'UserDetail',
        component: () => import('@/views/admin/users/UserDetailView.vue'),
        meta: { title: '用户详情', requiresAdmin: true },
      },
      {
        path: 'modules/crypto',
        name: 'Crypto',
        component: () => import('@/views/admin/crypto/index.vue'),
        meta: { title: '加密工具', parent: '/users' },
      },
      {
        path: 'roles',
        name: 'Roles',
        component: () => import('@/views/admin/roles/index.vue'),
        meta: { title: '角色权限管理', requiresAdmin: true },
      },
      {
        path: 'modules/schedule',
        name: 'Schedule',
        component: () => import('@/views/admin/schedule/index.vue'),
        meta: { title: '任务调度' },
      },
      {
        path: 'modules/zzz/ia',
        name: 'IA',
        component: () => import('@/views/modules/zzz/ia/index.vue'),
        meta: { title: '投资分析' },
      },
      {
        path: 'modules/zzz/asset',
        name: 'Asset',
        component: () => import('@/views/modules/zzz/asset/index.vue'),
        meta: { title: '资产管理' },
      },
      {
        path: 'modules/zzz/wellness',
        name: 'Wellness',
        component: () => import('@/views/modules/zzz/wellness/index.vue'),
        meta: { title: '个人健康' },
      },
      { path: 'ia', redirect: '/modules/zzz/ia' },
      { path: 'asset', redirect: '/modules/zzz/asset' },
      // 兼容旧入口：原独立业务模块已融合进资产管理 / 投资分析 / 系统运维页面
      {
        path: 'goals',
        redirect: (to) => ({ path: '/modules/zzz/asset', query: { ...to.query, tab: 'goals' } }),
      },
      {
        path: 'wealth',
        redirect: (to) => ({ path: '/modules/zzz/asset', query: { ...to.query, tab: 'wealth' } }),
      },
      {
        path: 'financehealth',
        redirect: (to) => ({ path: '/modules/zzz/asset', query: { ...to.query, tab: 'financehealth' } }),
      },
      {
        path: 'rebalance',
        redirect: (to) => ({ path: '/modules/zzz/asset', query: { ...to.query, tab: 'rebalance' } }),
      },
      {
        path: 'modules/zzz/goals',
        redirect: (to) => ({ path: '/modules/zzz/asset', query: { ...to.query, tab: 'goals' } }),
      },
      {
        path: 'modules/zzz/wealth',
        redirect: (to) => ({ path: '/modules/zzz/asset', query: { ...to.query, tab: 'wealth' } }),
      },
      {
        path: 'modules/zzz/financehealth',
        redirect: (to) => ({ path: '/modules/zzz/asset', query: { ...to.query, tab: 'financehealth' } }),
      },
      {
        path: 'modules/zzz/rebalance',
        redirect: (to) => ({ path: '/modules/zzz/asset', query: { ...to.query, tab: 'rebalance' } }),
      },
      {
        path: 'wellness',
        redirect: (to) => ({ path: '/modules/zzz/wellness', query: wellnessRedirectQuery(to.query) }),
      },
      {
        path: 'marketdata',
        redirect: (to) => ({ path: '/modules/zzz/ia', query: { ...to.query, tab: 'data-tools', sub: 'marketdata' } }),
      },
      {
        path: 'modules/zzz/marketdata',
        redirect: (to) => ({ path: '/modules/zzz/ia', query: { ...to.query, tab: 'data-tools', sub: 'marketdata' } }),
      },
      {
        path: 'observability',
        redirect: (to) => ({ path: '/ops/status', query: { ...to.query, tab: 'observability' } }),
      },
      {
        path: 'modules/zzz/observability',
        redirect: (to) => ({ path: '/ops/status', query: { ...to.query, tab: 'observability' } }),
      },
      {
        path: 'backup',
        redirect: (to) => ({ path: '/ops/maintenance', query: { ...to.query, tab: 'backup' } }),
      },
      {
        path: 'modules/zzz/backup',
        redirect: (to) => ({ path: '/ops/maintenance', query: { ...to.query, tab: 'backup' } }),
      },
      {
        path: 'modules/zzz/food',
        name: 'Food',
        component: () => import('@/views/modules/zzz/food/index.vue'),
        meta: { title: '美食管理' },
      },
      {
        path: 'modules/zzz/food/recipes/:id/builder',
        name: 'RecipeBuilder',
        component: () => import('@/views/modules/zzz/food/RecipeBuilderView.vue'),
        meta: { title: '菜谱构建器', parent: '/modules/zzz/food' },
      },
      {
        path: 'modules/zzz/goodser',
        name: 'Goodser',
        component: () => import('@/views/modules/zzz/goodser/index.vue'),
        meta: { title: 'Goodser' },
      },
      {
        path: 'modules/zzz/integration',
        name: 'Integration',
        component: () => import('@/views/modules/zzz/integration/index.vue'),
        meta: { title: '集成管理' },
      },
      {
        path: 'modules/zzz/shopchecker/products',
        name: 'ShopChecker',
        component: () => import('@/views/modules/zzz/shopchecker/index.vue'),
        meta: { title: 'ShopChecker' },
      },
      {
        path: 'modules/zzz/shopchecker/products/create',
        name: 'ShopCheckerCreate',
        component: () => import('@/views/modules/zzz/shopchecker/ProductCreateView.vue'),
        meta: { title: '创建商品', parent: '/modules/zzz/shopchecker/products' },
      },
      {
        path: 'modules/zzz/shopchecker/products/:id',
        name: 'ShopCheckerDetail',
        component: () => import('@/views/modules/zzz/shopchecker/ProductDetailView.vue'),
        meta: { title: '商品详情', parent: '/modules/zzz/shopchecker/products' },
      },
      {
        path: 'modules/zzz/shopchecker/products/:id/edit',
        name: 'ShopCheckerEdit',
        component: () => import('@/views/modules/zzz/shopchecker/ProductEditView.vue'),
        meta: { title: '编辑商品', parent: '/modules/zzz/shopchecker/products' },
      },
      {
        path: 'modules/zzz/developmentmanager',
        name: 'DevelopmentManager',
        component: () => import('@/views/modules/zzz/developmentManager/index.vue'),
        meta: { title: '项目开发管理' },
      },
      {
        path: 'modules/zzz/developmentmanager/:id',
        name: 'DevelopmentManagerDetail',
        component: () => import('@/views/modules/zzz/developmentManager/ProjectDetailView.vue'),
        meta: { title: '项目详情', parent: '/modules/zzz/developmentmanager' },
      },
      {
        path: 'modules/zzz/containers',
        name: 'ContainerManagement',
        component: () => import('@/views/modules/zzz/developmentManager/ContainerManagementView.vue'),
        meta: { title: '容器管理' },
      },
      {
        path: 'modules/migrate',
        name: 'Migrate',
        component: () => import('@/views/admin/migrate/index.vue'),
        meta: { title: '数据库迁移' },
      },
      {
        path: 'ops/maintenance',
        name: 'Maintenance',
        component: () => import('@/views/admin/ops/MaintenanceView.vue'),
        meta: { title: '系统维护', requiresAdmin: true },
      },
      {
        path: 'ops/hosts',
        name: 'Hosts',
        component: () => import('@/views/admin/ops/HostsView.vue'),
        meta: { title: '主机台账', requiresAdmin: true },
      },
      {
        path: 'ops/status',
        name: 'SystemStatus',
        component: () => import('@/views/admin/ops/SystemStatusView.vue'),
        meta: { title: '系统状态', requiresAdmin: true },
      },
      {
        path: 'settings/config',
        name: 'ConfigCenter',
        component: () => import('@/views/admin/settings/ConfigCenterView.vue'),
        meta: { title: '配置中心', requiresAdmin: true },
      },
      {
        path: 'modules/net',
        name: 'Net',
        component: () => import('@/views/admin/net/index.vue'),
        meta: { title: '网络工具' },
      },
      {
        path: 'modules/servicenav',
        name: 'ServiceNav',
        component: () => import('@/views/admin/servicenav/index.vue'),
        meta: { title: '服务导航' },
      },
      {
        path: 'storage',
        name: 'Storage',
        component: () => import('@/views/admin/storage/index.vue'),
        meta: { title: '文件存储管理' },
      },
      {
        path: 'webhook',
        name: 'Webhook',
        component: () => import('@/views/admin/webhook/index.vue'),
        meta: { title: 'Webhook' },
      },
      {
        path: 'webhook/create',
        name: 'WebhookConfigCreate',
        component: () => import('@/views/admin/webhook/ConfigCreateView.vue'),
        meta: { title: '创建 Webhook 配置', parent: '/webhook' },
      },
      {
        path: 'webhook/:id',
        name: 'WebhookConfigDetail',
        component: () => import('@/views/admin/webhook/ConfigDetailView.vue'),
        meta: { title: 'Webhook 配置详情', parent: '/webhook' },
      },
      {
        path: 'webhook/:id/edit',
        name: 'WebhookConfigEdit',
        component: () => import('@/views/admin/webhook/ConfigEditView.vue'),
        meta: { title: '编辑 Webhook 配置', parent: '/webhook' },
      },
      {
        path: ':pathMatch(.*)*',
        name: 'NotFound',
        component: () => import('@/views/NotFoundView.vue'),
        meta: { title: '页面不存在' },
      },
      ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 兼容旧链接：资产管理页的个人健康 Tab 已独立为业务模块
router.beforeEach((to) => {
  if (to.path === '/asset' || to.path === '/modules/zzz/asset') {
    if (to.query.tab === 'wellness') {
      return { path: '/modules/zzz/wellness', query: wellnessRedirectQuery(to.query) }
    }
  }
  return true
})

export default router
