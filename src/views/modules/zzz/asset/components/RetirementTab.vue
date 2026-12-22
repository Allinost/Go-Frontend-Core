<template>
  <div class="rt-page">
    <div class="rt-header">
      <div>
        <h2 class="rt-title">退休规划</h2>
        <div class="rt-subtitle">月度确定性 + 多情景 + 蒙特卡洛 + 风险门禁 · 资产管理 / 投资分析 / 保险 / Goals / 健康规划联动</div>
      </div>
      <div class="rt-header-actions">
        <select v-model.number="selectedId" class="rt-select" style="min-width: 200px" aria-label="选择退休方案" @change="onSelectPlan">
          <option v-if="!plans.length" :value="0">暂无方案</option>
          <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <NkButton v-if="canCreate" size="sm" variant="ghost" :loading="saving" @click="openExamplePlan">填充示例方案</NkButton>
        <NkButton v-if="selectedId" size="sm" :loading="simulating" @click="runSimulate(false)">重新计算</NkButton>
        <NkButton v-if="selectedId && canUpdate" size="sm" variant="ghost" :loading="saving" @click="runSimulate(true)">保存为快照</NkButton>
        <NkButton v-if="selectedId" size="sm" variant="ghost" :loading="exporting" @click="downloadCsv">导出 CSV</NkButton>
        <NkButton v-if="selectedId" size="sm" variant="ghost" :loading="exporting" @click="downloadJson">导出 JSON</NkButton>
      </div>
    </div>

    <NkLoading v-if="loading && !detail && !creating" />

    <NkEmpty v-else-if="!plans.length && !creating && !detail" description="暂无退休方案，可先创建示例方案或通过写接口创建">
      <div style="margin-top: 12px; display: flex; gap: 8px; justify-content: center">
        <NkButton v-if="canCreate" size="sm" type="primary" @click="openExamplePlan">创建示例方案</NkButton>
        <NkButton v-if="canCreate" size="sm" variant="ghost" @click="openBlankPlan">新建空白方案</NkButton>
      </div>
    </NkEmpty>

    <template v-else>
      <div v-if="detail?.engine_version" class="rt-meta-line">
        <NkTag size="sm" type="info">引擎 {{ detail.engine_version }}</NkTag>
        <span>基准日 {{ detail.base_date }} · 出生 {{ detail.birth_date?.slice(0, 7) }} · 预期寿命 {{ detail.life_expectancy_age }} 岁</span>
        <NkTag size="sm" :type="detail.status === 'active' ? 'success' : 'default'">{{ detail.status }}</NkTag>
        <span v-if="sim?.input_hash">输入哈希 {{ sim.input_hash.slice(0, 12) }}</span>
        <NkTag v-if="sim?.data_quality" size="sm" :type="sim.data_quality === 'good' ? 'success' : sim.data_quality === 'partial' ? 'warning' : 'danger'">数据质量 {{ sim.data_quality }}</NkTag>
      </div>
      <div v-else-if="creating" class="rt-meta-line">
        <NkTag size="sm" type="warning">新建方案（未保存）</NkTag>
        <span>填写方案参数与阶段后点击“保存方案参数”创建并运行模拟</span>
      </div>

      <div class="rt-tabs" role="tablist" aria-label="退休规划页签">
        <button v-for="t in tabs" :id="'rt-tab-btn-' + t.value" :key="t.value" type="button" role="tab" class="rt-tab" :aria-selected="activeTab === t.value" :aria-controls="'rt-tab-' + t.value" :class="{ 'rt-tab--active': activeTab === t.value }" @click="setActiveTab(t.value)">
          {{ t.label }}
        </button>
      </div>

      <!-- 概览 -->
      <div v-if="activeTab === 'overview'" id="rt-tab-overview" role="tabpanel" aria-labelledby="rt-tab-btn-overview" class="rt-tab-body">
        <div v-if="sim" class="rt-sim">
          <div class="rt-status-grid">
            <NkCard class="rt-status-card">
              <div class="rt-status-label">职业转轨（career_transition）</div>
              <div class="rt-status-date">{{ sim.summary.career_transition.date || '-' }}</div>
              <div class="rt-status-row">
                <NkTag size="sm" :type="sim.summary.career_transition.funded ? 'success' : 'warning'">{{ sim.summary.career_transition.status }}</NkTag>
                <span class="rt-muted">流动 {{ money(sim.summary.career_transition.liquid_assets) }}</span>
              </div>
              <div class="rt-muted">{{ sim.summary.career_transition.note }}</div>
            </NkCard>
            <NkCard class="rt-status-card">
              <div class="rt-status-label">半退休（semi_retirement）</div>
              <div class="rt-status-date">{{ sim.summary.semi_retirement.date || '-' }}</div>
              <div class="rt-status-row">
                <NkTag size="sm" :type="sim.summary.semi_retirement.funded ? 'success' : 'warning'">{{ sim.summary.semi_retirement.status }}</NkTag>
                <span class="rt-muted">流动 {{ money(sim.summary.semi_retirement.liquid_assets) }}</span>
              </div>
              <div class="rt-muted">{{ sim.summary.semi_retirement.note }}</div>
            </NkCard>
            <NkCard class="rt-status-card">
              <div class="rt-status-label">完全财务独立（full_fi）</div>
              <div class="rt-status-date">{{ sim.summary.full_fi.date || '-' }}</div>
              <div class="rt-status-row">
                <NkTag size="sm" :type="sim.summary.risk_gate.passed ? 'success' : 'danger'">{{ sim.summary.full_fi.status }}</NkTag>
                <span class="rt-muted">达标率 {{ pct(sim.summary.funded_ratio) }}</span>
              </div>
              <div class="rt-muted">{{ sim.summary.full_fi.note }}</div>
            </NkCard>
          </div>

          <div class="rt-metric-grid">
            <NkCard class="rt-metric"><span>流动本金（可投资可动用）</span><strong>{{ money(sim.summary.liquid_assets_at_base) }}</strong><em>退休时 {{ money(sim.summary.liquid_assets_at_retirement) }}</em></NkCard>
            <NkCard class="rt-metric"><span>锁定资产（房产/公积金/年金等）</span><strong>{{ money(sim.summary.locked_assets_at_base) }}</strong><em>退休时 {{ money(sim.summary.locked_assets_at_retirement) }}</em></NkCard>
            <NkCard class="rt-metric"><span>FI 总门槛（退休时名义值）</span><strong>{{ money(sim.summary.fi_metrics.total_fi_target) }}</strong><em>不变价 {{ money(sim.summary.fi_metrics.total_fi_target_real) }}</em></NkCard>
            <NkCard class="rt-metric"><span>缺口（流动本金 - 门槛）</span><strong :class="Number(sim.summary.gap) < 0 ? 'rt-danger' : 'rt-success'">{{ money(sim.summary.gap) }}</strong><em>达标率 {{ pct(sim.summary.funded_ratio) }}</em></NkCard>
            <NkCard class="rt-metric"><span>SWR 目标（必要年支出 / SWR）</span><strong>{{ money(sim.summary.fi_metrics.swr_target) }}</strong><em>{{ pct(detail?.safe_withdrawal_rate) }} 提取率</em></NkCard>
            <NkCard class="rt-metric"><span>桥接缺口现值 / 现金缓冲</span><strong>{{ money(sim.summary.fi_metrics.bridge_target) }}</strong><em>缓冲 {{ money(sim.summary.fi_metrics.cash_buffer_target) }} · {{ sim.summary.fi_metrics.bridge_months }} 个月桥接</em></NkCard>
            <NkCard class="rt-metric"><span>一次性刚性支出准备金</span><strong>{{ money(sim.summary.fi_metrics.one_off_reserve) }}</strong><em>{{ sim.summary.fi_metrics.one_off_item_count }} 项</em></NkCard>
            <NkCard class="rt-metric"><span>蒙特卡洛成功率（非保证）</span><strong>{{ sim.monte_carlo ? pct(sim.monte_carlo.success_rate) : '未运行' }}</strong><em v-if="sim.monte_carlo">{{ sim.monte_carlo.paths }} paths · seed {{ sim.monte_carlo.seed }}</em></NkCard>
          </div>

          <NkCard class="rt-card">
            <template #header>
              <div class="rt-card-head">
                <span>资产 / 目标曲线</span>
                <div class="rt-toggle">
                  <button type="button" class="rt-mini" :class="{ 'rt-mini--active': chartMode === 'monthly' }" @click="chartMode = 'monthly'">月</button>
                  <button type="button" class="rt-mini" :class="{ 'rt-mini--active': chartMode === 'yearly' }" @click="chartMode = 'yearly'">年</button>
                </div>
              </div>
            </template>
            <div class="rt-legend">
              <span><i class="rt-line rt-line--nominal" /> 流动名义资产</span>
              <span><i class="rt-line rt-line--real" /> 流动不变价资产</span>
              <span><i class="rt-line rt-line--target" /> FI 目标</span>
              <span><i class="rt-line rt-line--locked" /> 锁定资产</span>
            </div>
            <svg class="rt-chart" viewBox="0 0 800 260" preserveAspectRatio="none">
              <polyline :points="chartPaths.liquidNominal" fill="none" stroke="var(--nk-color-primary-500, #1677ff)" stroke-width="2" />
              <polyline :points="chartPaths.liquidReal" fill="none" stroke="#10b981" stroke-width="1.6" stroke-dasharray="5 3" />
              <polyline :points="chartPaths.fiTarget" fill="none" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="6 4" />
              <polyline :points="chartPaths.locked" fill="none" stroke="#8b5cf6" stroke-width="1.6" />
            </svg>
            <div class="rt-chart-footer">
              <span>{{ chartPoints[0]?.month || '-' }}</span>
              <span>{{ chartPoints[chartPoints.length - 1]?.month || '-' }}</span>
            </div>
            <div v-if="sim.curve_meta" class="rt-muted">
              曲线采样 {{ sim.curve_meta.sampling }} · 第 {{ sim.curve_meta.page }} 页 · 返回 {{ sim.curve_meta.returned_months }}/{{ sim.curve_meta.sampled_months }} 月（原始 {{ sim.curve_meta.original_months }} 月{{ sim.curve_meta.has_more ? '，还有更多页' : '' }}）
            </div>
          </NkCard>

          <NkCard class="rt-card">
            <template #header>风险门禁（计划级）</template>
            <div class="rt-gate" :class="sim.summary.risk_gate.passed ? 'rt-gate--pass' : 'rt-gate--fail'">
              {{ sim.summary.risk_gate.summary }}
            </div>
            <div class="rt-check-grid">
              <div v-for="c in sim.summary.risk_gate.checks" :key="c.code" class="rt-check" :class="{ 'rt-check--fail': !c.passed }">
                <div class="rt-check-title"><NkTag size="sm" :type="c.passed ? 'success' : 'danger'">{{ c.passed ? '通过' : '未通过' }}</NkTag>{{ c.label }}</div>
                <div class="rt-muted">实际：{{ c.actual }}；要求：{{ c.required }}</div>
                <div class="rt-check-msg">{{ c.message }}</div>
              </div>
            </div>
          </NkCard>

          <NkCard v-if="sim.warnings?.length || sim.data_gaps?.length" class="rt-card">
            <template #header>风险与待确认（{{ (sim.warnings?.length || 0) + (sim.data_gaps?.length || 0) }}）</template>
            <div v-for="g in sim.data_gaps" :key="g.code + g.message" class="rt-alert" :class="`rt-alert--${g.severity}`">
              <NkTag size="sm" :type="g.severity === 'critical' ? 'danger' : g.severity === 'warning' ? 'warning' : 'info'">{{ g.severity }}</NkTag>
              {{ g.message }}
            </div>
            <div v-for="(w, i) in sim.warnings" :key="'w' + i" class="rt-alert rt-alert--warning">
              <NkTag size="sm" type="warning">warning</NkTag>{{ w }}
            </div>
          </NkCard>
        </div>
        <NkEmpty v-else description="点击“重新计算”生成月度模拟与风险门禁" />
      </div>

      <!-- 方案与数据源 -->
      <div v-else-if="activeTab === 'plan'" id="rt-tab-plan" role="tabpanel" aria-labelledby="rt-tab-btn-plan" class="rt-tab-body">
        <NkCard class="rt-card">
          <template #header>方案参数与假设（SWR/通胀/波动均为小数，如 0.03=3%）</template>
          <div class="rt-form-grid">
            <label class="rt-field"><span>方案名称</span><input v-model="planForm.name" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>财务主体</span>
              <select v-model="planForm.subject_id" class="rt-select" :disabled="!canUpdate">
                <option :value="null">不绑定主体（仅本人）</option>
                <option v-for="s in subjects" :key="s.id" :value="s.id">{{ s.name }}</option>
              </select>
            </label>
            <label class="rt-field"><span>基准日 (YYYY-MM-DD)</span><input v-model="planForm.base_date" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>出生年月 (YYYY-MM)</span><input v-model="planForm.birth_date" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>预期寿命（岁）</span><input v-model.number="planForm.life_expectancy_age" type="number" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>目标模式</span>
              <select v-model="planForm.target_mode" class="rt-select" :disabled="!canUpdate">
                <option value="career_transition">career_transition 职业转轨</option>
                <option value="semi_retirement">semi_retirement 半退休</option>
                <option value="full_fi">full_fi 完全财务独立</option>
              </select>
            </label>
            <label class="rt-field"><span>职业转轨日期 (YYYY-MM)</span><input v-model="planForm.planned_transition_date" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>完全退休日期 (YYYY-MM)</span><input v-model="planForm.planned_full_retirement_date" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>安全提取率 SWR（小数）</span><input v-model.number="planForm.safe_withdrawal_rate" type="number" step="0.001" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>现金缓冲（月）</span><input v-model.number="planForm.cash_buffer_months" type="number" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>基准通胀（小数）</span><input v-model.number="planForm.base_inflation_rate" type="number" step="0.001" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>MC 成功率阈值（0–1）</span><input v-model.number="planForm.mc_success_threshold" type="number" step="0.01" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>住房模式</span>
              <select v-model="planForm.housing_mode" class="rt-select" :disabled="!canUpdate">
                <option value="rent">rent 长期租房</option>
                <option value="own">own 自有住房</option>
                <option value="future_purchase">future_purchase 未来买房</option>
              </select>
            </label>
            <label class="rt-field"><span>子女计划</span>
              <select v-model="planForm.child_plan" class="rt-select" :disabled="!canUpdate">
                <option value="none">none 无子女计划</option>
                <option value="planned">planned 计划中</option>
                <option value="existing">existing 已有</option>
              </select>
            </label>
            <label class="rt-field"><span>提款策略</span>
              <select v-model="planForm.withdrawal_strategy" class="rt-select" :disabled="!canUpdate">
                <option value="fixed_real">fixed_real 固定实际提款</option>
                <option value="guardrail">guardrail 动态护栏</option>
              </select>
            </label>
            <label class="rt-field"><span>再平衡策略</span>
              <select v-model="planForm.rebalance_strategy" class="rt-select" :disabled="!canUpdate">
                <option value="none">none 不再平衡</option>
                <option value="annual">annual 年度再平衡</option>
                <option value="threshold">threshold 阈值再平衡</option>
              </select>
            </label>
            <label class="rt-field"><span>再平衡阈值（小数）</span><input v-model.number="planForm.rebalance_threshold" type="number" step="0.005" class="rt-input" :disabled="!canUpdate" /></label>
            <label class="rt-field"><span>月支出已含保费</span>
              <select v-model="planForm.expense_includes_insurance" class="rt-select" :disabled="!canUpdate">
                <option :value="false">否（自动注入保险缴费事件）</option>
                <option :value="true">是（跳过保险事件避免重复）</option>
              </select>
            </label>
          </div>
          <div class="rt-actions">
            <NkButton v-if="canCreate || canUpdate" size="sm" type="primary" :loading="saving" @click="savePlan(true)">保存方案参数</NkButton>
            <NkButton v-if="canDelete && detail" size="sm" variant="ghost" type="danger" :loading="saving" @click="removeCurrentPlan">删除方案</NkButton>
            <span class="rt-muted">示例初始值仅用于 UAT 种子：基准 2026-12-17 / 出生 1999-09 / 无子女 / 长期租房 / 月支出 5000 / SWR 3% / 通胀 3% / 缓冲 18 个月 / 压力冲击权益 -40%；养老金/年金/公积金规则待核实，不硬编码。</span>
          </div>
        </NkCard>

        <NkCard class="rt-card">
          <template #header>
            <div class="rt-card-head">
              <span>跨模块数据来源（只读派生，不自动写入）</span>
              <div style="display: flex; gap: 6px; flex-wrap: wrap">
                <NkButton size="sm" variant="ghost" :loading="baselineLoading" @click="deriveBaseline(6)">派生 6 个月基线</NkButton>
                <NkButton size="sm" variant="ghost" :loading="baselineLoading" @click="deriveBaseline(12)">派生 12 个月基线</NkButton>
                <NkButton size="sm" variant="ghost" :loading="baselineLoading" @click="deriveBaseline(24)">派生 24 个月基线</NkButton>
              </div>
            </div>
          </template>
          <div v-if="baseline" class="rt-baseline">
            <div class="rt-meta-line">
              <NkTag size="sm" :type="baseline.data_quality === 'good' ? 'success' : baseline.data_quality === 'partial' ? 'warning' : 'danger'">数据质量 {{ baseline.data_quality }}</NkTag>
              <span>{{ baseline.note }}</span>
            </div>
            <div class="rt-source-grid">
              <div v-for="s in baseline.data_sources" :key="s.source" class="rt-source">
                <div class="rt-source-head"><strong>{{ s.source }}</strong><NkTag size="sm" :type="s.data_quality === 'good' ? 'success' : s.data_quality === 'partial' ? 'warning' : 'danger'">{{ s.data_quality }}</NkTag></div>
                <div class="rt-muted">as_of {{ s.as_of || '-' }} · {{ s.item_count }} 项</div>
                <div v-for="(v, k) in s.details || {}" :key="k" class="rt-kv"><span>{{ k }}</span><span>{{ v }}</span></div>
              </div>
            </div>
            <div v-if="baseline.spending" class="rt-baseline-block">
              <div class="rt-section-title">账本支出基线（{{ baseline.spending.months }} 个月，覆盖 {{ baseline.spending.covered_months }} 个月）</div>
              <div class="rt-inline-stats">
                <span>月均 {{ money(baseline.spending.monthly_average) }}</span>
                <span>中位数 {{ money(baseline.spending.monthly_median) }}</span>
                <span>P75 {{ money(baseline.spending.monthly_p75) }}</span>
              </div>
              <div v-if="baseline.suggested_expense" class="rt-suggest">
                <span>建议生活支出事件：每月 {{ money(baseline.suggested_expense.amount) }}（{{ baseline.suggested_expense.note }}）</span>
                <NkButton v-if="canUpdate" size="sm" @click="applySuggestedExpense">采用并写入事件</NkButton>
              </div>
              <div v-if="baseline.spending.top_categories?.length" class="rt-cat-list">
                <span v-for="c in baseline.spending.top_categories.slice(0, 6)" :key="c.category_id" class="rt-pill">{{ c.category_name }} {{ money(c.amount) }} ({{ pct(c.share_percent) }})</span>
              </div>
            </div>
            <div v-if="baseline.suggested_asset_links?.length" class="rt-baseline-block">
              <div class="rt-section-title">建议资产关联（{{ baseline.suggested_asset_links.length }} 项）</div>
              <div class="rt-suggest">
                <span>来自财富/投资账户明细，采用后会替换方案 asset_links（可继续调整份额/类别）。</span>
                <NkButton v-if="canUpdate" size="sm" @click="applySuggestedLinks">采用并写入资产关联</NkButton>
              </div>
              <table class="rt-table">
                <thead><tr><th>类型</th><th>账户</th><th>类别</th><th>流动性</th><th class="text-right">金额(CNY)</th></tr></thead>
                <tbody>
                  <tr v-for="a in baseline.wealth?.accounts || []" :key="a.account_kind + a.account_id">
                    <td>{{ a.account_kind }}</td><td>{{ a.name }} ({{ a.account_id }})</td><td>{{ a.asset_class }}</td><td>{{ a.liquidity_class }}</td><td class="text-right">{{ money(a.value_cny) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-if="baseline.insurance" class="rt-baseline-block">
              <div class="rt-section-title">保险保费（{{ baseline.insurance.policy_count }} 张保单，年化 {{ money(baseline.insurance.annual_premiums) }}）</div>
              <div class="rt-muted">{{ baseline.insurance.warnings?.join('；') }}</div>
            </div>
            <div v-if="baseline.wealth" class="rt-baseline-block">
              <div class="rt-section-title">财富口径（FI 流动本金 / 锁定 / 负债）</div>
              <div class="rt-inline-stats">
                <span>流动本金 {{ money(baseline.wealth.liquid_assets) }}</span>
                <span>锁定资产 {{ money(baseline.wealth.locked_assets) }}</span>
                <span>负债 {{ money(baseline.wealth.liabilities) }}</span>
                <span>总净值 {{ money(baseline.wealth.total_net_worth) }}</span>
              </div>
              <div v-for="(w, i) in baseline.wealth.warnings || []" :key="'bw' + i" class="rt-alert rt-alert--warning">{{ w }}</div>
            </div>
            <div v-if="baseline.investment" class="rt-baseline-block">
              <div class="rt-section-title">投资分析联动</div>
              <div class="rt-inline-stats">
                <span>集中度 {{ pct(baseline.investment.concentration) }}</span>
                <span>缺行情 {{ baseline.investment.missing_quotes }}</span>
                <span v-for="(v, k) in baseline.investment.allocation || {}" :key="k">{{ k }} {{ pct(v) }}</span>
              </div>
            </div>
            <div v-if="baseline.goals" class="rt-baseline-block">
              <div class="rt-section-title">Goals 联动（{{ (baseline.goals.goals || []).length }} 个目标）</div>
              <div v-for="g in (baseline.goals.goals || [])" :key="g.id" class="rt-muted">#{{ g.id }} {{ g.name }}（{{ g.goal_type }}）目标 {{ money(g.target_amount) }} · {{ g.target_date }}</div>
            </div>
            <div v-if="baseline.health_risk" class="rt-baseline-block">
              <div class="rt-section-title">健康管理适配器（可选）</div>
              <div class="rt-inline-stats">
                <span>医疗月预算 {{ money(baseline.health_risk.medical_expense_monthly) }}</span>
                <span>长期照护月预算 {{ money(baseline.health_risk.long_term_care_monthly) }}</span>
                <span>健康寿命情景 {{ baseline.health_risk.health_span_years || '-' }} 年</span>
                <span>来源 {{ baseline.health_risk.source || '-' }}</span>
                <span>质量 {{ baseline.health_risk.data_quality || '-' }}</span>
              </div>
              <div class="rt-muted">{{ baseline.health_risk.warnings?.join('；') }}</div>
            </div>
            <div v-for="(w, i) in baseline.warnings || []" :key="'bw' + i" class="rt-alert rt-alert--warning">{{ w }}</div>
          </div>
          <NkEmpty v-else description="点击派生基线读取财富/账本/保险/投资/Goals 建议（不会自动写入方案）" />
        </NkCard>
      </div>

      <!-- 阶段与收支 -->
      <div v-else-if="activeTab === 'stages'" id="rt-tab-stages" role="tabpanel" aria-labelledby="rt-tab-btn-stages" class="rt-tab-body">
        <NkCard class="rt-card">
          <template #header>
            <div class="rt-card-head">
              <span>阶段时间线与收入/支出（金额元，收益率/增长率为小数；金额为基准日购买力并按增长规则名义化）</span>
              <NkButton v-if="canUpdate" size="sm" @click="addStage">新增阶段</NkButton>
            </div>
          </template>
          <div v-for="(st, i) in stagesDraft" :key="i" class="rt-item-card">
            <div class="rt-item-head">
              <strong>#{{ i + 1 }} {{ st.name || '未命名阶段' }}</strong>
              <NkButton v-if="canUpdate" size="sm" variant="ghost" type="danger" @click="stagesDraft.splice(i, 1)">移除</NkButton>
            </div>
            <div class="rt-form-grid">
              <label class="rt-field"><span>阶段类型</span>
                <select v-model="st.stage_type" class="rt-select" :disabled="!canUpdate">
                  <option value="current_job">current_job 现职</option>
                  <option value="promotion">promotion 晋升</option>
                  <option value="wlb">wlb 工作生活平衡</option>
                  <option value="side_business">side_business 副业</option>
                  <option value="career_transition">career_transition 职业转轨</option>
                  <option value="semi_retirement">semi_retirement 半退休</option>
                  <option value="full_retirement">full_retirement 完全退休</option>
                </select>
              </label>
              <label class="rt-field"><span>名称</span><input v-model="st.name" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>开始 (YYYY-MM)</span><input v-model="st.start_date" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>结束 (YYYY-MM，可空)</span><input v-model="st.end_date" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>月劳动收入</span><input v-model="st.monthly_employment_income" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>月副业收入（full_fi 强制按 0）</span><input v-model="st.monthly_side_income" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>月生活支出</span><input v-model="st.monthly_living_expense" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>月社保/自缴</span><input v-model="st.monthly_social_insurance" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>月其他支出</span><input v-model="st.monthly_other_expense" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>收入年增长（小数）</span><input v-model.number="st.income_growth_rate" type="number" step="0.01" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>支出增长模式</span>
                <select v-model="st.expense_growth_mode" class="rt-select" :disabled="!canUpdate">
                  <option value="inflation">inflation 随通胀</option>
                  <option value="fixed">fixed 固定</option>
                  <option value="custom">custom 自定义</option>
                </select>
              </label>
              <label class="rt-field"><span>支出年增长（custom 生效）</span><input v-model.number="st.expense_growth_rate" type="number" step="0.01" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>需要工作</span>
                <select v-model="st.work_required" class="rt-select" :disabled="!canUpdate">
                  <option :value="true">true（劳动阶段）</option>
                  <option :value="false">false（非劳动阶段）</option>
                </select>
              </label>
              <label class="rt-field"><span>备注</span><input v-model="st.note" class="rt-input" :disabled="!canUpdate" /></label>
            </div>
          </div>
          <div class="rt-actions"><NkButton v-if="canUpdate" size="sm" type="primary" :loading="saving" @click="saveStages">保存阶段</NkButton></div>
        </NkCard>
      </div>

      <!-- 延迟福利 -->
      <div v-else-if="activeTab === 'benefits'" id="rt-tab-benefits" role="tabpanel" aria-labelledby="rt-tab-btn-benefits" class="rt-tab-body">
        <NkCard class="rt-card">
          <template #header>
            <div class="rt-card-head">
              <span>延迟福利（社保养老金 / 企业年金 / 公积金 / 商业年金；锁定资产单列，不混入流动本金）</span>
              <NkButton v-if="canUpdate" size="sm" @click="addBenefit">新增福利</NkButton>
            </div>
          </template>
          <NkEmpty v-if="!benefitsDraft.length" description="暂无延迟福利；社保/企业年金/公积金规则需核实后录入，不硬编码" />
          <div v-for="(b, i) in benefitsDraft" :key="i" class="rt-item-card">
            <div class="rt-item-head">
              <strong>#{{ i + 1 }} {{ b.name || '未命名福利' }}</strong>
              <NkButton v-if="canUpdate" size="sm" variant="ghost" type="danger" @click="benefitsDraft.splice(i, 1)">移除</NkButton>
            </div>
            <div class="rt-form-grid">
              <label class="rt-field"><span>类型</span>
                <select v-model="b.benefit_type" class="rt-select" :disabled="!canUpdate">
                  <option value="state_pension">state_pension 社保养老金</option>
                  <option value="enterprise_annuity">enterprise_annuity 企业年金</option>
                  <option value="housing_fund">housing_fund 公积金</option>
                  <option value="commercial_annuity">commercial_annuity 商业年金</option>
                  <option value="other">other 其他</option>
                </select>
              </label>
              <label class="rt-field"><span>名称</span><input v-model="b.name" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>当前余额</span><input v-model="b.current_balance" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>个人月缴</span><input v-model="b.monthly_contribution" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>单位月缴</span><input v-model="b.employer_contribution" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>归属日期 (YYYY-MM，可空)</span><input v-model="b.vesting_date" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>归属比例（0–1）</span><input v-model.number="b.vesting_percent" type="number" step="0.01" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>领取日期 (YYYY-MM)</span><input v-model="b.available_date" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>或领取年龄</span><input v-model.number="b.available_age" type="number" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>领取方式</span>
                <select v-model="b.payout_mode" class="rt-select" :disabled="!canUpdate">
                  <option value="lump_sum">lump_sum 一次性</option>
                  <option value="monthly">monthly 按月</option>
                  <option value="annual">annual 按年</option>
                </select>
              </label>
              <label class="rt-field"><span>领取金额（毛额，periodic）</span><input v-model="b.payout_amount" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>余额增长（年化小数）</span><input v-model.number="b.growth_rate" type="number" step="0.01" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>领取指数化（年化小数）</span><input v-model.number="b.indexation_rate" type="number" step="0.01" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>领取税率（0–1，可改假设）</span><input v-model.number="b.tax_rate" type="number" step="0.01" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>计入 FI 本金</span>
                <select v-model="b.include_in_fi_principal" class="rt-select" :disabled="!canUpdate">
                  <option :value="false">false（默认锁定单列）</option>
                  <option :value="true">true（明确可动用）</option>
                </select>
              </label>
              <label class="rt-field"><span>数据质量</span>
                <select v-model="b.data_quality" class="rt-select" :disabled="!canUpdate">
                  <option value="unverified">unverified 待核实</option>
                  <option value="estimated">estimated 估算</option>
                  <option value="verified">verified 已核实</option>
                </select>
              </label>
              <label class="rt-field"><span>来源</span><input v-model="b.source" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>核实日期 (YYYY-MM-DD)</span><input v-model="b.verified_at" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>备注</span><input v-model="b.note" class="rt-input" :disabled="!canUpdate" /></label>
            </div>
          </div>
          <div class="rt-actions"><NkButton v-if="canUpdate" size="sm" type="primary" :loading="saving" @click="saveBenefits">保存延迟福利</NkButton></div>
        </NkCard>
      </div>

      <!-- 资产与事件 -->
      <div v-else-if="activeTab === 'assets'" id="rt-tab-assets" role="tabpanel" aria-labelledby="rt-tab-btn-assets" class="rt-tab-body">
        <NkCard class="rt-card">
          <template #header>
            <div class="rt-card-head">
              <span>资产关联（asset / ia / manual；同一账户在 Goals + 退休方案占用合计 ≤ 100%；房产/锁定资产不计流动本金）</span>
              <NkButton v-if="canUpdate" size="sm" @click="addLink">新增关联</NkButton>
            </div>
          </template>
          <NkEmpty v-if="!linksDraft.length" description="未配置资产关联时，模拟将回退使用财富总览流动本金作为现金桶（明确告警）；建议配置具体账户份额" />
          <div v-for="(l, i) in linksDraft" :key="i" class="rt-item-card">
            <div class="rt-item-head">
              <strong>#{{ i + 1 }} {{ l.account_kind }}:{{ l.account_id || '未填写' }}</strong>
              <NkButton v-if="canUpdate" size="sm" variant="ghost" type="danger" @click="linksDraft.splice(i, 1)">移除</NkButton>
            </div>
            <div class="rt-form-grid">
              <label class="rt-field"><span>账户类型</span>
                <select v-model="l.account_kind" class="rt-select" :disabled="!canUpdate">
                  <option value="asset">asset 资产账户</option>
                  <option value="ia">ia 投资分析账户</option>
                  <option value="manual">manual 手动估值</option>
                </select>
              </label>
              <label class="rt-field"><span>账户 ID / 标识</span><input v-model="l.account_id" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>份额（0–1，如 0.5=50%）</span><input v-model.number="l.share_percent" type="number" step="0.05" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>流动性</span>
                <select v-model="l.liquidity_class" class="rt-select" :disabled="!canUpdate">
                  <option value="liquid">liquid 流动</option>
                  <option value="short_term">short_term 短期</option>
                  <option value="long_term">long_term 长线投资</option>
                  <option value="fixed">fixed 固定/房产</option>
                  <option value="locked">locked 锁定</option>
                  <option value="liability">liability 负债</option>
                </select>
              </label>
              <label class="rt-field"><span>资产类别（压力测试/配置）</span>
                <select v-model="l.asset_class" class="rt-select" :disabled="!canUpdate">
                  <option value="cash">cash 现金</option>
                  <option value="fixed_income">fixed_income 固收</option>
                  <option value="equity">equity 权益</option>
                  <option value="real_estate">real_estate 房产（锁定）</option>
                  <option value="other">other 其他</option>
                </select>
              </label>
              <label class="rt-field"><span>计入退休本金</span>
                <select v-model="l.include_in_retirement_principal" class="rt-select" :disabled="!canUpdate">
                  <option :value="true">true</option>
                  <option :value="false">false</option>
                </select>
              </label>
              <label class="rt-field"><span>手动覆盖值（manual 必填，CNY）</span><input v-model="l.override_value" class="rt-input" :disabled="!canUpdate || l.account_kind !== 'manual'" /></label>
              <label class="rt-field"><span>币种</span><input v-model="l.currency" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>备注</span><input v-model="l.note" class="rt-input" :disabled="!canUpdate" /></label>
            </div>
          </div>
          <div class="rt-actions"><NkButton v-if="canUpdate" size="sm" type="primary" :loading="saving" @click="saveLinks">保存资产关联</NkButton></div>
        </NkCard>

        <NkCard class="rt-card">
          <template #header>
            <div class="rt-card-head">
              <span>一次性 / 周期现金流事件（婚礼、搬家、买房、医疗、赡养；separate_goal 不重复从退休本金扣）</span>
              <div class="rt-actions" style="margin-top: 0">
                <NkButton v-if="canUpdate" size="sm" @click="openHealthAdopt">采用健康建议</NkButton>
                <NkButton v-if="canUpdate" size="sm" @click="addEvent">新增事件</NkButton>
              </div>
            </div>
          </template>
          <NkEmpty v-if="!eventsDraft.length" description="暂无事件" />
          <div v-for="(ev, i) in eventsDraft" :key="i" class="rt-item-card">
            <div class="rt-item-head">
              <strong>#{{ i + 1 }} {{ ev.name || ev.event_type }}</strong>
              <NkButton v-if="canUpdate" size="sm" variant="ghost" type="danger" @click="eventsDraft.splice(i, 1)">移除</NkButton>
            </div>
            <div class="rt-form-grid">
              <label class="rt-field"><span>事件类型</span><input v-model="ev.event_type" class="rt-input" :disabled="!canUpdate" placeholder="wedding / moving / medical / living / other" /></label>
              <label class="rt-field"><span>名称</span><input v-model="ev.name" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>方向</span>
                <select v-model="ev.direction" class="rt-select" :disabled="!canUpdate">
                  <option value="expense">expense 支出</option>
                  <option value="income">income 收入</option>
                </select>
              </label>
              <label class="rt-field"><span>频率</span>
                <select v-model="ev.frequency" class="rt-select" :disabled="!canUpdate">
                  <option value="once">once 一次性</option>
                  <option value="monthly">monthly 每月</option>
                  <option value="yearly">yearly 每年</option>
                </select>
              </label>
              <label class="rt-field"><span>开始 (YYYY-MM)</span><input v-model="ev.start_date" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>结束 (YYYY-MM，可空)</span><input v-model="ev.end_date" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>金额（基准日购买力）</span><input v-model="ev.amount" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>年增长（0=随通胀）</span><input v-model.number="ev.growth_rate" type="number" step="0.01" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>必要支出</span>
                <select v-model="ev.essential" class="rt-select" :disabled="!canUpdate">
                  <option :value="true">true</option>
                  <option :value="false">false</option>
                </select>
              </label>
              <label class="rt-field"><span>资金来源</span>
                <select v-model="ev.funding_source" class="rt-select" :disabled="!canUpdate">
                  <option value="cashflow">cashflow 现金流</option>
                  <option value="liquid_portfolio">liquid_portfolio 流动组合</option>
                  <option value="separate_goal">separate_goal 独立 Goal（不重复扣）</option>
                </select>
              </label>
              <label class="rt-field"><span>链接 Goal ID（可空）</span><input v-model="ev.linked_goal_id" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>备注</span><input v-model="ev.note" class="rt-input" :disabled="!canUpdate" /></label>
            </div>
          </div>
          <div class="rt-actions"><NkButton v-if="canUpdate" size="sm" type="primary" :loading="saving" @click="saveEvents">保存事件</NkButton></div>
        </NkCard>

        <NkCard class="rt-card">
          <template #header>
            <div class="rt-card-head">
              <span>负债（月供计入必要支出）</span>
              <NkButton v-if="canUpdate" size="sm" @click="addLiability">新增负债</NkButton>
            </div>
          </template>
          <NkEmpty v-if="!liabilitiesDraft.length" description="暂无负债" />
          <div v-for="(l, i) in liabilitiesDraft" :key="i" class="rt-item-card">
            <div class="rt-item-head">
              <strong>#{{ i + 1 }} {{ l.name || '负债' }}</strong>
              <NkButton v-if="canUpdate" size="sm" variant="ghost" type="danger" @click="liabilitiesDraft.splice(i, 1)">移除</NkButton>
            </div>
            <div class="rt-form-grid">
              <label class="rt-field"><span>名称</span><input v-model="l.name" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>余额</span><input v-model="l.balance" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>月供</span><input v-model="l.monthly_payment" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>年利率（小数）</span><input v-model.number="l.interest_rate" type="number" step="0.001" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>结束 (YYYY-MM，可空)</span><input v-model="l.end_date" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>备注</span><input v-model="l.note" class="rt-input" :disabled="!canUpdate" /></label>
            </div>
          </div>
          <div class="rt-actions"><NkButton v-if="canUpdate" size="sm" type="primary" :loading="saving" @click="saveLiabilities">保存负债</NkButton></div>
        </NkCard>
      </div>

      <!-- 情景对比 -->
      <div v-else-if="activeTab === 'scenarios'" id="rt-tab-scenarios" role="tabpanel" aria-labelledby="rt-tab-btn-scenarios" class="rt-tab-body">
        <NkCard class="rt-card">
          <template #header>多情景对比（保守 / 基准 / 乐观 / 压力；压力冲击按整个资产类别生效）</template>
          <div v-if="sim?.scenario_comparison?.length" class="rt-table-wrap">
            <table class="rt-table">
              <thead>
                <tr>
                  <th>情景</th><th class="text-right">退休时流动本金</th><th class="text-right">FI 目标</th><th class="text-right">缺口</th>
                  <th class="text-right">达标率</th><th>耗尽</th><th>风险门禁</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="sc in sim.scenario_comparison" :key="sc.scenario_code">
                  <td><strong>{{ sc.scenario_name }}</strong> <span class="rt-muted">({{ sc.scenario_code }})</span></td>
                  <td class="text-right">{{ money(sc.summary.liquid_assets_at_retirement) }}</td>
                  <td class="text-right">{{ money(sc.summary.fi_target) }}</td>
                  <td class="text-right" :class="Number(sc.summary.gap) < 0 ? 'rt-danger' : 'rt-success'">{{ money(sc.summary.gap) }}</td>
                  <td class="text-right">{{ pct(sc.summary.funded_ratio) }}</td>
                  <td><NkTag size="sm" :type="sc.summary.depleted ? 'danger' : 'success'">{{ sc.summary.depleted ? (sc.summary.depletion_month || '是') : '否' }}</NkTag></td>
                  <td><NkTag size="sm" :type="sc.summary.risk_gate?.passed ? 'success' : 'danger'">{{ sc.summary.risk_gate?.passed ? '通过' : '未通过' }}</NkTag></td>
                </tr>
              </tbody>
            </table>
          </div>
          <NkEmpty v-else description="点击“重新计算”生成多情景结果" />
        </NkCard>

        <NkCard class="rt-card">
          <template #header>
            <div class="rt-card-head">
              <span>情景参数（覆盖 return_assumptions/通胀/收入折扣/支出倍数/市场冲击）</span>
              <NkButton v-if="canUpdate" size="sm" type="primary" :loading="saving" @click="saveScenarios">保存情景</NkButton>
            </div>
          </template>
          <div v-for="(sc, i) in scenariosDraft" :key="sc.code" class="rt-item-card">
            <div class="rt-item-head">
              <strong>{{ sc.name || sc.code }} <span class="rt-muted">({{ sc.code }})</span></strong>
              <NkButton v-if="canUpdate && !['base','stress','conservative','optimistic'].includes(sc.code)" size="sm" variant="ghost" type="danger" @click="scenariosDraft.splice(i, 1)">移除</NkButton>
            </div>
            <div class="rt-form-grid">
              <label class="rt-field"><span>名称</span><input v-model="sc.name" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>通胀覆盖（可空）</span><input v-model="sc.inflation_rate" type="number" step="0.001" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>收入折扣（0–1 loss）</span><input v-model.number="sc.income_haircut" type="number" step="0.05" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>支出倍数</span><input v-model.number="sc.expense_multiplier" type="number" step="0.05" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>市场冲击（负小数，如 -0.4）</span><input v-model.number="sc.market_shock_percent" type="number" step="0.05" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>冲击相对退休月（0=退休月）</span><input v-model="sc.shock_at_retirement_month" type="number" class="rt-input" :disabled="!canUpdate" /></label>
              <label class="rt-field"><span>恢复期（年）</span><input v-model.number="sc.recovery_years" type="number" step="0.5" class="rt-input" :disabled="!canUpdate" /></label>
              <template v-for="cls in assetClasses" :key="cls.key">
                <label class="rt-field"><span>{{ cls.label }} 年化收益</span>
                  <input v-model.number="sc.return_assumptions[cls.key]" type="number" step="0.005" class="rt-input" :disabled="!canUpdate" />
                </label>
              </template>
              <label class="rt-field"><span>冲击资产类别（逗号分隔，all=全部）</span>
                <input :value="shockClassesText(sc)" class="rt-input" :disabled="!canUpdate" placeholder="equity" @input="setShockClasses(sc, ($event.target as HTMLInputElement).value)" />
              </label>
            </div>
          </div>
        </NkCard>
      </div>

      <!-- 风险与记录 -->
      <div v-else-if="activeTab === 'risk'" id="rt-tab-risk" role="tabpanel" aria-labelledby="rt-tab-btn-risk" class="rt-tab-body">
        <NkLoading v-if="simulating" />
        <template v-else-if="sim">
          <NkCard class="rt-card">
            <template #header>风险与待确认（不隐藏数据缺失）</template>
            <div v-for="g in sim.data_gaps" :key="g.code + g.message" class="rt-alert" :class="`rt-alert--${g.severity}`">
              <NkTag size="sm" :type="g.severity === 'critical' ? 'danger' : g.severity === 'warning' ? 'warning' : 'info'">{{ g.severity }}</NkTag>{{ g.message }}
            </div>
            <div v-for="(w, i) in sim.warnings" :key="'rw' + i" class="rt-alert rt-alert--warning"><NkTag size="sm" type="warning">warning</NkTag>{{ w }}</div>
            <div v-if="sim.summary.failure_reasons?.length" class="rt-alert rt-alert--danger">
              <NkTag size="sm" type="danger">failure_reasons</NkTag>{{ sim.summary.failure_reasons.join('；') }}
            </div>
            <div v-if="sim.assumptions.simplified_return_model" class="rt-alert rt-alert--warning">当前使用简化收益模型（未按资产类别覆盖收益假设）。</div>
          </NkCard>

          <NkCard v-if="sim.monte_carlo" class="rt-card">
            <template #header>蒙特卡洛风险结果（{{ sim.monte_carlo.paths }} paths，seed {{ sim.monte_carlo.seed }}，{{ sim.monte_carlo.elapsed_ms }}ms）</template>
            <div class="rt-inline-stats">
              <span>成功率 <strong>{{ pct(sim.monte_carlo.success_rate) }}</strong>（阈值 {{ pct(sim.monte_carlo.success_threshold) }}，非保证）</span>
              <span>退休资产 P10/P50/P90：{{ compactMoney(sim.monte_carlo.retirement_assets_p10) }} / {{ compactMoney(sim.monte_carlo.retirement_assets_p50) }} / {{ compactMoney(sim.monte_carlo.retirement_assets_p90) }}</span>
              <span>期末资产 P10/P50/P90：{{ compactMoney(sim.monte_carlo.ending_assets_p10) }} / {{ compactMoney(sim.monte_carlo.ending_assets_p50) }} / {{ compactMoney(sim.monte_carlo.ending_assets_p90) }}</span>
              <span>最大回撤 P10/P50/P90：{{ pct(sim.monte_carlo.max_drawdown_p10) }} / {{ pct(sim.monte_carlo.max_drawdown_p50) }} / {{ pct(sim.monte_carlo.max_drawdown_p90) }}</span>
              <span>相关系数矩阵：{{ sim.monte_carlo.correlation_status }}</span>
            </div>
            <div class="rt-age-dist">
              <span v-for="b in sim.monte_carlo.depletion_age_distribution" :key="b.label">{{ b.label }}：{{ b.count }}</span>
            </div>
            <div v-for="(w, i) in sim.monte_carlo.warnings || []" :key="'mcw' + i" class="rt-muted">{{ w }}</div>
          </NkCard>

          <NkCard v-if="sim.sensitivity?.length" class="rt-card">
            <template #header>敏感性排名（非交易性参数建议）</template>
            <div class="rt-table-wrap">
              <table class="rt-table">
                <thead><tr><th>参数</th><th>变化</th><th class="text-right">缺口影响</th><th class="text-right">达标率变化</th><th>建议</th></tr></thead>
                <tbody>
                  <tr v-for="s in sim.sensitivity" :key="s.parameter">
                    <td>{{ s.label }}</td><td>{{ s.change }}</td>
                    <td class="text-right" :class="Number(s.impact_on_gap) >= 0 ? 'rt-success' : 'rt-danger'">{{ money(s.impact_on_gap) }}</td>
                    <td class="text-right">{{ pct(s.impact_on_funded_ratio) }}</td>
                    <td>{{ s.recommendation }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </NkCard>

          <NkCard class="rt-card">
            <template #header>
              <div class="rt-card-head">
                <span>模拟快照记录（同一输入 hash 可复用；修改输入后旧 run 标记 stale）</span>
                <NkButton size="sm" variant="ghost" :loading="runsLoading" @click="loadRuns">刷新记录</NkButton>
              </div>
            </template>
            <NkEmpty v-if="!runs.length" description="暂无保存的模拟快照；点击“保存为快照”记录当前结果" />
            <table v-else class="rt-table">
              <thead><tr><th>#</th><th>情景</th><th>输入哈希</th><th>状态</th><th>创建时间</th><th></th></tr></thead>
              <tbody>
                <tr v-for="r in runs" :key="r.id">
                  <td>{{ r.id }}</td><td>{{ r.scenario_code }}</td><td>{{ r.input_hash.slice(0, 12) }}</td>
                  <td><NkTag size="sm" :type="r.stale ? 'warning' : 'success'">{{ r.stale ? 'stale' : 'current' }}</NkTag></td>
                  <td>{{ formatTime(r.created_at) }}</td>
                  <td><NkButton size="sm" variant="ghost" @click="openRun(r)">查看摘要</NkButton></td>
                </tr>
              </tbody>
            </table>
            <pre v-if="runDetail" class="rt-json">{{ JSON.stringify(runDetail.result_summary, null, 2) }}</pre>
          </NkCard>

          <NkCard class="rt-card">
            <template #header>方法与假设</template>
            <div v-for="(m, i) in sim.methods || []" :key="i" class="rt-muted">• {{ m }}</div>
            <div class="rt-muted" style="margin-top: 8px">现金流顺序：{{ sim.assumptions.cashflow_order.join(' → ') }}</div>
            <div class="rt-muted">单位：{{ sim.assumptions.units?.amounts }}</div>
          </NkCard>
        </template>
        <NkEmpty v-else description="请先重新计算" />
      </div>
    </template>

    <NkDialog v-model:visible="healthAdoptDialog" title="从个人健康建议采用退休事件" width="760px">
      <div v-if="healthAdoptLoading" class="rt-muted">正在加载健康档案与建议…</div>
      <template v-else>
        <div v-if="healthProfiles.length === 0" class="rt-muted">
          暂无可访问的健康档案，请先前往
          <router-link class="rt-health-link" :to="{ path: '/modules/zzz/wellness', query: { tab: 'profiles' } }">
            个人健康模块
          </router-link>
          创建档案、预算与健康寿命情景。
        </div>
        <template v-else>
          <div class="rt-form-grid">
            <label class="rt-field">
              <span>健康档案</span>
              <select v-model.number="healthAdoptProfileId" class="rt-select" @change="loadHealthSuggestions">
                <option v-for="p in healthProfiles" :key="p.id" :value="p.id">{{ p.name }} (#{{ p.id }})</option>
              </select>
            </label>
          </div>
          <div v-if="healthAdoptSuggestion" class="rt-health-adopt">
            <div class="rt-muted" style="margin: 10px 0 6px">
              来源 {{ healthAdoptSuggestion.source || '-' }} · 质量 {{ healthAdoptSuggestion.data_quality }} ·
              建议起始月 {{ healthAdoptSuggestion.start_month }} · 基准日 {{ healthAdoptSuggestion.as_of }}
            </div>
            <div v-if="healthAdoptSuggestion.health_span_years || healthAdoptSuggestion.care_duration_years" class="rt-muted">
              健康寿命 {{ healthAdoptSuggestion.health_span_years || '-' }} 年 · 照护持续 {{ healthAdoptSuggestion.care_duration_years || '-' }} 年
            </div>
            <div v-if="healthAdoptSuggestion.warnings?.length" class="rt-health-warnings">
              <div v-for="(w, i) in healthAdoptSuggestion.warnings" :key="i">· {{ w }}</div>
            </div>
            <div v-if="!healthAdoptSuggestion.suggested_events?.length" class="rt-muted" style="margin-top: 8px">暂无建议事件</div>
            <template v-else>
              <div class="rt-actions" style="margin: 10px 0 6px">
                <NkButton size="sm" variant="ghost" @click="selectAllHealthEvents">全选未重复</NkButton>
                <NkButton size="sm" variant="ghost" @click="healthAdoptSelected = []">清空选择</NkButton>
              </div>
              <div class="rt-table-wrap">
                <table class="rt-table">
                  <thead>
                    <tr>
                      <th style="width: 34px">选</th>
                      <th>事件类型</th>
                      <th>名称</th>
                      <th>起始月</th>
                      <th class="text-right">金额</th>
                      <th>频率</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(ev, idx) in healthAdoptSuggestion.suggested_events" :key="`${ev.event_type}-${idx}`">
                      <td>
                        <input
                          type="checkbox"
                          :checked="healthAdoptSelected.includes(idx)"
                          :disabled="isHealthEventDuplicate(ev)"
                          @change="toggleHealthAdoptEvent(idx, $event)"
                        />
                      </td>
                      <td><NkTag size="sm" type="info">{{ ev.event_type === 'medical' ? '医疗支出' : ev.event_type === 'long_term_care' ? '长期照护' : ev.event_type }}</NkTag></td>
                      <td>{{ ev.name }}</td>
                      <td>{{ ev.start_date }}</td>
                      <td class="text-right">{{ money(ev.amount) }}</td>
                      <td>{{ ev.frequency }}</td>
                      <td>
                        <NkTag v-if="isHealthEventDuplicate(ev)" size="sm" type="warning">已存在</NkTag>
                        <NkTag v-else size="sm" type="success">可加入</NkTag>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
            <div class="rt-muted" style="margin-top: 8px">{{ healthAdoptSuggestion.note }}</div>
          </div>
          <div v-else class="rt-muted" style="margin-top: 8px">该档案暂无可用健康预算/情景建议。</div>
        </template>
      </template>
      <template #footer>
        <NkButton size="sm" variant="ghost" @click="healthAdoptDialog = false">取消</NkButton>
        <NkButton size="sm" type="primary" :disabled="!healthAdoptSelected.length" @click="adoptHealthEvents">加入事件草稿</NkButton>
      </template>
    </NkDialog>

    <div v-if="simulating" class="rt-calc-hint">正在计算月度多情景与蒙特卡洛（{{ mcPaths }} paths）…</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import { listAssetSubjects } from '@/api/asset'
import {
  listRetirementPlans, createRetirementPlan, getRetirementPlan, updateRetirementPlan, deleteRetirementPlan,
  replaceRetirementStages, replaceRetirementBenefits, replaceRetirementEvents, replaceRetirementAssetLinks,
  replaceRetirementLiabilities, replaceRetirementScenarios, deriveRetirementBaseline, simulateRetirementPlan,
  listRetirementRuns, getRetirementRun, exportRetirementCsv, exportRetirementJson,
} from '@/api/retirement'
import type {
  RetirementPlan, RetirementPlanDetail, RetirementSimulationResult, RetirementBaselineResp,
  RetirementRunView, RetirementMonthPoint, RetirementCreatePlanReq,
} from '@/types/retirement'
import { getWellnessRetirementSuggestions, listWellnessProfiles } from '@/api/wellness'
import type {
  SuggestedCashflowEvent, WellnessProfile, WellnessRetirementSuggestionResp,
} from '@/api/wellness'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const auth = useAuthStore()
const canCreate = computed(() => auth.hasPermission('asset.retirement', 'create'))
const canUpdate = computed(() => auth.hasPermission('asset.retirement', 'update'))
const canDelete = computed(() => auth.hasPermission('asset.retirement', 'delete'))

const tabs = [
  { label: '概览', value: 'overview' },
  { label: '方案与数据源', value: 'plan' },
  { label: '阶段与收支', value: 'stages' },
  { label: '延迟福利', value: 'benefits' },
  { label: '资产与事件', value: 'assets' },
  { label: '情景对比', value: 'scenarios' },
  { label: '风险与记录', value: 'risk' },
]
function normalizeTab(value?: string) {
  return tabs.some((t) => t.value === value) ? String(value) : 'overview'
}
const assetClasses = [
  { key: 'cash', label: '现金' },
  { key: 'fixed_income', label: '固收' },
  { key: 'equity', label: '权益' },
  { key: 'real_estate', label: '房产' },
  { key: 'other', label: '其他' },
]

const loading = ref(false)
const creating = ref(false)
const saving = ref(false)
const simulating = ref(false)
const exporting = ref(false)
const baselineLoading = ref(false)
const runsLoading = ref(false)
const activeTab = ref(normalizeTab(props.sub))
watch(() => props.sub, (value) => {
  const next = normalizeTab(value)
  if (next !== activeTab.value) activeTab.value = next
})
function setActiveTab(value: string) {
  const next = normalizeTab(value)
  activeTab.value = next
  emit('update:sub', next)
}
const plans = ref<RetirementPlan[]>([])
const subjects = ref<{ id: number; name: string }[]>([])
const selectedId = ref(0)
const detail = ref<RetirementPlanDetail | null>(null)
const sim = ref<RetirementSimulationResult | null>(null)
const baseline = ref<RetirementBaselineResp | null>(null)
const runs = ref<RetirementRunView[]>([])
const runDetail = ref<RetirementRunView | null>(null)
const chartMode = ref<'monthly' | 'yearly'>('monthly')
const mcPaths = ref(10000)
const mcSeed = ref(20261217)

const planForm = reactive<any>({})
const stagesDraft = ref<any[]>([])
const benefitsDraft = ref<any[]>([])
const eventsDraft = ref<any[]>([])
const linksDraft = ref<any[]>([])
const liabilitiesDraft = ref<any[]>([])
const scenariosDraft = ref<any[]>([])

// 个人健康建议采用（显式勾选后仅加入事件草稿，仍需用户点击“保存事件”才写入方案）
const healthAdoptDialog = ref(false)
const healthAdoptLoading = ref(false)
const healthProfiles = ref<WellnessProfile[]>([])
const healthAdoptProfileId = ref<number | null>(null)
const healthAdoptSuggestion = ref<WellnessRetirementSuggestionResp | null>(null)
const healthAdoptSelected = ref<number[]>([])

function num(v: any): number {
  if (v == null || v === '') return 0
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
function money(v: any): string {
  if (v == null || v === '') return '-'
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(num(v))
}
function compactMoney(v: any): string {
  const n = num(v)
  if (Math.abs(n) >= 1e8) return (n / 1e8).toFixed(2) + ' 亿'
  if (Math.abs(n) >= 1e4) return (n / 1e4).toFixed(1) + ' 万'
  return n.toFixed(0)
}
function pct(v: any): string {
  if (v == null || !Number.isFinite(Number(v))) return '-'
  return (Number(v) * 100).toFixed(2) + '%'
}
function formatTime(s?: string): string {
  if (!s) return '-'
  return new Date(s).toLocaleString('zh-CN')
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v))
}
function blankPlanForm() {
  return {
    id: 0, subject_id: null, name: '', description: '',
    base_date: '2026-12-17', birth_date: '1999-09', life_expectancy_age: 90,
    base_currency: 'CNY', target_mode: 'full_fi',
    planned_transition_date: '2032-04', planned_full_retirement_date: '2040-07',
    safe_withdrawal_rate: 0.03, cash_buffer_months: 18, base_inflation_rate: 0.03,
    housing_mode: 'rent', child_plan: 'none', expense_includes_insurance: false,
    mc_success_threshold: 0.9, withdrawal_strategy: 'fixed_real',
    rebalance_strategy: 'annual', rebalance_threshold: 0.05, status: 'active', note: '',
  }
}

function fillPlanForm(p: RetirementPlan) {
  Object.assign(planForm, {
    id: p.id, subject_id: p.subject_id ?? null, name: p.name, description: p.description || '',
    base_date: p.base_date, birth_date: p.birth_date, life_expectancy_age: p.life_expectancy_age,
    base_currency: p.base_currency, target_mode: p.target_mode,
    planned_transition_date: p.planned_transition_date || '', planned_full_retirement_date: p.planned_full_retirement_date || '',
    safe_withdrawal_rate: p.safe_withdrawal_rate, cash_buffer_months: p.cash_buffer_months,
    base_inflation_rate: p.base_inflation_rate, housing_mode: p.housing_mode, child_plan: p.child_plan,
    expense_includes_insurance: p.expense_includes_insurance, mc_success_threshold: p.mc_success_threshold,
    withdrawal_strategy: p.withdrawal_strategy, rebalance_strategy: p.rebalance_strategy,
    rebalance_threshold: p.rebalance_threshold, status: p.status, note: p.note || '',
  })
}

async function loadPlans(keepSelected = true) {
  loading.value = true
  try {
    const res = await listRetirementPlans()
    plans.value = res.data || []
    if (keepSelected && selectedId.value && plans.value.some((p) => p.id === selectedId.value)) {
      await onSelectPlan()
    } else if (plans.value.length) {
      selectedId.value = plans.value[0].id
      await onSelectPlan()
    } else {
      selectedId.value = 0
      detail.value = null
      sim.value = null
      Object.assign(planForm, blankPlanForm())
    }
  } catch (e: any) {
    NKMessage.error(e?.message || '加载退休方案失败')
  } finally {
    loading.value = false
  }
}

async function loadSubjects() {
  try {
    const res = await listAssetSubjects()
    subjects.value = (res.data || []).map((s: any) => ({ id: s.id, name: s.name }))
  } catch {
    subjects.value = []
  }
}

function syncDrafts(d: RetirementPlanDetail) {
  stagesDraft.value = clone(d.stages || [])
  benefitsDraft.value = clone(d.benefits || [])
  eventsDraft.value = clone(d.events || [])
  linksDraft.value = clone(d.asset_links || [])
  liabilitiesDraft.value = clone(d.liabilities || [])
  scenariosDraft.value = clone(d.scenarios || []).map((sc: any) => ({
    ...sc,
    inflation_rate: sc.inflation_rate ?? '',
    shock_at_retirement_month: sc.shock_at_retirement_month ?? '',
    return_assumptions: { ...(sc.return_assumptions || {}) },
    overrides: { ...(sc.overrides || {}) },
  }))
}

async function onSelectPlan() {
  if (!selectedId.value) return
  creating.value = false
  loading.value = true
  runDetail.value = null
  baseline.value = null
  try {
    const res = await getRetirementPlan(selectedId.value)
    detail.value = res.data
    fillPlanForm(res.data)
    syncDrafts(res.data)
    await runSimulate(false, true)
    void loadRuns()
  } catch (e: any) {
    NKMessage.error(e?.message || '加载方案失败')
  } finally {
    loading.value = false
  }
}

function beginCreatePlan() {
  creating.value = true
  selectedId.value = 0
  detail.value = null
  sim.value = null
  baseline.value = null
  runDetail.value = null
  setActiveTab('plan')
}

function openBlankPlan() {
  beginCreatePlan()
  Object.assign(planForm, blankPlanForm())
  planForm.name = '退休规划方案'
  stagesDraft.value = []
  benefitsDraft.value = []
  eventsDraft.value = []
  linksDraft.value = []
  liabilitiesDraft.value = []
  scenariosDraft.value = []
  setActiveTab('plan')
}

function openExamplePlan() {
  beginCreatePlan()
  Object.assign(planForm, blankPlanForm())
  planForm.name = '示例方案（当前用户偏好，可编辑）'
  planForm.description = 'UAT 示例初始值：无子女/长期租房/月支出≤5000含房租/SWR3%/通胀3%/缓冲18个月/压力冲击权益-40%。养老金、企业年金归属与领取、公积金规则均待核实，未硬编码。'
  planForm.expense_includes_insurance = false
  planForm.note = '退休后经济自由时买房作为独立 Goal，不从此方案重复扣减；企业年金/公积金/社保规则待核实。'
  stagesDraft.value = [
    { stage_type: 'current_job', name: '现职', start_date: '2026-12', end_date: '2032-03', monthly_employment_income: '15000', monthly_side_income: '0', monthly_living_expense: '5000', monthly_social_insurance: '0', monthly_other_expense: '0', income_growth_rate: 0, expense_growth_mode: 'inflation', expense_growth_rate: 0, work_required: true, sort_order: 10, note: '示例收入请按实际修改' },
    { stage_type: 'semi_retirement', name: 'WLB / 半退休', start_date: '2032-04', end_date: '2040-06', monthly_employment_income: '0', monthly_side_income: '3000', monthly_living_expense: '5000', monthly_social_insurance: '0', monthly_other_expense: '0', income_growth_rate: 0, expense_growth_mode: 'inflation', expense_growth_rate: 0, work_required: false, sort_order: 20, note: '副业/半退休收入示例' },
    { stage_type: 'full_retirement', name: '完全财务独立', start_date: '2040-07', end_date: '', monthly_employment_income: '0', monthly_side_income: '0', monthly_living_expense: '5000', monthly_social_insurance: '0', monthly_other_expense: '0', income_growth_rate: 0, expense_growth_mode: 'inflation', expense_growth_rate: 0, work_required: false, sort_order: 30, note: 'full_fi 下劳动与副业收入强制按 0' },
  ]
  benefitsDraft.value = []
  eventsDraft.value = []
  linksDraft.value = []
  liabilitiesDraft.value = []
  scenariosDraft.value = []
  setActiveTab('plan')
}

function buildPlanPayload(): RetirementCreatePlanReq {
  const payload: any = {
    name: planForm.name, description: planForm.description,
    subject_id: planForm.subject_id || null,
    base_date: planForm.base_date, birth_date: planForm.birth_date,
    life_expectancy_age: Number(planForm.life_expectancy_age) || 90,
    base_currency: planForm.base_currency || 'CNY', target_mode: planForm.target_mode,
    planned_transition_date: planForm.planned_transition_date || '',
    planned_full_retirement_date: planForm.planned_full_retirement_date || '',
    safe_withdrawal_rate: Number(planForm.safe_withdrawal_rate),
    cash_buffer_months: Number(planForm.cash_buffer_months),
    base_inflation_rate: Number(planForm.base_inflation_rate),
    housing_mode: planForm.housing_mode, child_plan: planForm.child_plan,
    expense_includes_insurance: !!planForm.expense_includes_insurance,
    mc_success_threshold: Number(planForm.mc_success_threshold),
    withdrawal_strategy: planForm.withdrawal_strategy, rebalance_strategy: planForm.rebalance_strategy,
    rebalance_threshold: Number(planForm.rebalance_threshold),
    status: planForm.status || 'active', note: planForm.note || '',
  }
  if (!planForm.id) {
    payload.stages = stagesDraft.value
    payload.benefits = benefitsDraft.value
    payload.events = eventsDraft.value
    payload.asset_links = linksDraft.value
    payload.liabilities = liabilitiesDraft.value
    payload.scenarios = scenariosDraft.value.length ? scenariosDraft.value : undefined
  }
  return payload
}

async function savePlan(reloadSim = true) {
  if (!planForm.name) { NKMessage.warning('请填写方案名称'); return }
  saving.value = true
  try {
    if (planForm.id) {
      const res = await updateRetirementPlan(planForm.id, buildPlanPayload())
      detail.value = res.data
      fillPlanForm(res.data)
      syncDraftsKeepDrafts(res.data)
      NKMessage.success('方案参数已保存')
    } else {
      const res = await createRetirementPlan(buildPlanPayload())
      creating.value = false
      detail.value = res.data
      selectedId.value = res.data.id
      fillPlanForm(res.data)
      syncDrafts(res.data)
      NKMessage.success('方案已创建')
      await loadPlans(true)
    }
    if (reloadSim && selectedId.value) await runSimulate(false, true)
  } catch (e: any) {
    NKMessage.error(e?.message || '保存方案失败')
  } finally {
    saving.value = false
  }
}

// 更新方案参数时保留用户未保存的子资源草稿，避免刷新覆盖
function syncDraftsKeepDrafts(d: RetirementPlanDetail) {
  if (!stagesDraft.value.length && d.stages?.length) stagesDraft.value = clone(d.stages)
  if (!scenariosDraft.value.length && d.scenarios?.length) scenariosDraft.value = clone(d.scenarios).map((sc: any) => ({ ...sc, return_assumptions: { ...(sc.return_assumptions || {}) }, overrides: { ...(sc.overrides || {}) } }))
}

async function removeCurrentPlan() {
  if (!selectedId.value) return
  if (!confirm(`确认删除退休方案「${detail.value?.name || ''}」？`)) return
  saving.value = true
  try {
    await deleteRetirementPlan(selectedId.value)
    NKMessage.success('已删除')
    selectedId.value = 0
    detail.value = null
    sim.value = null
    await loadPlans(false)
  } catch (e: any) {
    NKMessage.error(e?.message || '删除失败')
  } finally {
    saving.value = false
  }
}

function normalizeMoneyDraft(items: any[], keys: string[]) {
  return items.map((it) => {
    const cp = { ...it }
    for (const k of keys) {
      if (cp[k] != null) cp[k] = String(cp[k])
    }
    for (const k of ['override_value', 'linked_goal_id', 'shock_at_retirement_month', 'inflation_rate']) {
      if (cp[k] === '' || cp[k] == null) {
        if (k in cp) cp[k] = null
      }
    }
    return cp
  })
}

async function saveStages() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await replaceRetirementStages(detail.value.id, normalizeMoneyDraft(stagesDraft.value, ['monthly_employment_income', 'monthly_side_income', 'monthly_living_expense', 'monthly_social_insurance', 'monthly_other_expense']))
    detail.value = res.data
    syncDrafts(res.data)
    NKMessage.success('阶段已保存')
    await runSimulate(false, true)
  } catch (e: any) { NKMessage.error(e?.message || '保存阶段失败') } finally { saving.value = false }
}

async function saveBenefits() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await replaceRetirementBenefits(detail.value.id, normalizeMoneyDraft(benefitsDraft.value, ['current_balance', 'monthly_contribution', 'employer_contribution', 'payout_amount']))
    detail.value = res.data
    syncDrafts(res.data)
    NKMessage.success('延迟福利已保存')
    await runSimulate(false, true)
  } catch (e: any) { NKMessage.error(e?.message || '保存福利失败') } finally { saving.value = false }
}

async function saveEvents() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await replaceRetirementEvents(detail.value.id, normalizeMoneyDraft(eventsDraft.value, ['amount']))
    detail.value = res.data
    syncDrafts(res.data)
    NKMessage.success('事件已保存')
    await runSimulate(false, true)
  } catch (e: any) { NKMessage.error(e?.message || '保存事件失败') } finally { saving.value = false }
}

async function saveLinks() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await replaceRetirementAssetLinks(detail.value.id, normalizeMoneyDraft(linksDraft.value, ['override_value']))
    detail.value = res.data
    syncDrafts(res.data)
    NKMessage.success('资产关联已保存')
    await runSimulate(false, true)
  } catch (e: any) { NKMessage.error(e?.message || '保存资产关联失败') } finally { saving.value = false }
}

async function saveLiabilities() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await replaceRetirementLiabilities(detail.value.id, normalizeMoneyDraft(liabilitiesDraft.value, ['balance', 'monthly_payment']))
    detail.value = res.data
    syncDrafts(res.data)
    NKMessage.success('负债已保存')
    await runSimulate(false, true)
  } catch (e: any) { NKMessage.error(e?.message || '保存负债失败') } finally { saving.value = false }
}

async function saveScenarios() {
  if (!detail.value) return
  saving.value = true
  try {
    const items = scenariosDraft.value.map((sc: any) => ({
      ...sc,
      inflation_rate: sc.inflation_rate === '' || sc.inflation_rate == null ? null : Number(sc.inflation_rate),
      shock_at_retirement_month: sc.shock_at_retirement_month === '' || sc.shock_at_retirement_month == null ? null : Number(sc.shock_at_retirement_month),
      income_haircut: Number(sc.income_haircut) || 0,
      expense_multiplier: Number(sc.expense_multiplier) || 1,
      market_shock_percent: Number(sc.market_shock_percent) || 0,
      recovery_years: Number(sc.recovery_years) || 0,
      return_assumptions: Object.fromEntries(Object.entries(sc.return_assumptions || {}).map(([k, v]) => [k, Number(v) || 0])),
    }))
    const res = await replaceRetirementScenarios(detail.value.id, items)
    detail.value = res.data
    syncDrafts(res.data)
    NKMessage.success('情景已保存')
    await runSimulate(false, true)
  } catch (e: any) { NKMessage.error(e?.message || '保存情景失败') } finally { saving.value = false }
}

function addStage() {
  const today = planForm.base_date || '2026-01-01'
  stagesDraft.value.push({
    stage_type: 'current_job', name: '新阶段', start_date: today.slice(0, 7), end_date: '',
    monthly_employment_income: '0', monthly_side_income: '0', monthly_living_expense: '0',
    monthly_social_insurance: '0', monthly_other_expense: '0', income_growth_rate: 0,
    expense_growth_mode: 'inflation', expense_growth_rate: 0, work_required: true, sort_order: (stagesDraft.value.length + 1) * 10, note: '',
  })
}
function addBenefit() {
  benefitsDraft.value.push({
    benefit_type: 'state_pension', name: '新延迟福利', current_balance: '0', monthly_contribution: '0',
    employer_contribution: '0', vesting_date: '', vesting_percent: 1, available_date: '',
    available_age: 60, payout_mode: 'monthly', payout_amount: '0', growth_rate: 0,
    indexation_rate: 0, tax_rate: 0, include_in_fi_principal: false, source: 'manual',
    source_ref: '', verified_at: '', data_quality: 'unverified', note: '',
  })
}
function addEvent() {
  eventsDraft.value.push({
    event_type: 'other', name: '新事件', direction: 'expense', frequency: 'once',
    start_date: (planForm.base_date || '2026-01-01').slice(0, 7), end_date: '', amount: '0',
    growth_rate: 0, essential: false, funding_source: 'cashflow', linked_goal_id: null, note: '',
  })
}

function isHealthEventDuplicate(ev: SuggestedCashflowEvent): boolean {
  return eventsDraft.value.some((cur) => {
    return cur.event_type === ev.event_type &&
      String(cur.name || '') === String(ev.name || '') &&
      String(cur.start_date || '') === String(ev.start_date || '') &&
      Math.abs(num(cur.amount) - num(ev.amount)) < 0.0001
  })
}

async function openHealthAdopt() {
  healthAdoptDialog.value = true
  healthAdoptLoading.value = true
  healthAdoptSuggestion.value = null
  healthAdoptSelected.value = []
  try {
    const res = await listWellnessProfiles({ page: 1, page_size: 100 })
    healthProfiles.value = res.data?.items || []
    const preferred = healthProfiles.value.find((p) => p.subject_id && p.subject_id === planForm.subject_id) || healthProfiles.value[0]
    healthAdoptProfileId.value = preferred?.id ?? null
    if (healthAdoptProfileId.value) {
      await loadHealthSuggestions()
    }
  } catch (e: any) {
    NKMessage.error(e?.message || '加载健康档案失败')
  } finally {
    healthAdoptLoading.value = false
  }
}

async function loadHealthSuggestions() {
  healthAdoptSelected.value = []
  healthAdoptSuggestion.value = null
  if (!healthAdoptProfileId.value) return
  healthAdoptLoading.value = true
  try {
    const startMonth = String(planForm.base_date || '').slice(0, 7) || undefined
    const res = await getWellnessRetirementSuggestions(healthAdoptProfileId.value, startMonth)
    healthAdoptSuggestion.value = res.data || null
  } catch (e: any) {
    NKMessage.error(e?.message || '加载健康建议失败')
  } finally {
    healthAdoptLoading.value = false
  }
}

function toggleHealthAdoptEvent(idx: number, event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  if (checked) {
    if (!healthAdoptSelected.value.includes(idx)) healthAdoptSelected.value.push(idx)
  } else {
    healthAdoptSelected.value = healthAdoptSelected.value.filter((v) => v !== idx)
  }
}

function selectAllHealthEvents() {
  const events = healthAdoptSuggestion.value?.suggested_events || []
  healthAdoptSelected.value = events
    .map((ev, idx) => (isHealthEventDuplicate(ev) ? -1 : idx))
    .filter((idx) => idx >= 0)
}

function adoptHealthEvents() {
  const events = healthAdoptSuggestion.value?.suggested_events || []
  let added = 0
  let skipped = 0
  for (const idx of healthAdoptSelected.value) {
    const ev = events[idx]
    if (!ev) continue
    if (isHealthEventDuplicate(ev)) {
      skipped++
      continue
    }
    eventsDraft.value.push({
      event_type: ev.event_type || 'other',
      name: ev.name || ev.event_type || '健康建议事件',
      direction: ev.direction || 'expense',
      frequency: ev.frequency || 'monthly',
      start_date: ev.start_date || '',
      end_date: ev.end_date || '',
      amount: String(ev.amount ?? '0'),
      growth_rate: Number(ev.growth_rate || 0),
      essential: !!ev.essential,
      funding_source: ev.funding_source || 'cashflow',
      linked_goal_id: ev.linked_goal_id ?? null,
      note: ev.note || '',
    })
    added++
  }
  healthAdoptDialog.value = false
  healthAdoptSelected.value = []
  if (added > 0) {
    NKMessage.success(`已加入 ${added} 条健康建议事件到草稿${skipped ? `（跳过 ${skipped} 条重复）` : ''}；请点击“保存事件”写入退休方案`)
  } else {
    NKMessage.info('未加入新事件，所选事件已存在或为空')
  }
}
function addLink() {
  linksDraft.value.push({
    account_kind: 'manual', account_id: '', share_percent: 1, liquidity_class: 'liquid',
    include_in_retirement_principal: true, asset_class: 'cash', override_value: '0', currency: 'CNY', note: '',
  })
}
function addLiability() {
  liabilitiesDraft.value.push({ name: '负债', balance: '0', monthly_payment: '0', interest_rate: 0, end_date: '', note: '' })
}

async function deriveBaseline(months: number) {
  if (!selectedId.value) return
  baselineLoading.value = true
  try {
    const res = await deriveRetirementBaseline(selectedId.value, months)
    baseline.value = res.data
  } catch (e: any) { NKMessage.error(e?.message || '派生基线失败') } finally { baselineLoading.value = false }
}

async function applySuggestedExpense() {
  if (!detail.value || !baseline.value?.suggested_expense) return
  const ev = clone(baseline.value.suggested_expense)
  ev.amount = String(ev.amount)
  eventsDraft.value = [...eventsDraft.value, ev]
  await saveEvents()
}

async function applySuggestedLinks() {
  if (!detail.value || !baseline.value?.suggested_asset_links?.length) return
  linksDraft.value = clone(baseline.value.suggested_asset_links)
  await saveLinks()
}

async function runSimulate(saveRun = false, silent = false) {
  if (!selectedId.value) return
  simulating.value = true
  try {
    const res = await simulateRetirementPlan(selectedId.value, {
      include_curve: true, include_monte_carlo: true, include_sensitivity: true, save_run: saveRun,
      monte_carlo: { enabled: true, paths: mcPaths.value, seed: mcSeed.value },
    })
    const data: any = res.data
    const result: RetirementSimulationResult = data?.result || data
    sim.value = result
    if (saveRun) {
      NKMessage.success('已保存模拟快照')
      void loadRuns()
    } else if (!silent) {
      NKMessage.success('模拟完成')
    }
  } catch (e: any) {
    if (!silent) NKMessage.error(e?.message || '模拟失败')
  } finally {
    simulating.value = false
  }
}

async function loadRuns() {
  if (!selectedId.value) return
  runsLoading.value = true
  try {
    const res = await listRetirementRuns(selectedId.value, 20)
    runs.value = res.data || []
  } catch { runs.value = [] } finally { runsLoading.value = false }
}

async function openRun(r: RetirementRunView) {
  try {
    const res = await getRetirementRun(r.plan_id, r.id)
    runDetail.value = res.data
  } catch (e: any) { NKMessage.error(e?.message || '加载快照失败') }
}

async function downloadCsv() {
  if (!selectedId.value) return
  exporting.value = true
  try {
    const blob = await exportRetirementCsv(selectedId.value)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `retirement-${selectedId.value}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  } catch (e: any) { NKMessage.error(e?.message || '导出 CSV 失败') } finally { exporting.value = false }
}

async function downloadJson() {
  if (!selectedId.value) return
  exporting.value = true
  try {
    const res = await exportRetirementJson(selectedId.value)
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `retirement-${selectedId.value}-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  } catch (e: any) { NKMessage.error(e?.message || '导出 JSON 失败') } finally { exporting.value = false }
}

function shockClassesText(sc: any): string {
  const raw = sc?.overrides?.shock_asset_classes
  if (Array.isArray(raw)) return raw.join(',')
  return 'equity'
}
function setShockClasses(sc: any, text: string) {
  if (!sc.overrides) sc.overrides = {}
  sc.overrides.shock_asset_classes = text.split(',').map((s) => s.trim()).filter(Boolean)
}

const chartPoints = computed<RetirementMonthPoint[]>(() => {
  const curve = sim.value?.monthly_curve || []
  if (chartMode.value === 'monthly') return curve
  const byYear = new Map<number, RetirementMonthPoint>()
  for (const pt of curve) byYear.set(pt.year, pt)
  return Array.from(byYear.values())
})

const chartPaths = computed(() => {
  const pts = chartPoints.value
  if (!pts.length) return { liquidNominal: '', liquidReal: '', fiTarget: '', locked: '' }
  const values: number[] = []
  for (const p of pts) {
    values.push(num(p.liquid_assets), num(p.liquid_assets_real), num(p.fi_target), num(p.locked_assets))
  }
  const max = Math.max(...values, 1)
  const w = 780, h = 240, pad = 10
  const build = (getter: (p: RetirementMonthPoint) => number) =>
    pts.map((p, i) => {
      const x = pad + (i / Math.max(1, pts.length - 1)) * w
      const y = h - pad - (Math.max(0, getter(p)) / max) * (h - pad * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    }).join(' ')
  return {
    liquidNominal: build((p) => num(p.liquid_assets)),
    liquidReal: build((p) => num(p.liquid_assets_real)),
    fiTarget: build((p) => num(p.fi_target)),
    locked: build((p) => num(p.locked_assets)),
  }
})

onMounted(async () => {
  void loadSubjects()
  await loadPlans(false)
})
</script>

<style lang="scss" scoped>
.rt-page { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.rt-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.rt-header-actions { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.rt-title { margin: 0; font-size: 20px; font-weight: 600; color: var(--nk-color-neutral-900, #171717); }
.rt-subtitle { margin-top: 4px; font-size: 12px; color: var(--nk-color-neutral-500, #737373); }
.rt-meta-line { display: flex; gap: 8px 14px; align-items: center; flex-wrap: wrap; font-size: 12px; color: var(--nk-color-neutral-500, #737373); }
.rt-tabs { display: flex; gap: 4px; padding: 4px; border: 1px solid var(--nk-color-neutral-200, #e5e7eb); border-radius: 10px; background: var(--nk-color-neutral-50, #fafafa); overflow-x: auto; }
.rt-tab { border: 0; background: transparent; padding: 7px 12px; border-radius: 7px; font-size: 13px; color: var(--nk-color-neutral-600, #525252); cursor: pointer; white-space: nowrap; }
.rt-tab--active { background: var(--nk-color-neutral-0, #fff); color: var(--nk-color-primary-600, #2563eb); font-weight: 600; box-shadow: 0 2px 8px rgba(15, 23, 42, .08); }
.rt-tab-body { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.rt-sim { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.rt-status-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.rt-status-card { padding: 14px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.rt-status-label { font-size: 12px; color: var(--nk-color-neutral-500, #737373); }
.rt-status-date { font-size: 20px; font-weight: 700; color: var(--nk-color-neutral-900, #171717); }
.rt-status-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.rt-muted { font-size: 12px; color: var(--nk-color-neutral-500, #737373); line-height: 1.5; word-break: break-word; }
.rt-health-link { color: var(--nk-color-primary-600, #1677ff); text-decoration: underline; }
.rt-health-warnings { margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: #fff7e6; color: #8a5a00; font-size: 12px; line-height: 1.6; }
.rt-health-adopt .rt-table-wrap { max-height: 320px; overflow: auto; }
.rt-metric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
.rt-metric { padding: 12px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.rt-metric span { font-size: 12px; color: var(--nk-color-neutral-500, #737373); }
.rt-metric strong { font-size: 18px; color: var(--nk-color-neutral-900, #171717); word-break: break-word; }
.rt-metric em { font-style: normal; font-size: 11px; color: var(--nk-color-neutral-400, #a3a3a3); }
.rt-card { padding: 14px; min-width: 0; }
.rt-card-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.rt-toggle { display: flex; gap: 2px; }
.rt-mini { border: 1px solid var(--nk-color-neutral-200, #e5e7eb); background: transparent; padding: 2px 8px; font-size: 12px; border-radius: 6px; cursor: pointer; color: var(--nk-color-neutral-600, #525252); }
.rt-mini--active { background: var(--nk-color-primary-500, #1677ff); border-color: transparent; color: #fff; }
.rt-legend { display: flex; gap: 12px; flex-wrap: wrap; font-size: 12px; color: var(--nk-color-neutral-500, #737373); margin-bottom: 6px; }
.rt-line { display: inline-block; width: 16px; height: 2px; vertical-align: middle; margin-right: 4px; }
.rt-line--nominal { background: #1677ff; }
.rt-line--real { background: #10b981; }
.rt-line--target { background: #f59e0b; }
.rt-line--locked { background: #8b5cf6; }
.rt-chart { width: 100%; height: 240px; background: var(--nk-color-neutral-50, #fafafa); border-radius: 8px; }
.rt-chart-footer { display: flex; justify-content: space-between; font-size: 11px; color: var(--nk-color-neutral-400, #a3a3a3); margin-top: 4px; }
.rt-gate { padding: 10px 12px; border-radius: 8px; margin-bottom: 10px; font-size: 13px; font-weight: 600; }
.rt-gate--pass { background: rgba(34, 197, 94, .1); color: #15803d; }
.rt-gate--fail { background: rgba(239, 68, 68, .1); color: #b91c1c; }
.rt-check-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 8px; }
.rt-check { border: 1px solid var(--nk-color-neutral-200, #e5e7eb); border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; gap: 4px; }
.rt-check--fail { border-color: rgba(239, 68, 68, .4); background: rgba(239, 68, 68, .04); }
.rt-check-title { display: flex; gap: 6px; align-items: center; font-size: 13px; font-weight: 600; }
.rt-check-msg { font-size: 12px; color: var(--nk-color-neutral-600, #525252); }
.rt-alert { display: flex; gap: 8px; align-items: flex-start; padding: 8px 10px; border-radius: 8px; font-size: 12px; line-height: 1.5; margin-bottom: 6px; }
.rt-alert--critical, .rt-alert--danger { background: rgba(239, 68, 68, .07); color: #b91c1c; }
.rt-alert--warning { background: rgba(245, 158, 11, .08); color: #92400e; }
.rt-alert--info { background: rgba(59, 130, 246, .08); color: #1d4ed8; }
.rt-danger { color: #dc2626 !important; }
.rt-success { color: #16a34a !important; }
.rt-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-top: 8px; }
.rt-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--nk-color-neutral-500, #737373); min-width: 0; }
.rt-input, .rt-select { width: 100%; box-sizing: border-box; height: 32px; border: 1px solid var(--nk-color-neutral-200, #e5e7eb); border-radius: 6px; padding: 0 8px; font-size: 13px; background: var(--nk-color-neutral-0, #fff); color: var(--nk-color-neutral-800, #262626); }
.rt-input:disabled, .rt-select:disabled { background: var(--nk-color-neutral-50, #fafafa); color: var(--nk-color-neutral-400, #a3a3a3); }
.rt-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
.rt-item-card { border: 1px solid var(--nk-color-neutral-200, #e5e7eb); border-radius: 10px; padding: 10px; margin-top: 10px; background: color-mix(in srgb, var(--nk-color-neutral-50, #fafafa) 50%, transparent); }
.rt-item-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.rt-table-wrap { overflow-x: auto; }
.rt-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.rt-table th, .rt-table td { padding: 6px 8px; border-bottom: 1px solid var(--nk-color-neutral-200, #e5e7eb); text-align: left; white-space: nowrap; }
.rt-table th { background: var(--nk-color-neutral-50, #fafafa); color: var(--nk-color-neutral-600, #525252); }
.rt-table .text-right { text-align: right; }
.rt-baseline { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; }
.rt-source-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 8px; }
.rt-source { border: 1px solid var(--nk-color-neutral-200, #e5e7eb); border-radius: 8px; padding: 8px; font-size: 12px; }
.rt-source-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 4px; }
.rt-kv { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; color: var(--nk-color-neutral-500, #737373); }
.rt-baseline-block { border-top: 1px dashed var(--nk-color-neutral-200, #e5e7eb); padding-top: 8px; }
.rt-section-title { font-size: 13px; font-weight: 600; color: var(--nk-color-neutral-800, #262626); margin-bottom: 6px; }
.rt-inline-stats { display: flex; gap: 6px 14px; flex-wrap: wrap; font-size: 12px; color: var(--nk-color-neutral-600, #525252); }
.rt-suggest { display: flex; justify-content: space-between; gap: 8px; align-items: center; flex-wrap: wrap; padding: 8px; border-radius: 8px; background: rgba(59, 130, 246, .06); font-size: 12px; margin: 6px 0; }
.rt-cat-list, .rt-age-dist { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.rt-pill { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: var(--nk-color-neutral-100, #f5f5f5); color: var(--nk-color-neutral-600, #525252); }
.rt-json { max-height: 320px; overflow: auto; background: var(--nk-color-neutral-50, #fafafa); padding: 10px; border-radius: 8px; font-size: 11px; margin-top: 8px; }
.rt-calc-hint { position: fixed; right: 20px; bottom: 20px; background: var(--nk-color-neutral-900, #171717); color: #fff; padding: 8px 12px; border-radius: 8px; font-size: 12px; z-index: 20; }
@media (max-width: 900px) {
  .rt-status-grid { grid-template-columns: 1fr; }
  .rt-header-actions { width: 100%; }
}
@media (max-width: 480px) {
  .rt-card { padding: 10px; }
  .rt-form-grid { grid-template-columns: 1fr; }
  .rt-chart { height: 180px; }
}
</style>
