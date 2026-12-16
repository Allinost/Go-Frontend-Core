<template>
  <div class="asset-grid">
    <NkCard class="asset-card">
      <div class="asset-card__title">退休方案</div>
      <div v-for="p in plans" :key="p.id" class="asset-plan" :class="{ 'asset-plan--active': sim?.plan_id === p.id }" @click="selectPlan(p)">
        <div><strong>{{ p.name }}</strong><div class="asset-muted">{{ p.current_age }} → {{ p.retire_age }} 岁</div></div>
        <div class="asset-plan__right">
          <span class="asset-muted">{{ money(p.net_worth) }}</span>
          <NkButton v-if="can('asset.retirement', 'update')" size="sm" variant="ghost" @click.stop="openPlan(p)">编辑</NkButton>
          <NkButton v-if="can('asset.retirement', 'delete')" size="sm" variant="ghost" type="danger" @click.stop="removePlan(p)">删除</NkButton>
        </div>
      </div>
      <NkButton v-if="can('asset.retirement', 'create')" size="sm" style="margin-top: 12px" @click="openPlan()">新建方案</NkButton>
    </NkCard>
    <NkCard class="asset-card asset-card--wide">
      <div class="asset-card__title asset-card__title--row">
        <span>曲线</span>
        <NkButton v-if="sim" size="sm" variant="ghost" @click="exportRetirementChart">导出 SVG</NkButton>
      </div>
      <div v-if="sim" class="asset-retire">
        <div class="asset-bill-stats">
          <div><span>退休时资产</span><strong>{{ money(sim.assets_at_retirement) }}</strong></div>
          <div><span>目标资产</span><strong>{{ money(sim.target_amount) }}</strong></div>
          <div><span>缺口</span><strong :class="sim.gap < 0 ? 'asset-danger' : ''">{{ money(sim.gap) }}</strong></div>
          <div><span>可支撑</span><strong>{{ sim.sustainable_years }} 年</strong></div>
        </div>
        <svg class="asset-svg" viewBox="0 0 600 180" preserveAspectRatio="none">
          <polyline :points="retirePoints" fill="none" stroke="var(--nk-color-primary-500, #1677ff)" stroke-width="2" />
        </svg>
        <div v-for="w in sim.warnings || []" :key="w" class="asset-warn">{{ w }}</div>
      </div>
      <NkEmpty v-else description="选择方案查看曲线" />
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const plans = computed(() => s.plans)
const sim = computed(() => s.sim)
const retirePoints = computed(() => s.retirePoints)
const money = s.money
const selectPlan = s.selectPlan
const openPlan = s.openPlan
const removePlan = s.removePlan
const exportRetirementChart = s.exportRetirementChart
const can = s.can
</script>
