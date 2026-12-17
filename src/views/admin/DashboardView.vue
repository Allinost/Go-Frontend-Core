<template>
  <div class="dashboard">
    <h2 class="dashboard__title">仪表盘</h2>

    <NkRow v-if="loading" :gutter="[16, 16]" class="dashboard__nav">
      <NkCol v-for="n in 4" :key="n" :xs="24" :sm="12" :md="8" :lg="6">
        <NkCard>
          <NkSkeleton variant="paragraph" :rows="3" />
        </NkCard>
      </NkCol>
    </NkRow>
    <div v-else>
      <NkRow v-if="services.length > 0" class="dashboard__nav" :gutter="[16, 16]" align="stretch">
        <NkCol
          v-for="item in services"
          :key="item._id"
          :xs="24"
          :sm="12"
          :md="8"
          :lg="6"
          :xl="6"
        >
          <a
            class="dashboard__nav-card"
            :href="item.address || undefined"
            target="_blank"
            rel="noopener noreferrer"
          >
            <div class="dashboard__nav-card-top">
              <span class="dashboard__nav-name">{{ item.name }}</span>
              <div class="dashboard__nav-types">
                <NkTag v-for="t in item.types" :key="t" size="sm" variant="outline" type="info">
                  {{ t }}
                </NkTag>
              </div>
            </div>
            <div class="dashboard__nav-address">
              <span v-if="item.address" class="dashboard__nav-link">{{ item.address }}</span>
              <span v-else class="dashboard__nav-empty">-</span>
            </div>
            <div class="dashboard__nav-ports">
              <a
                v-if="item.intranet_port != null"
                class="dashboard__nav-port"
                :href="intranetHref(item)"
                target="_blank"
                rel="noopener noreferrer"
              >
                内网 {{ item.intranet_port }}
              </a>
              <span v-else class="dashboard__nav-port dashboard__nav-empty">内网 -</span>
              <a
                v-if="item.easytier_port != null"
                class="dashboard__nav-port dashboard__nav-port--right"
                :href="easytierHref(item)"
                target="_blank"
                rel="noopener noreferrer"
              >
                EasyTier {{ item.easytier_port }}
              </a>
              <span v-else class="dashboard__nav-port dashboard__nav-port--right dashboard__nav-empty">EasyTier -</span>
            </div>
          </a>
        </NkCol>
      </NkRow>
      <NkEmpty v-else description="暂无可用服务" />
    </div>

    <div v-if="canWealth" class="dashboard__wealth">
      <NkCard>
        <div class="dashboard__wealth-head">
          <div>
            <h3>统一财富总览</h3>
            <p class="dashboard__wealth-sub">资产账户与投资分析账户统一 CNY 口径，关联包装账户去重对账</p>
          </div>
          <router-link class="dashboard__wealth-link" to="/modules/zzz/asset?tab=wealth">查看详情与下钻 →</router-link>
        </div>
        <NkLoading v-if="wealthLoading" />
        <div v-else-if="wealth" class="dashboard__wealth-grid">
          <div class="dashboard__wealth-item">
            <span>总资产</span>
            <strong>{{ wealthMoney(wealth.totals.total_assets) }}</strong>
          </div>
          <div class="dashboard__wealth-item">
            <span>净资产</span>
            <strong class="dashboard__wealth-primary">{{ wealthMoney(wealth.totals.net_worth) }}</strong>
          </div>
          <div class="dashboard__wealth-item">
            <span>总负债</span>
            <strong class="dashboard__wealth-danger">{{ wealthMoney(wealth.totals.total_liabilities) }}</strong>
          </div>
          <div class="dashboard__wealth-item">
            <span>投资市值</span>
            <strong>{{ wealthMoney(wealth.totals.investment_value) }}</strong>
          </div>
        </div>
        <div v-else class="dashboard__wealth-empty">
          暂无法加载财富总览，<router-link class="dashboard__wealth-link" to="/modules/zzz/asset?tab=wealth">前往财富总览页面</router-link>
        </div>
      </NkCard>
    </div>

    <div v-if="canHealth" class="dashboard__wealth">
      <NkCard>
        <div class="dashboard__wealth-head">
          <div>
            <h3>财务健康摘要</h3>
            <p class="dashboard__wealth-sub">复式账、账户、汇率、投资、保险、调度与认证的跨模块健康检查</p>
          </div>
          <router-link class="dashboard__wealth-link" to="/modules/zzz/asset?tab=financehealth">查看健康中心 →</router-link>
        </div>
        <NkLoading v-if="healthLoading" />
        <div v-else-if="health" class="dashboard__wealth-grid">
          <div class="dashboard__wealth-item">
            <span>待处理</span>
            <strong :class="health.summary.open > 0 ? 'dashboard__wealth-danger' : 'dashboard__wealth-primary'">
              {{ health.summary.open }}
            </strong>
          </div>
          <div class="dashboard__wealth-item">
            <span>严重 / 错误</span>
            <strong :class="health.summary.critical + health.summary.error > 0 ? 'dashboard__wealth-danger' : ''">
              {{ health.summary.critical }} / {{ health.summary.error }}
            </strong>
          </div>
          <div class="dashboard__wealth-item">
            <span>警告</span>
            <strong>{{ health.summary.warning }}</strong>
          </div>
          <div class="dashboard__wealth-item">
            <span>已忽略</span>
            <strong>{{ health.summary.dismissed }}</strong>
          </div>
        </div>
        <div v-else class="dashboard__wealth-empty">
          暂无法加载健康摘要，<router-link class="dashboard__wealth-link" to="/modules/zzz/asset?tab=financehealth">前往财务健康中心</router-link>
        </div>
      </NkCard>
    </div>

    <div class="dashboard__welcome">
      <NkCard>
        <h3>欢迎使用 Go 后端管理系统</h3>
        <p>当前登录用户：{{ authStore.username }}</p>
      </NkCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listServices } from '@/api/servicenav'
import type { ServiceItem } from '@/api/servicenav'
import { getWealthOverview } from '@/api/wealth'
import type { WealthOverview } from '@/types/wealth'
import { getFinanceHealthFindings } from '@/api/financehealth'
import type { CheckResponse } from '@/types/financehealth'
import { NKMessage } from '@nkui/vue'
import { getIntranetHost, getEasytierHost } from '@/utils/appSettings'

const authStore = useAuthStore()
const loading = ref(true)
const services = ref<ServiceItem[]>([])
const canWealth = computed(() => authStore.hasPermission('wealth', 'read'))
const wealthLoading = ref(false)
const wealth = ref<WealthOverview | null>(null)
const canHealth = computed(() => authStore.hasPermission('finance.health', 'read'))
const healthLoading = ref(false)
const health = ref<CheckResponse | null>(null)

function wealthMoney(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return `¥${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

async function fetchWealth() {
  if (!canWealth.value) return
  wealthLoading.value = true
  try {
    const res = await getWealthOverview()
    wealth.value = res.data
  } catch {
    wealth.value = null
  } finally {
    wealthLoading.value = false
  }
}

async function fetchHealth() {
  if (!canHealth.value) return
  healthLoading.value = true
  try {
    const res = await getFinanceHealthFindings()
    health.value = res.data
  } catch {
    health.value = null
  } finally {
    healthLoading.value = false
  }
}

async function fetchServices() {
  loading.value = true
  try {
    const res = await listServices({ page: 1, page_size: 100, sort_by: 'name', sort_order: 'asc' })
    services.value = res.data?.items ?? []
  } catch (e: any) {
    NKMessage.error(e.message || '加载服务导航失败')
  } finally {
    loading.value = false
  }
}

function intranetHref(item: ServiceItem): string {
  const proto = item.protocol || 'http'
  return `${proto}://${getIntranetHost()}:${item.intranet_port}`
}

function easytierHref(item: ServiceItem): string {
  const proto = item.protocol || 'http'
  return `${proto}://${getEasytierHost()}:${item.easytier_port}`
}

onMounted(() => {
  fetchServices()
  fetchWealth()
  fetchHealth()
})
</script>

<style lang="scss" scoped>
.dashboard {
  width: 100%;

  &__title {
    font-size: $nk-font-size-xl;
    font-weight: $nk-font-weight-semibold;
    margin-bottom: $nk-spacing-xl;
    color: $nk-color-neutral-900;
  }

  &__nav {
    margin-bottom: $nk-spacing-xl;
  }

  &__nav-card {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-sm;
    height: 100%;
    padding: $nk-spacing-lg;
    background: $nk-color-neutral-0;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    text-decoration: none;
    transition: all $nk-duration-fast;
    box-shadow: $nk-shadow-sm;

    &:hover {
      border-color: $nk-color-primary-500;
      box-shadow: $nk-shadow-md;
      transform: translateY(-2px);
    }
  }

  &__nav-card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $nk-spacing-sm;
  }

  &__nav-name {
    font-size: $nk-font-size-lg;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__nav-types {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
  }

  &__nav-address {
    font-size: $nk-font-size-sm;
    word-break: break-all;
  }

  &__nav-link {
    color: $nk-color-primary-600;
  }

  &__nav-empty {
    color: $nk-color-neutral-400;
  }

  &__nav-ports {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $nk-spacing-sm;
    font-size: $nk-font-size-sm;
    border-top: 1px solid $nk-color-neutral-100;
    padding-top: $nk-spacing-sm;
  }

  &__nav-port {
    color: $nk-color-primary-600;
    text-decoration: none;
    white-space: nowrap;

    &:hover {
      text-decoration: underline;
    }

    &--right {
      margin-left: auto;
    }
  }

  &__wealth {
    margin-bottom: $nk-spacing-xl;
  }

  &__wealth-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $nk-spacing-md;
    flex-wrap: wrap;
    margin-bottom: $nk-spacing-md;

    h3 {
      margin: 0 0 4px;
      font-size: $nk-font-size-lg;
      color: $nk-color-neutral-900;
    }
  }

  &__wealth-sub {
    margin: 0;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }

  &__wealth-link {
    font-size: $nk-font-size-sm;
    color: $nk-color-primary-600;
    text-decoration: none;
    white-space: nowrap;

    &:hover {
      text-decoration: underline;
    }
  }

  &__wealth-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: $nk-spacing-md;
  }

  &__wealth-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: $nk-spacing-md;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-50;

    span {
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-500;
    }

    strong {
      font-size: $nk-font-size-xl;
      color: $nk-color-neutral-900;
    }
  }

  &__wealth-primary {
    color: $nk-color-primary-600 !important;
  }

  &__wealth-danger {
    color: $nk-color-error !important;
  }

  &__wealth-empty {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }

  &__welcome {
    h3 {
      margin-bottom: $nk-spacing-sm;
      font-size: $nk-font-size-lg;
    }
    p {
      color: $nk-color-neutral-600;
    }
  }
}
</style>