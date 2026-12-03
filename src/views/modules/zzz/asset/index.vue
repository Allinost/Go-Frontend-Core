<template>
  <div class="asset-page">
    <div class="asset-header">
      <div>
        <h2 class="asset-title">资产管理</h2>
        <div class="asset-subtitle">账户 · 储值续费 · 收支账单 · 资产统计 · 提前退休</div>
      </div>
      <div class="asset-actions">
        <NkButton size="sm" variant="ghost" :loading="loading" @click="loadAll">刷新</NkButton>
        <NkButton size="sm" variant="ghost" :loading="fxSyncing" @click="syncFx">同步汇率</NkButton>
        <NkButton size="sm" @click="snapshot">生成快照</NkButton>
      </div>
    </div>

    <div class="asset-stats">
      <NkCard class="asset-stat">
        <div class="asset-stat__label">总资产</div>
        <div class="asset-stat__value">{{ money(overview?.total_assets) }}</div>
      </NkCard>
      <NkCard class="asset-stat">
        <div class="asset-stat__label">总负债</div>
        <div class="asset-stat__value asset-stat__value--danger">{{ money(overview?.total_liabilities) }}</div>
      </NkCard>
      <NkCard class="asset-stat">
        <div class="asset-stat__label">净资产</div>
        <div class="asset-stat__value asset-stat__value--primary">{{ money(overview?.net_worth) }}</div>
      </NkCard>
      <NkCard class="asset-stat">
        <div class="asset-stat__label">账户 / 条目</div>
        <div class="asset-stat__value">{{ accounts.length }} / {{ items.length }}</div>
      </NkCard>
    </div>

    <NkTabs v-model="activeTab" :items="tabs" />

    <NkLoading v-if="loading" />

    <template v-else>
      <!-- 总览 -->
      <div v-if="activeTab === 'overview'" class="asset-grid">
        <NkCard class="asset-card">
          <div class="asset-card__title">流动性</div>
          <div class="asset-donut-wrap">
            <div class="asset-donut" :style="{ background: liquidityDonut }">
              <div class="asset-donut__hole">
                <span>净资产</span>
                <strong>{{ money(overview?.net_worth) }}</strong>
              </div>
            </div>
            <div class="asset-donut__legend">
              <div v-for="row in overview?.by_liquidity || []" :key="row.class" class="asset-legend-row">
                <i :style="{ background: liquidityColor(row.class) }" />
                <span>{{ liquidityLabel(row.class) }}</span>
                <strong>{{ money(row.amount) }}</strong>
              </div>
            </div>
          </div>
        </NkCard>

        <NkCard class="asset-card">
          <div class="asset-card__title">账户类型</div>
          <div class="asset-stack">
            <span
              v-for="row in accountStack"
              :key="row.key"
              :style="{ width: row.percent + '%', background: row.color }"
              :title="`${row.name} ${money(row.amount)}`"
            />
          </div>
          <div class="asset-stack__legend">
            <div v-for="row in accountStack" :key="row.key" class="asset-legend-row">
              <i :style="{ background: row.color }" />
              <span>{{ row.name }}</span>
              <strong>{{ money(row.amount) }}</strong>
            </div>
          </div>
          <div v-for="row in overview?.by_account_type || []" :key="row.key" class="asset-bar-row">
            <span class="asset-bar-row__label">{{ row.name || row.key }}</span>
            <div class="asset-bar"><span :style="{ width: barWidth(row.amount, overview?.total_assets || 0) }" /></div>
            <span class="asset-bar-row__value">{{ money(row.amount) }}</span>
          </div>
        </NkCard>

        <NkCard class="asset-card">
          <div class="asset-card__title">币种</div>
          <div v-for="row in overview?.by_currency || []" :key="row.currency" class="asset-currency-row">
            <span>{{ row.currency }}</span>
            <span>{{ money(row.amount) }} → {{ money(row.in_cny) }} CNY</span>
          </div>
          <div v-if="overview?.missing_fx?.length" class="asset-warn">缺少汇率：{{ overview?.missing_fx?.join('、') }}</div>
        </NkCard>

        <NkCard class="asset-card asset-card--wide">
          <div class="asset-card__title">ia 对账</div>
          <div v-if="!reconciliation?.linked_count" class="asset-muted">暂无关联 ia 的账户</div>
          <template v-else>
            <div class="asset-bill-stats">
              <div><span>已关联</span><strong>{{ reconciliation.linked_count }}</strong></div>
              <div><span>一致</span><strong>{{ reconciliation.matched_count }}</strong></div>
              <div><span>差异</span><strong :class="reconciliation.diff_count ? 'asset-danger' : ''">{{ reconciliation.diff_count }}</strong></div>
              <div><span>缺失</span><strong>{{ reconciliation.missing_count }}</strong></div>
            </div>
            <div class="asset-table-wrap">
              <table class="asset-table">
                <thead><tr><th>资产账户</th><th>ia 账户</th><th>资产余额</th><th>ia 市值</th><th>差异</th><th>状态</th></tr></thead>
                <tbody>
                  <tr v-for="r in reconciliation.items" :key="r.asset_account_id">
                    <td>{{ r.asset_name }}</td>
                    <td>{{ r.ia_account_name || r.ia_account_id }}</td>
                    <td>{{ money(r.asset_balance) }}</td>
                    <td>{{ money(r.ia_value) }}</td>
                    <td :class="r.status === 'diff' ? 'asset-danger' : ''">{{ money(r.difference) }}</td>
                    <td><NkTag size="sm" :type="r.status === 'ok' ? 'success' : r.status === 'diff' ? 'danger' : 'neutral'">{{ r.status }}</NkTag></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </NkCard>

        <NkCard class="asset-card asset-card--wide">
          <div class="asset-card__title asset-card__title--row">
            <span>近 12 个月趋势</span>
            <NkButton v-if="trend?.points?.length" size="sm" variant="ghost" @click="exportTrendChart">导出 SVG</NkButton>
          </div>
          <div class="asset-trend">
            <div v-for="p in trend?.points || []" :key="p.period" class="asset-trend__item">
              <div class="asset-trend__bars">
                <span class="asset-trend__bar asset-trend__bar--asset" :style="{ height: trendHeight(p.net_worth) }" :title="`净资产 ${money(p.net_worth)}`" />
                <span class="asset-trend__bar asset-trend__bar--expense" :style="{ height: trendHeight(p.expense) }" :title="`支出 ${money(p.expense)}`" />
              </div>
              <div class="asset-trend__label">{{ p.period.slice(5) }}</div>
            </div>
          </div>
          <div class="asset-legend"><span class="asset-legend__asset" /> 净资产 <span class="asset-legend__expense" /> 支出</div>
        </NkCard>
      </div>

      <!-- 财务主体 -->
      <div v-else-if="activeTab === 'subjects'">
        <div class="asset-toolbar">
          <span class="asset-muted">个人 / 家庭 / 组织主体树</span>
          <div class="asset-toolbar__spacer" />
          <NkButton size="sm" type="primary" @click="openSubject()">新建主体</NkButton>
        </div>
        <NkCard>
          <div class="asset-table-wrap">
            <table class="asset-table">
              <thead><tr><th>名称</th><th>类型</th><th>父主体</th><th>币种</th><th>计入统计</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="s in subjects" :key="s.id">
                  <td>{{ s.name }}<div class="asset-muted">#{{ s.id }}</div></td>
                  <td><NkTag size="sm">{{ subjectTypeLabel(s.subject_type) }}</NkTag></td>
                  <td>{{ subjectParentName(s.parent_id) }}</td>
                  <td>{{ s.currency }}</td>
                  <td>{{ s.include_in_stats ? '是' : '否' }}</td>
                  <td>
                    <NkButton size="sm" variant="ghost" @click="openSubject(s)">编辑</NkButton>
                    <NkButton size="sm" variant="ghost" @click="openMembers(s)">成员</NkButton>
                    <NkButton size="sm" variant="ghost" type="danger" @click="removeSubject(s)">删除</NkButton>
                  </td>
                </tr>
                <tr v-if="subjects.length === 0"><td colspan="6" class="asset-empty"><NkEmpty description="暂无主体" /></td></tr>
              </tbody>
            </table>
          </div>
        </NkCard>
      </div>

      <!-- 账户 -->
      <div v-else-if="activeTab === 'accounts'">
        <div class="asset-toolbar">
          <NkInput v-model="accountKeyword" size="sm" placeholder="搜索账户" clearable @keyup.enter="loadAccounts" />
          <NkButton size="sm" @click="loadAccounts">搜索</NkButton>
          <div class="asset-toolbar__spacer" />
          <NkButton size="sm" type="primary" @click="openAccount()">新建账户</NkButton>
        </div>
        <NkCard>
          <div class="asset-table-wrap">
            <table class="asset-table">
              <thead><tr><th>名称</th><th>类型</th><th>ia</th><th>币种</th><th>余额</th><th>计入</th><th>流动性</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="a in accounts" :key="a.id">
                  <td>{{ a.name }}<div class="asset-muted">{{ a.institution }}</div></td>
                  <td><NkTag size="sm">{{ accountTypeLabel(a.account_type) }}</NkTag></td>
                  <td><NkTag v-if="a.ia_account_id" size="sm" type="success">已关联</NkTag><span v-else class="asset-muted">—</span></td>
                  <td>{{ a.currency }}</td>
                  <td>{{ money(a.balance) }}</td>
                  <td>{{ a.include_in_assets ? '是' : '否' }}</td>
                  <td>{{ liquidityLabel(a.liquidity_class) }}</td>
                  <td><NkButton size="sm" variant="ghost" @click="openAccount(a)">编辑</NkButton><NkButton size="sm" variant="ghost" type="danger" @click="removeAccount(a)">删除</NkButton></td>
                </tr>
                <tr v-if="accounts.length === 0"><td colspan="8" class="asset-empty"><NkEmpty description="暂无账户" /></td></tr>
              </tbody>
            </table>
          </div>
        </NkCard>
      </div>

      <!-- 条目 -->
      <div v-else-if="activeTab === 'items'">
        <div class="asset-toolbar">
          <NkInput v-model="itemKeyword" size="sm" placeholder="搜索条目" clearable @keyup.enter="loadItems" />
          <NkButton size="sm" @click="loadItems">搜索</NkButton>
          <div class="asset-toolbar__spacer" />
          <NkButton size="sm" type="primary" @click="openItem()">新建条目</NkButton>
        </div>
        <NkCard>
          <div class="asset-table-wrap">
            <table class="asset-table">
              <thead><tr><th>名称</th><th>类型</th><th>供应商</th><th>金额</th><th>余额</th><th>周期</th><th>下次续费</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="i in items" :key="i.id">
                  <td>{{ i.name }}</td>
                  <td><NkTag size="sm">{{ itemTypeLabel(i.item_type) }}</NkTag></td>
                  <td>{{ i.vendor || '-' }}</td>
                  <td>{{ money(i.amount) }}</td>
                  <td>{{ money(i.balance) }}</td>
                  <td>{{ i.cycle }}</td>
                  <td>{{ i.next_renew_at ? dateOnly(i.next_renew_at) : '-' }}</td>
                  <td><NkButton size="sm" variant="ghost" @click="openItem(i)">编辑</NkButton><NkButton size="sm" variant="ghost" type="danger" @click="removeItem(i)">删除</NkButton></td>
                </tr>
                <tr v-if="items.length === 0"><td colspan="8" class="asset-empty"><NkEmpty description="暂无条目" /></td></tr>
              </tbody>
            </table>
          </div>
        </NkCard>
      </div>

      <!-- 流水 -->
      <div v-else-if="activeTab === 'ledger'">
        <div class="asset-toolbar">
          <NkInput v-model="ledgerMonth" size="sm" placeholder="2026-11" style="width: 120px" @change="loadLedger" />
          <NkButton size="sm" @click="loadLedger">查询</NkButton>
          <NkButton size="sm" variant="ghost" @click="exportLedger">导出 CSV</NkButton>
          <NkTag v-if="ledgerCategoryID" size="sm" type="success">
            分类：{{ categoryName(ledgerCategoryID) }}
            <a class="asset-link" @click="clearLedgerCategory">清除</a>
          </NkTag>
          <div class="asset-toolbar__spacer" />
          <NkButton size="sm" type="primary" @click="openLedger()">记一笔</NkButton>
        </div>
        <NkCard>
          <div class="asset-table-wrap">
            <table class="asset-table">
              <thead><tr><th>时间</th><th>类型</th><th>金额</th><th>分类</th><th>来源</th><th>备注</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="l in ledger" :key="l.id">
                  <td>{{ dateTime(l.occurred_at) }}</td>
                  <td><NkTag size="sm" :type="l.entry_type === 'income' ? 'success' : 'danger'">{{ entryLabel(l.entry_type) }}</NkTag></td>
                  <td>{{ money(l.amount) }}</td>
                  <td>{{ categoryName(l.category_id) }}</td>
                  <td>{{ l.source }}</td>
                  <td>{{ l.note }}</td>
                  <td><NkButton size="sm" variant="ghost" type="danger" @click="removeLedger(l)">删除</NkButton></td>
                </tr>
                <tr v-if="ledger.length === 0"><td colspan="7" class="asset-empty"><NkEmpty description="暂无流水" /></td></tr>
              </tbody>
            </table>
          </div>
          <div class="asset-pagination"><NkPagination v-model="ledgerPage" :total="ledgerTotal" :page-size="20" @change="loadLedger" /></div>
        </NkCard>
      </div>

      <!-- 账单 -->
      <div v-else-if="activeTab === 'bills'" class="asset-grid">
        <NkCard class="asset-card asset-card--wide">
          <div class="asset-card__title">月度账单 {{ bill?.period }}</div>
          <div class="asset-bill-stats">
            <div><span>收入</span><strong>{{ money(bill?.income) }}</strong></div>
            <div><span>支出</span><strong class="asset-danger">{{ money(bill?.expense) }}</strong></div>
            <div><span>结余</span><strong>{{ money(bill?.balance) }}</strong></div>
          </div>
          <div class="asset-bill-grid">
            <div>
              <div class="asset-muted">直接分类</div>
              <div v-for="row in bill?.by_category || []" :key="row.entry_type + row.name" class="asset-list-row asset-list-row--click" @click="drillCategory(row)">
                <span>{{ row.name }}</span><span>{{ money(row.amount) }}</span>
              </div>
            </div>
            <div>
              <div class="asset-muted">父级汇总</div>
              <div v-for="row in bill?.category_rollup || []" :key="row.entry_type + row.name" class="asset-list-row asset-list-row--click" @click="drillCategory(row)">
                <span>{{ row.name }}</span><span>{{ money(row.amount) }}</span>
              </div>
            </div>
          </div>
        </NkCard>
        <NkCard class="asset-card">
          <div class="asset-card__title">来源</div>
          <div v-for="row in bill?.by_source || []" :key="row.entry_type + row.name" class="asset-list-row">
            <span>{{ row.name }}</span><span>{{ money(row.amount) }}</span>
          </div>
        </NkCard>
      </div>

      <!-- 退休 -->
      <div v-else-if="activeTab === 'retirement'" class="asset-grid">
        <NkCard class="asset-card">
          <div class="asset-card__title">退休方案</div>
          <div v-for="p in plans" :key="p.id" class="asset-plan" :class="{ 'asset-plan--active': sim?.plan_id === p.id }" @click="selectPlan(p)">
            <div><strong>{{ p.name }}</strong><div class="asset-muted">{{ p.current_age }} → {{ p.retire_age }} 岁</div></div>
            <div class="asset-plan__right">
              <span class="asset-muted">{{ money(p.net_worth) }}</span>
              <NkButton size="sm" variant="ghost" @click.stop="openPlan(p)">编辑</NkButton>
              <NkButton size="sm" variant="ghost" type="danger" @click.stop="removePlan(p)">删除</NkButton>
            </div>
          </div>
          <NkButton size="sm" style="margin-top: 12px" @click="openPlan()">新建方案</NkButton>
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

      <!-- 复式凭证 -->
      <div v-else-if="activeTab === 'journals'">
        <div class="asset-toolbar">
          <span class="asset-muted">共 {{ journalTotal }} 张凭证</span>
          <NkButton size="sm" variant="ghost" @click="loadJournals">刷新</NkButton>
        </div>
        <div class="asset-table-wrap">
          <table class="asset-table">
            <thead><tr><th>日期</th><th>类型</th><th>摘要</th><th>分录</th><th>来源</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="j in journals" :key="j.id">
                <td>{{ (j.occurred_at || '').slice(0, 10) }}</td>
                <td><NkTag size="sm">{{ journalTypeLabel(j.entry_type) }}</NkTag></td>
                <td>{{ j.note || j.vendor || '-' }}</td>
                <td class="asset-muted">{{ journalPostings(j) }}</td>
                <td>{{ j.source }}</td>
                <td><NkTag size="sm" :type="j.status === 'posted' ? 'success' : 'neutral'">{{ j.status }}</NkTag></td>
                <td><NkButton size="sm" variant="ghost" type="danger" @click="removeJournal(j)">删除</NkButton></td>
              </tr>
            </tbody>
          </table>
          <NkEmpty v-if="!journals.length" description="暂无凭证" />
        </div>
      </div>

      <!-- 回收站 -->
      <div v-else-if="activeTab === 'trash'">
        <div class="asset-toolbar">
          <span class="asset-muted">凭证删除后保留 30 天</span>
          <NkButton size="sm" variant="ghost" @click="purgeTrash">清理过期</NkButton>
        </div>
        <div class="asset-table-wrap">
          <table class="asset-table">
            <thead><tr><th>凭证 ID</th><th>删除人</th><th>原因</th><th>删除时间</th><th>清理时间</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="t in trash" :key="t.id">
                <td>#{{ t.journal_id }}</td>
                <td>{{ t.deleted_by || '-' }}</td>
                <td>{{ t.delete_reason || '-' }}</td>
                <td>{{ (t.deleted_at || '').slice(0, 19).replace('T', ' ') }}</td>
                <td>{{ (t.purge_after || '').slice(0, 10) }}</td>
                <td><NkButton size="sm" variant="ghost" @click="restoreTrash(t)">恢复</NkButton></td>
              </tr>
            </tbody>
          </table>
          <NkEmpty v-if="!trash.length" description="回收站为空" />
        </div>
      </div>
    </template>

    <!-- 账户弹窗 -->
    <NkDialog v-model:visible="accountDialog" :title="accountForm.id ? '编辑账户' : '新建账户'" :width="520">
      <div class="asset-form">
        <NkInput v-model="accountForm.name" placeholder="账户名称" />
        <NkSelect v-model="accountForm.account_type" :options="accountTypeOptions" />
        <NkInput v-model="accountForm.institution" placeholder="机构" />
        <NkSelect v-model="accountForm.currency" :options="currencyOptions" />
        <NkInput v-model.number="accountForm.balance" type="number" placeholder="余额" />
        <NkSelect v-model="accountForm.liquidity_class" :options="liquidityOptions" />
        <NkSelect v-model="accountForm.subject_id" :options="subjectOptions" placeholder="所属财务主体" />
        <NkSelect v-model="accountForm.ownership" :options="ownershipOptions" placeholder="归属类型" />
        <NkSelect v-model="accountForm.share_scope" :options="shareScopeOptions" placeholder="共享范围" />
        <NkSelect v-model="accountForm.linked_account_id" :options="linkedAccountOptions" placeholder="资金链主账户" />
        <NkSelect v-if="accountForm.account_type === 'credit_card'" v-model="accountForm.bill_currency" :options="currencyOptions" placeholder="账单币种" />
        <label class="asset-check"><NkSwitch v-model="accountForm.include_in_stats" size="sm" /> 计入统计</label>
        <NkSelect v-model="accountForm.ia_account_id" :options="iaAccountOptions" placeholder="关联投资分析账户" />
        <div v-if="accountForm.id && accountForm.ia_account_id" class="asset-ia-box">
          <div class="asset-muted">关联 ia 账户估值</div>
          <div v-if="iaValuation && !iaValuation.missing" class="asset-ia-box__values">
            <span>市值 {{ money(iaValuation.total_value) }}</span>
            <span>成本 {{ money(iaValuation.total_cost) }}</span>
            <span>盈亏 {{ money(iaValuation.total_pnl) }}</span>
            <span>持仓 {{ iaValuation.positions }}</span>
          </div>
          <div v-else-if="iaValuation?.missing" class="asset-warn">ia 账户暂无估值数据</div>
          <div class="food-inline">
            <NkButton size="sm" variant="ghost" :loading="iaValuationLoading" @click="loadIAValuation(accountForm.id)">读取 ia 估值</NkButton>
            <NkButton v-if="iaValuation && !iaValuation.missing" size="sm" @click="applyIAValuation">同步到余额</NkButton>
          </div>
        </div>
        <label class="asset-check"><NkSwitch v-model="accountForm.include_in_assets" size="sm" /> 计入资产</label>
        <NkInput v-model="accountForm.note" placeholder="备注" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="saveAccount">保存</NkButton></template>
    </NkDialog>

    <!-- 主体弹窗 -->
    <NkDialog v-model:visible="subjectDialog" :title="subjectForm.id ? '编辑主体' : '新建主体'" :width="480">
      <div class="asset-form">
        <NkInput v-model="subjectForm.name" placeholder="主体名称" />
        <NkSelect v-model="subjectForm.subject_type" :options="subjectTypeOptions" />
        <NkSelect v-model="subjectForm.parent_id" :options="subjectParentOptions" placeholder="父主体" />
        <NkSelect v-model="subjectForm.currency" :options="currencyOptions" />
        <label class="asset-check"><NkSwitch v-model="subjectForm.include_in_stats" size="sm" /> 计入统计</label>
        <NkInput v-model="subjectForm.note" placeholder="备注" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="saveSubject">保存</NkButton></template>
    </NkDialog>

    <!-- 主体成员弹窗 -->
    <NkDialog v-model:visible="memberDialog" :title="`成员 · ${memberSubject?.name || ''}`" :width="520">
      <div class="asset-form">
        <div class="asset-muted">主体有成员后，账户级鉴权自动生效。</div>
        <div class="food-inline">
          <NkInput v-model.number="memberForm.user_id" type="number" placeholder="用户 ID" />
          <NkSelect v-model="memberForm.role" :options="subjectRoleOptions" />
          <NkButton size="sm" @click="saveMember">添加</NkButton>
        </div>
      </div>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>用户 ID</th><th>角色</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="m in members" :key="m.id">
              <td>{{ m.user_id }}</td>
              <td><NkTag size="sm">{{ subjectRoleLabel(m.role) }}</NkTag></td>
              <td><NkButton size="sm" variant="ghost" type="danger" @click="removeMember(m)">移除</NkButton></td>
            </tr>
            <tr v-if="members.length === 0"><td colspan="3" class="asset-empty"><NkEmpty description="暂无成员" /></td></tr>
          </tbody>
        </table>
      </div>
    </NkDialog>

    <!-- 条目弹窗 -->
    <NkDialog v-model:visible="itemDialog" :title="itemForm.id ? '编辑条目' : '新建条目'" :width="520">
      <div class="asset-form">
        <NkInput v-model="itemForm.name" placeholder="条目名称" />
        <NkSelect v-model="itemForm.item_type" :options="itemTypeOptions" />
        <NkInput v-model="itemForm.vendor" placeholder="供应商" />
        <NkInput v-model.number="itemForm.amount" type="number" placeholder="金额" />
        <NkInput v-model.number="itemForm.balance" type="number" placeholder="余额" />
        <NkSelect v-model="itemForm.cycle" :options="cycleOptions" />
        <NkInput v-model="itemForm.next_renew_at" placeholder="下次续费 YYYY-MM-DD" />
        <NkInput v-model="itemForm.note" placeholder="备注" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="saveItem">保存</NkButton></template>
    </NkDialog>

    <!-- 流水弹窗 -->
    <NkDialog v-model:visible="ledgerDialog" title="记一笔" :width="480">
      <div class="asset-form">
        <NkSelect v-model="ledgerForm.entry_type" :options="entryOptions" />
        <NkInput v-model.number="ledgerForm.amount" type="number" placeholder="金额" />
        <NkSelect v-model="ledgerForm.category_id" :options="categoryOptions" clearable placeholder="分类" />
        <NkInput v-model="ledgerForm.occurred_at" placeholder="YYYY-MM-DD HH:mm:ss" />
        <NkInput v-model="ledgerForm.note" placeholder="备注" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="saveLedger">保存</NkButton></template>
    </NkDialog>

    <!-- 退休弹窗 -->
    <NkDialog v-model:visible="planDialog" :title="planForm.id ? '编辑退休方案' : '新建退休方案'" :width="520">
      <div class="asset-form">
        <NkInput v-model="planForm.name" placeholder="方案名称" />
        <NkInput v-model.number="planForm.current_age" type="number" placeholder="当前年龄" />
        <NkInput v-model.number="planForm.retire_age" type="number" placeholder="退休年龄" />
        <NkInput v-model.number="planForm.net_worth" type="number" placeholder="当前净资产" />
        <NkInput v-model.number="planForm.monthly_expense" type="number" placeholder="月支出" />
        <NkInput v-model.number="planForm.monthly_saving" type="number" placeholder="月储蓄" />
        <NkInput v-model.number="planForm.expected_return" type="number" placeholder="预期收益率 0.05" />
        <NkInput v-model.number="planForm.inflation" type="number" placeholder="通胀率 0.03" />
        <NkInput v-model.number="planForm.pension" type="number" placeholder="月养老金" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="savePlan">保存并模拟</NkButton></template>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  addAssetSubjectMember, createAssetAccount, createAssetItem, createAssetLedger, createAssetSubject,
  createRetirementPlan,
  deleteAssetAccount, deleteAssetItem, deleteAssetJournal, deleteAssetLedger, deleteAssetSubject,
  deleteRetirementPlan,
  exportAssetLedger, generateSnapshot, getAssetAccountIAValuation, getAssetOverview,
  getAssetReconciliation, getChartTrend, getMonthlyBill,
  listAssetAccounts, listAssetCategories, listAssetItems, listAssetJournals, listAssetLedger,
  listAssetSubjectMembers, listAssetSubjects, listAssetTrash, listRetirementPlans,
  purgeAssetTrash, removeAssetSubjectMember, restoreAssetJournal,
  simulateRetirementPlan, syncAssetFxRates, updateAssetAccount, updateAssetItem, updateAssetSubject,
  updateRetirementPlan,
} from '@/api/asset'
import { listAccounts as listIAAccounts } from '@/api/ia'
import type {
  AssetAccount, AssetCategory, AssetItem, AssetLedger, AssetOverview, BillSummary, BillCategory,
  AssetIAValuation, AssetJournal, AssetReconciliation, AssetSubject, AssetSubjectMember,
  AssetTrashEntry, ChartTrend, RetirementPlan, RetirementSimulation,
} from '@/types/asset'

const tabs = [
  { label: '总览', value: 'overview' },
  { label: '主体', value: 'subjects' },
  { label: '账户', value: 'accounts' },
  { label: '条目', value: 'items' },
  { label: '流水', value: 'ledger' },
  { label: '凭证', value: 'journals' },
  { label: '账单', value: 'bills' },
  { label: '退休', value: 'retirement' },
  { label: '回收站', value: 'trash' },
]
const activeTab = ref('overview')
const loading = ref(false)
const overview = ref<AssetOverview | null>(null)
const accounts = ref<AssetAccount[]>([])
const items = ref<AssetItem[]>([])
const categories = ref<AssetCategory[]>([])
const subjects = ref<AssetSubject[]>([])
const fxSyncing = ref(false)
const ledger = ref<AssetLedger[]>([])
const ledgerTotal = ref(0)
const journals = ref<AssetJournal[]>([])
const journalTotal = ref(0)
const trash = ref<AssetTrashEntry[]>([])
const ledgerPage = ref(1)
const ledgerMonth = ref(new Date().toISOString().slice(0, 7))
const ledgerCategoryID = ref<number | null>(null)
const accountKeyword = ref('')
const itemKeyword = ref('')
const bill = ref<BillSummary | null>(null)
const trend = ref<ChartTrend | null>(null)
const plans = ref<RetirementPlan[]>([])
const sim = ref<RetirementSimulation | null>(null)

const accountTypeOptions = [
  { label: '银行卡', value: 'bank_card' }, { label: '信用卡', value: 'credit_card' },
  { label: '现金', value: 'cash' }, { label: '投资', value: 'investment' },
  { label: '储值', value: 'stored_value' }, { label: '其他', value: 'other' },
]
const liquidityOptions = [
  { label: '流动性', value: 'liquid' }, { label: '短期活钱', value: 'short_term' },
  { label: '长线投资', value: 'long_term' }, { label: '固定资产', value: 'fixed' },
  { label: '负债', value: 'liability' },
]
const currencyOptions = [{ label: 'CNY', value: 'CNY' }, { label: 'USD', value: 'USD' }]
const ownershipOptions = [
  { label: '自有', value: 'own' }, { label: '家庭共同', value: 'joint' },
  { label: '代管', value: 'managed' }, { label: '第三方', value: 'third_party' },
]
const shareScopeOptions = [
  { label: '私有', value: 'private' }, { label: '家庭可见', value: 'household' },
  { label: '自定义', value: 'custom' },
]
const subjectOptions = computed(() => [
  { label: '不归属主体', value: 0 },
  ...subjects.value.map((s) => ({ label: s.name, value: s.id })),
])
const linkedAccountOptions = computed(() => [
  { label: '不关联', value: 0 },
  ...accounts.value.filter((a) => a.id !== accountForm.id).map((a) => ({ label: a.name, value: a.id })),
])
const itemTypeOptions = [
  { label: '储值', value: 'stored_value' }, { label: '续费', value: 'renewal' }, { label: '固定资产', value: 'fixed' },
]
const cycleOptions = [
  { label: '每月', value: 'monthly' }, { label: '每季', value: 'quarterly' },
  { label: '每年', value: 'yearly' }, { label: '一次', value: 'once' },
]
const entryOptions = [
  { label: '收入', value: 'income' }, { label: '支出', value: 'expense' },
  { label: '转账', value: 'transfer' }, { label: '调整', value: 'revalue' },
  { label: '费用', value: 'fee' }, { label: '利息', value: 'interest' },
]
const categoryOptions = computed(() => categories.value.map((c) => ({ label: `${c.name} (${c.kind})`, value: c.id })))

const subjectDialog = ref(false)
const subjectForm = reactive<any>({ id: 0, name: '', subject_type: 'person', parent_id: 0, currency: 'CNY', include_in_stats: true, note: '' })
const subjectTypeOptions = [
  { label: '个人', value: 'person' }, { label: '家庭', value: 'family' }, { label: '组织', value: 'org' },
]
const subjectRoleOptions = [
  { label: '所有者', value: 'owner' }, { label: '编辑者', value: 'editor' }, { label: '只读', value: 'viewer' },
]
const subjectParentOptions = computed(() => [
  { label: '无父主体', value: 0 },
  ...subjects.value.filter((s) => s.id !== subjectForm.id).map((s) => ({ label: s.name, value: s.id })),
])
const memberDialog = ref(false)
const memberSubject = ref<AssetSubject | null>(null)
const members = ref<AssetSubjectMember[]>([])
const memberForm = reactive({ user_id: 0, role: 'viewer' })

const accountDialog = ref(false)
const itemDialog = ref(false)
const ledgerDialog = ref(false)
const planDialog = ref(false)
const emptyAccountForm = {
  id: 0, name: '', account_type: 'bank_card', institution: '', currency: 'CNY', balance: 0,
  include_in_assets: true, liquidity_class: 'liquid', ia_account_id: '', subject_id: 0,
  ownership: 'own', include_in_stats: true, share_scope: 'private', linked_account_id: 0,
  bill_currency: 'CNY', note: '',
}
const accountForm = reactive<any>({ ...emptyAccountForm })
const iaAccounts = ref<{ id: string; name: string }[]>([])
const iaValuation = ref<AssetIAValuation | null>(null)
const iaValuationLoading = ref(false)
const reconciliation = ref<AssetReconciliation | null>(null)
const iaAccountOptions = computed(() => [
  { label: '不关联', value: '' },
  ...iaAccounts.value.map((a) => ({ label: a.name, value: a.id })),
])
const itemForm = reactive<any>({ id: 0, name: '', item_type: 'stored_value', vendor: '', amount: 0, balance: 0, cycle: 'monthly', next_renew_at: '', note: '' })
const ledgerForm = reactive<any>({ entry_type: 'expense', amount: 0, category_id: null, occurred_at: '', note: '' })
const planForm = reactive<any>({ id: 0, name: '基准方案', current_age: 30, retire_age: 60, net_worth: 1000000, monthly_expense: 8000, monthly_saving: 10000, expected_return: 0.05, inflation: 0.03, pension: 3000, scenario: 'base', note: '' })

async function loadAll() {
  loading.value = true
  try {
    const [ov, acc, it, cat, pl, subj] = await Promise.all([
      getAssetOverview(), listAssetAccounts(), listAssetItems(), listAssetCategories(),
      listRetirementPlans(), listAssetSubjects(),
    ])
    overview.value = ov.data
    accounts.value = acc.data || []
    items.value = it.data || []
    categories.value = cat.data || []
    plans.value = pl.data || []
    subjects.value = subj.data || []
    void loadIAAccounts()
    void loadReconciliation()
    await Promise.all([loadLedger(), loadBill(), loadTrend(), loadJournals(), loadTrash()])
  } catch (e: any) {
    NKMessage.error(e.message || '加载资产失败')
  } finally {
    loading.value = false
  }
}

async function loadAccounts() {
  try { accounts.value = (await listAssetAccounts({ keyword: accountKeyword.value })).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function loadIAAccounts() {
  try {
    const res = await listIAAccounts({ page: 1, page_size: 100 })
    iaAccounts.value = (res.data?.items || []).map((a: any) => ({ id: a.id, name: a.name }))
  } catch {
    iaAccounts.value = []
  }
}
async function loadReconciliation() {
  try { reconciliation.value = (await getAssetReconciliation()).data } catch { reconciliation.value = null }
}
async function loadIAValuation(accountID: number) {
  if (!accountID) return
  iaValuationLoading.value = true
  try { iaValuation.value = (await getAssetAccountIAValuation(accountID)).data } catch (e: any) { NKMessage.error(e.message) }
  finally { iaValuationLoading.value = false }
}
function applyIAValuation() {
  if (!iaValuation.value || iaValuation.value.missing) return
  accountForm.balance = iaValuation.value.total_value
  NKMessage.success('已填入 ia 市值，保存后生效')
}
async function loadItems() {
  try { items.value = (await listAssetItems({ keyword: itemKeyword.value })).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function loadJournals() {
  try {
    const res = await listAssetJournals({ page: 1, page_size: 20 })
    journals.value = res.data?.items || []
    journalTotal.value = res.data?.total || 0
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadTrash() {
  try { trash.value = (await listAssetTrash()).data || [] } catch { trash.value = [] }
}
function journalTypeLabel(v: string) {
  const map: Record<string, string> = {
    income: '收入', expense: '支出', transfer: '转账', refund: '退款',
    revalue: '调整', fee: '费用', interest: '利息',
  }
  return map[v] || v
}
function journalPostings(j: AssetJournal) {
  return (j.postings || []).map((p) => `${p.amount} ${p.currency}`).join(' / ') || '-'
}
async function removeJournal(j: AssetJournal) {
  if (!confirm(`删除凭证 #${j.id}？将进入回收站保留 30 天。`)) return
  try { await deleteAssetJournal(j.id); await loadAll(); NKMessage.success('已移入回收站') } catch (e: any) { NKMessage.error(e.message) }
}
async function restoreTrash(t: AssetTrashEntry) {
  try { await restoreAssetJournal(t.id); await loadAll(); NKMessage.success('已恢复') } catch (e: any) { NKMessage.error(e.message) }
}
async function purgeTrash() {
  try {
    const res = await purgeAssetTrash()
    const n = res.data?.purged || 0
    await loadTrash()
    NKMessage.success(n ? `已清理 ${n} 条` : '没有过期条目')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadLedger() {
  try {
    const [year, month] = ledgerMonth.value.split('-').map(Number)
    const from = `${ledgerMonth.value}-01`
    const to = new Date(year, month, 0).toISOString().slice(0, 10)
    const res = await listAssetLedger({ page: ledgerPage.value, page_size: 20, from, to, category_id: ledgerCategoryID.value || undefined })
    ledger.value = res.data.items || []
    ledgerTotal.value = res.data.total || 0
  } catch (e: any) { NKMessage.error(e.message) }
}
function drillCategory(row: BillCategory) {
  if (!row.category_id) { NKMessage.warning('该分类无法钻取'); return }
  ledgerCategoryID.value = row.category_id
  ledgerPage.value = 1
  activeTab.value = 'ledger'
  void loadLedger()
}
function clearLedgerCategory() {
  ledgerCategoryID.value = null
  ledgerPage.value = 1
  void loadLedger()
}
async function exportLedger() {
  try {
    const [year, month] = ledgerMonth.value.split('-').map(Number)
    const from = `${ledgerMonth.value}-01`
    const to = new Date(year, month, 0).toISOString().slice(0, 10)
    const blob = await exportAssetLedger({ from, to, category_id: ledgerCategoryID.value || undefined })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `asset-ledger-${ledgerMonth.value}.csv`
    a.click()
    URL.revokeObjectURL(url)
    NKMessage.success('已导出当前月份流水')
  } catch (e: any) { NKMessage.error(e.message) }
}
function downloadSvg(svg: string, filename: string) {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
function exportRetirementChart() {
  const el = document.querySelector('.asset-svg') as SVGSVGElement | null
  if (!el) { NKMessage.warning('暂无可导出的曲线'); return }
  const clone = el.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', '600')
  clone.setAttribute('height', '180')
  clone.style.background = '#ffffff'
  downloadSvg(new XMLSerializer().serializeToString(clone), `retirement-${Date.now()}.svg`)
  NKMessage.success('已导出退休曲线 SVG')
}
function exportTrendChart() {
  const points = trend.value?.points || []
  if (!points.length) { NKMessage.warning('暂无趋势数据'); return }
  const width = 720
  const height = 260
  const padding = 36
  const max = Math.max(1, ...points.map((p) => Math.max(p.net_worth, p.expense)))
  const step = (width - padding * 2) / Math.max(1, points.length)
  const barWidth = Math.min(18, step * 0.28)
  const bars = points.map((p, i) => {
    const x = padding + i * step + step / 2
    const netH = ((height - padding * 2) * Math.max(0, p.net_worth)) / max
    const expH = ((height - padding * 2) * Math.max(0, p.expense)) / max
    return `<rect x="${x - barWidth - 2}" y="${height - padding - netH}" width="${barWidth}" height="${netH}" fill="#1677ff"/>` +
      `<rect x="${x + 2}" y="${height - padding - expH}" width="${barWidth}" height="${expH}" fill="#ff7a45"/>` +
      `<text x="${x}" y="${height - 10}" font-size="10" text-anchor="middle" fill="#8c8c8c">${p.period.slice(5)}</text>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="100%" height="100%" fill="#ffffff"/>` +
    `<text x="${padding}" y="20" font-size="12" fill="#262626">净资产（蓝） / 支出（橙）</text>` +
    `<line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="#e5e5e5"/>` +
    bars + `</svg>`
  downloadSvg(svg, `asset-trend-${Date.now()}.svg`)
  NKMessage.success('已导出趋势图 SVG')
}
async function loadBill() {
  try {
    const [year, month] = ledgerMonth.value.split('-').map(Number)
    bill.value = (await getMonthlyBill(year, month)).data
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadTrend() {
  try { trend.value = (await getChartTrend(12)).data } catch (e: any) { NKMessage.error(e.message) }
}

function subjectTypeLabel(v: string) {
  return subjectTypeOptions.find((o) => o.value === v)?.label || v
}
function subjectRoleLabel(v: string) {
  return subjectRoleOptions.find((o) => o.value === v)?.label || v
}
function subjectParentName(id?: number | null) {
  if (!id) return '-'
  return subjects.value.find((s) => s.id === id)?.name || `#${id}`
}
function openSubject(s?: AssetSubject) {
  Object.assign(subjectForm, s
    ? { id: s.id, name: s.name, subject_type: s.subject_type, parent_id: s.parent_id || 0, currency: s.currency, include_in_stats: s.include_in_stats, note: s.note }
    : { id: 0, name: '', subject_type: 'person', parent_id: 0, currency: 'CNY', include_in_stats: true, note: '' })
  subjectDialog.value = true
}
async function saveSubject() {
  if (!subjectForm.name?.trim()) { NKMessage.warning('主体名称不能为空'); return }
  try {
    const payload = { ...subjectForm, parent_id: subjectForm.parent_id || 0 }
    if (subjectForm.id) await updateAssetSubject(subjectForm.id, payload)
    else await createAssetSubject(payload)
    subjectDialog.value = false
    await loadAll()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeSubject(s: AssetSubject) {
  if (!confirm(`删除主体 ${s.name}？有子主体或账户时会拒绝。`)) return
  try { await deleteAssetSubject(s.id); await loadAll(); NKMessage.success('已删除') } catch (e: any) { NKMessage.error(e.message) }
}
async function openMembers(s: AssetSubject) {
  memberSubject.value = s
  memberForm.user_id = 0
  memberForm.role = 'viewer'
  memberDialog.value = true
  await loadMembers(s.id)
}
async function loadMembers(subjectID: number) {
  try { members.value = (await listAssetSubjectMembers(subjectID)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function saveMember() {
  if (!memberSubject.value) return
  if (!memberForm.user_id) { NKMessage.warning('请输入用户 ID'); return }
  try {
    await addAssetSubjectMember(memberSubject.value.id, { ...memberForm })
    await loadMembers(memberSubject.value.id)
    memberForm.user_id = 0
    NKMessage.success('已添加')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeMember(m: AssetSubjectMember) {
  if (!memberSubject.value) return
  try {
    await removeAssetSubjectMember(memberSubject.value.id, m.user_id)
    await loadMembers(memberSubject.value.id)
    NKMessage.success('已移除')
  } catch (e: any) { NKMessage.error(e.message) }
}

function openAccount(a?: AssetAccount) {
  iaValuation.value = null
  Object.assign(accountForm, a
    ? {
        ...emptyAccountForm, ...a,
        ia_account_id: a.ia_account_id || '',
        subject_id: a.subject_id || 0,
        linked_account_id: a.linked_account_id || 0,
        ownership: a.ownership || 'own',
        share_scope: a.share_scope || 'private',
        bill_currency: a.bill_currency || a.currency || 'CNY',
        include_in_stats: a.include_in_stats !== false,
      }
    : { ...emptyAccountForm })
  accountDialog.value = true
  if (a?.id && a.ia_account_id) void loadIAValuation(a.id)
}
async function saveAccount() {
  try {
    const payload = {
      ...accountForm,
      ia_account_id: accountForm.ia_account_id || null,
      subject_id: accountForm.subject_id || 0,
      linked_account_id: accountForm.linked_account_id || 0,
      bill_currency: accountForm.bill_currency || accountForm.currency || 'CNY',
    }
    if (accountForm.id) await updateAssetAccount(accountForm.id, payload)
    else await createAssetAccount(payload)
    accountDialog.value = false
    await loadAll()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeAccount(a: AssetAccount) {
  if (!confirm(`删除账户 ${a.name}？`)) return
  try { await deleteAssetAccount(a.id); await loadAll() } catch (e: any) { NKMessage.error(e.message) }
}

function openItem(i?: AssetItem) {
  Object.assign(itemForm, i ? { ...i } : { id: 0, name: '', item_type: 'stored_value', vendor: '', amount: 0, balance: 0, cycle: 'monthly', next_renew_at: '', note: '' })
  itemDialog.value = true
}
async function saveItem() {
  try {
    if (itemForm.id) await updateAssetItem(itemForm.id, itemForm)
    else await createAssetItem(itemForm)
    itemDialog.value = false
    await loadAll()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeItem(i: AssetItem) {
  if (!confirm(`删除条目 ${i.name}？`)) return
  try { await deleteAssetItem(i.id); await loadAll() } catch (e: any) { NKMessage.error(e.message) }
}

function openLedger() {
  Object.assign(ledgerForm, { entry_type: 'expense', amount: 0, category_id: null, occurred_at: `${ledgerMonth.value}-01 12:00:00`, note: '' })
  ledgerDialog.value = true
}
async function saveLedger() {
  try {
    await createAssetLedger(ledgerForm)
    ledgerDialog.value = false
    await loadAll()
    NKMessage.success('已记录')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeLedger(l: AssetLedger) {
  if (!confirm('删除这条流水？')) return
  try { await deleteAssetLedger(l.id); await loadAll() } catch (e: any) { NKMessage.error(e.message) }
}

function openPlan(p?: RetirementPlan) {
  Object.assign(planForm, p ? {
    id: p.id, name: p.name, current_age: p.current_age, retire_age: p.retire_age,
    net_worth: p.net_worth, monthly_expense: p.monthly_expense, monthly_saving: p.monthly_saving,
    expected_return: p.expected_return, inflation: p.inflation, pension: p.pension,
    scenario: p.scenario, note: p.note,
  } : {
    id: 0, name: '基准方案', current_age: 30, retire_age: 60, net_worth: 1000000,
    monthly_expense: 8000, monthly_saving: 10000, expected_return: 0.05, inflation: 0.03,
    pension: 3000, scenario: 'base', note: '',
  })
  planDialog.value = true
}
async function savePlan() {
  try {
    const res = planForm.id
      ? await updateRetirementPlan(planForm.id, planForm)
      : await createRetirementPlan(planForm)
    planDialog.value = false
    if (planForm.id) {
      plans.value = plans.value.map((p) => (p.id === res.data.id ? res.data : p))
    } else {
      plans.value = [res.data, ...plans.value]
    }
    await selectPlan(res.data)
    NKMessage.success('已保存并模拟')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function selectPlan(p: RetirementPlan) {
  try { sim.value = (await simulateRetirementPlan(p.id)).data } catch (e: any) { NKMessage.error(e.message) }
}
async function removePlan(p: RetirementPlan) {
  if (!confirm(`删除方案 ${p.name}？`)) return
  try { await deleteRetirementPlan(p.id); plans.value = plans.value.filter((x) => x.id !== p.id); if (sim.value?.plan_id === p.id) sim.value = null } catch (e: any) { NKMessage.error(e.message) }
}

async function snapshot() {
  try { await generateSnapshot(); NKMessage.success('快照已生成'); await loadTrend() } catch (e: any) { NKMessage.error(e.message) }
}

async function syncFx() {
  fxSyncing.value = true
  try {
    const res = await syncAssetFxRates()
    const count = res.data?.length || 0
    NKMessage.success(`已同步 ${count} 个币种汇率`)
    await loadAll()
  } catch (e: any) { NKMessage.error(e.message) } finally { fxSyncing.value = false }
}

const LIQUIDITY_COLORS: Record<string, string> = {
  liquid: '#1677ff', short_term: '#52c41a', long_term: '#fa8c16', fixed: '#722ed1', liability: '#cf1322',
}
const ACCOUNT_COLORS = ['#1677ff', '#52c41a', '#fa8c16', '#722ed1', '#13c2c2', '#eb2f96', '#cf1322']

function liquidityColor(v: string) { return LIQUIDITY_COLORS[v] || '#8c8c8c' }

const liquidityDonut = computed(() => {
  const rows = overview.value?.by_liquidity || []
  const total = rows.reduce((sum, r) => sum + Math.max(0, r.amount), 0)
  if (total <= 0) return 'conic-gradient(#f0f0f0 0 100%)'
  let start = 0
  const parts: string[] = []
  for (const row of rows) {
    const percent = (Math.max(0, row.amount) / total) * 100
    const end = start + percent
    parts.push(`${liquidityColor(row.class)} ${start}% ${end}%`)
    start = end
  }
  return `conic-gradient(${parts.join(',')})`
})

const accountStack = computed(() => {
  const rows = overview.value?.by_account_type || []
  const total = rows.reduce((sum, r) => sum + Math.max(0, r.amount), 0)
  return rows.map((row, i) => ({
    ...row,
    percent: total > 0 ? (Math.max(0, row.amount) / total) * 100 : 0,
    color: ACCOUNT_COLORS[i % ACCOUNT_COLORS.length],
  }))
})

const retirePoints = computed(() => {
  if (!sim.value?.curve?.length) return ''
  const curve = sim.value.curve
  const max = Math.max(...curve.map((p) => Math.max(0, p.assets)), 1)
  return curve.map((p, i) => `${(i / Math.max(1, curve.length - 1)) * 600},${180 - (Math.max(0, p.assets) / max) * 170}`).join(' ')
})

function money(v?: number | null) {
  if (v == null) return '-'
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(v)
}
function dateOnly(v?: string | null) { return v ? v.slice(0, 10) : '-' }
function dateTime(v?: string) { return v ? v.replace('T', ' ').slice(0, 16) : '-' }
function barWidth(value: number, max: number) { return `${Math.min(100, max > 0 ? (value / max) * 100 : 0)}%` }
function trendHeight(value: number) {
  const max = Math.max(...(trend.value?.points || []).map((p) => Math.max(p.net_worth, p.expense)), 1)
  return `${Math.max(2, (Math.max(0, value) / max) * 100)}%`
}
function liquidityLabel(v: string) { return ({ liquid: '流动性', short_term: '短期活钱', long_term: '长线投资', fixed: '固定资产', liability: '负债' } as Record<string, string>)[v] || v }
function accountTypeLabel(v: string) { return ({ bank_card: '银行卡', credit_card: '信用卡', cash: '现金', investment: '投资', stored_value: '储值', other: '其他' } as Record<string, string>)[v] || v }
function itemTypeLabel(v: string) { return ({ stored_value: '储值', renewal: '续费', fixed: '固定资产' } as Record<string, string>)[v] || v }
function entryLabel(v: string) { return ({ income: '收入', expense: '支出', transfer: '转账', revalue: '调整', fee: '费用', interest: '利息' } as Record<string, string>)[v] || v }
function categoryName(id?: number | null) { return categories.value.find((c) => c.id === id)?.name || '-' }

onMounted(loadAll)
</script>

<style lang="scss" scoped>
.asset-page { display: flex; flex-direction: column; gap: 16px; }
.asset-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.asset-title { margin: 0; font-size: $nk-font-size-xl; font-weight: $nk-font-weight-semibold; color: $nk-color-neutral-900; }
.asset-subtitle { margin-top: 4px; color: $nk-color-neutral-500; font-size: $nk-font-size-sm; }
.asset-actions { display: flex; gap: 8px; }
.asset-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.asset-stat { padding: 14px; }
.asset-stat__label { color: $nk-color-neutral-500; font-size: $nk-font-size-sm; }
.asset-stat__value { margin-top: 6px; font-size: 24px; font-weight: $nk-font-weight-bold; color: $nk-color-neutral-900; }
.asset-stat__value--primary { color: $nk-color-primary-600; }
.asset-stat__value--danger, .asset-danger { color: #cf1322; }
.asset-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.asset-card { padding: 14px; }
.asset-card--wide { grid-column: 1 / -1; }
.asset-card__title { margin-bottom: 12px; font-weight: $nk-font-weight-semibold; color: $nk-color-neutral-800; }
.asset-card__title--row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.asset-donut-wrap { display: flex; gap: 18px; align-items: center; flex-wrap: wrap; }
.asset-donut { width: 132px; height: 132px; border-radius: 50%; position: relative; flex-shrink: 0; }
.asset-donut__hole { position: absolute; inset: 22px; border-radius: 50%; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
.asset-donut__hole span { color: $nk-color-neutral-500; font-size: 11px; }
.asset-donut__hole strong { font-size: 16px; }
.asset-donut__legend { flex: 1; min-width: 150px; display: flex; flex-direction: column; gap: 6px; }
.asset-stack { display: flex; height: 16px; border-radius: 8px; overflow: hidden; background: $nk-color-neutral-100; margin-bottom: 10px; }
.asset-stack span { display: block; height: 100%; }
.asset-stack__legend { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }
.asset-legend-row { display: flex; align-items: center; gap: 6px; font-size: 12px; }
.asset-legend-row i { width: 10px; height: 10px; border-radius: 2px; flex-shrink: 0; }
.asset-legend-row strong { margin-left: auto; }
.asset-bar-row { display: grid; grid-template-columns: 90px 1fr 100px; gap: 8px; align-items: center; margin: 8px 0; font-size: $nk-font-size-sm; }
.asset-bar-row__label { color: $nk-color-neutral-600; }
.asset-bar-row__value { text-align: right; }
.asset-bar { height: 8px; border-radius: 999px; background: $nk-color-neutral-100; overflow: hidden; }
.asset-bar span { display: block; height: 100%; border-radius: 999px; background: $nk-color-primary-500; }
.asset-currency-row, .asset-list-row { display: flex; justify-content: space-between; gap: 8px; padding: 6px 0; border-bottom: 1px dashed $nk-color-neutral-100; font-size: $nk-font-size-sm; }
.asset-list-row--click { cursor: pointer; border-radius: 6px; padding-left: 6px; padding-right: 6px; }
.asset-list-row--click:hover { background: $nk-color-neutral-50; }
.asset-link { color: $nk-color-primary-600; cursor: pointer; margin-left: 6px; text-decoration: underline; }
.asset-warn { margin-top: 8px; color: #d46b08; font-size: $nk-font-size-sm; }
.asset-trend { display: flex; align-items: flex-end; gap: 6px; height: 140px; padding-top: 8px; }
.asset-trend__item { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; justify-content: flex-end; }
.asset-trend__bars { display: flex; align-items: flex-end; gap: 2px; width: 100%; height: 110px; }
.asset-trend__bar { flex: 1; border-radius: 3px 3px 0 0; min-height: 2px; }
.asset-trend__bar--asset { background: $nk-color-primary-500; }
.asset-trend__bar--expense { background: #ffa39e; }
.asset-trend__label { font-size: 11px; color: $nk-color-neutral-500; }
.asset-legend { display: flex; gap: 12px; align-items: center; margin-top: 8px; color: $nk-color-neutral-500; font-size: $nk-font-size-sm; }
.asset-legend__asset, .asset-legend__expense { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; }
.asset-legend__asset { background: $nk-color-primary-500; }
.asset-legend__expense { background: #ffa39e; margin-left: 8px; }
.asset-toolbar { display: flex; gap: 8px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.asset-toolbar__spacer { flex: 1; }
.asset-table-wrap { overflow-x: auto; }
.asset-table { width: 100%; border-collapse: collapse; font-size: $nk-font-size-sm; }
.asset-table th, .asset-table td { padding: 10px 8px; border-bottom: 1px solid $nk-color-neutral-100; text-align: left; vertical-align: top; }
.asset-table th { color: $nk-color-neutral-500; font-weight: $nk-font-weight-medium; white-space: nowrap; }
.asset-muted { color: $nk-color-neutral-500; font-size: 12px; margin-top: 2px; }
.asset-ia-box { border: 1px dashed $nk-color-neutral-200; border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.asset-ia-box__values { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12px; color: $nk-color-neutral-700; }
.asset-empty { text-align: center; padding: 30px 0; }
.asset-pagination { margin-top: 12px; display: flex; justify-content: flex-end; }
.asset-bill-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.asset-bill-stats > div { padding: 10px; border-radius: 8px; background: $nk-color-neutral-50; display: flex; flex-direction: column; gap: 4px; }
.asset-bill-stats span { color: $nk-color-neutral-500; font-size: 12px; }
.asset-bill-stats strong { font-size: 18px; }
.asset-bill-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.asset-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.asset-check { display: flex; align-items: center; gap: 8px; font-size: $nk-font-size-sm; color: $nk-color-neutral-600; }
.asset-plan { display: flex; justify-content: space-between; gap: 8px; padding: 10px; border: 1px solid $nk-color-neutral-100; border-radius: 8px; margin-bottom: 8px; cursor: pointer; }
.asset-plan--active { border-color: $nk-color-primary-500; background: rgba(22, 119, 255, 0.04); }
.asset-plan__right { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
.asset-retire { display: flex; flex-direction: column; gap: 8px; }
.asset-svg { width: 100%; height: 180px; background: $nk-color-neutral-50; border-radius: 8px; }
@media (max-width: 900px) {
  .asset-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .asset-grid, .asset-bill-grid { grid-template-columns: 1fr; }
  .asset-form { grid-template-columns: 1fr; }
}
</style>
