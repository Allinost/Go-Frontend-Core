<template>
  <div class="food-page">
    <div class="food-header">
      <div>
        <h2 class="food-title">美食管理</h2>
        <div class="food-subtitle">团购外卖 · 今日推荐 · 低价日历 · 美食历史 · 储值 · 菜谱</div>
      </div>
      <div class="food-actions">
        <NkButton size="sm" variant="ghost" :loading="loading" @click="loadAll">刷新</NkButton>
      </div>
    </div>

    <NkTabs v-model="activeTab" :items="tabs" />

    <NkLoading v-if="loading" />

    <template v-else>
      <!-- 今日推荐 -->
      <div v-if="activeTab === 'today'">
        <div class="food-toolbar">
          <NkSelect v-model="todayDayPart" :options="dayPartOptions" placeholder="餐段" clearable size="sm" style="width: 140px" @change="loadToday" />
          <NkInput v-model="todayDate" placeholder="2026-11-29" size="sm" style="width: 150px" @change="loadToday" />
          <NkButton size="sm" @click="loadToday">推荐</NkButton>
        </div>
        <div v-if="today.length === 0" class="food-empty"><NkEmpty description="今天没有符合条件的优惠" /></div>
        <div v-else class="food-rec-grid">
          <NkCard v-for="o in today" :key="o.id" class="food-rec-card">
            <div class="food-rec-card__head">
              <strong>{{ o.title }}</strong>
              <NkTag size="sm" type="success">{{ o.rating?.toFixed(1) }}</NkTag>
            </div>
            <div class="food-muted">{{ o.merchant_name }} · {{ o.branch_name || '全部门店' }}</div>
            <div class="food-rec-card__price"><span>¥{{ o.price }}</span><del v-if="o.original_price">¥{{ o.original_price }}</del></div>
            <div class="food-inline">
              <NkTag size="sm">{{ channelLabel(o.channel) }}</NkTag>
              <NkTag size="sm" type="info">{{ o.platform }}</NkTag>
            </div>
            <div class="food-muted">未来可用：{{ (o.next_dates || []).join('、') || '-' }}</div>
            <a v-if="o.purchase_url" :href="o.purchase_url" target="_blank" rel="noopener noreferrer" class="food-link">购买链接</a>
          </NkCard>
        </div>
      </div>

      <!-- 低价日历 -->
      <div v-else-if="activeTab === 'calendar'">
        <div class="food-toolbar">
          <NkInput v-model="calendarFrom" placeholder="开始 YYYY-MM-DD" size="sm" style="width: 160px" />
          <NkInput v-model="calendarTo" placeholder="结束 YYYY-MM-DD" size="sm" style="width: 160px" />
          <NkButton size="sm" @click="loadCalendar">查询</NkButton>
        </div>
        <div class="food-calendar">
          <div
            v-for="d in calendar"
            :key="d.date"
            class="food-day"
            :class="{
              'food-day--empty': !d.available,
              'food-day--holiday': d.is_holiday,
              'food-day--adjusted': d.day_type === 'adjusted_workday',
            }"
          >
            <div class="food-day__head">
              <span class="food-day__date">{{ d.date.slice(5) }}</span>
              <NkTag v-if="d.is_holiday" size="sm" type="danger">{{ d.holiday_name || '节假日' }}</NkTag>
              <NkTag v-else-if="d.day_type === 'adjusted_workday'" size="sm" type="warning">调休上班</NkTag>
            </div>
            <div class="food-day__week">周{{ ['一','二','三','四','五','六','日'][d.weekday - 1] }}</div>
            <template v-if="d.available">
              <div class="food-day__price">¥{{ d.price }}</div>
              <div class="food-day__title">{{ d.title }}</div>
              <div class="food-muted">{{ d.merchant }}</div>
              <div class="food-day__platform">{{ d.platform }}</div>
            </template>
            <div v-else class="food-muted">无可用</div>
          </div>
        </div>
      </div>

      <!-- 店铺 -->
      <div v-else-if="activeTab === 'merchants'">
        <div class="food-toolbar">
          <NkInput v-model="merchantKeyword" size="sm" placeholder="搜索店铺" clearable @keyup.enter="loadMerchants" />
          <NkButton size="sm" @click="loadMerchants">搜索</NkButton>
          <div class="food-spacer" />
          <NkButton size="sm" type="primary" @click="openMerchant()">新建店铺</NkButton>
        </div>
        <NkCard>
          <table class="food-table">
            <thead><tr><th>店铺</th><th>分类</th><th>评分</th><th>优缺点</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="m in merchants" :key="m.id">
                <td>{{ m.name }}<div class="food-muted">{{ m.address_default }}</div></td>
                <td>{{ m.category || '-' }}</td>
                <td><NkTag size="sm">{{ m.rating?.toFixed(1) }}</NkTag></td>
                <td>
                  <NkTag v-for="p in m.pros || []" :key="p" size="sm" type="success" style="margin: 1px 4px 1px 0">{{ p }}</NkTag>
                  <NkTag v-for="c in m.cons || []" :key="c" size="sm" type="danger" style="margin: 1px 4px 1px 0">{{ c }}</NkTag>
                </td>
                <td>
                  <NkButton size="sm" variant="ghost" @click="openBranch(m)">添加分店</NkButton>
                  <NkButton size="sm" variant="ghost" @click="openMerchant(m)">编辑</NkButton>
                  <NkButton size="sm" variant="ghost" @click="openTags(m)">标签</NkButton>
                  <NkButton size="sm" variant="ghost" type="danger" @click="removeMerchant(m)">删除</NkButton>
                </td>
              </tr>
              <tr v-if="merchants.length === 0"><td colspan="5" class="food-empty"><NkEmpty description="暂无店铺" /></td></tr>
            </tbody>
          </table>
        </NkCard>
      </div>

      <!-- 优惠 -->
      <div v-else-if="activeTab === 'offers'">
        <div class="food-toolbar">
          <NkInput v-model="offerKeyword" size="sm" placeholder="搜索优惠" clearable @keyup.enter="loadOffers" />
          <NkSelect v-model="offerChannel" :options="channelOptions" placeholder="渠道" clearable size="sm" style="width: 130px" @change="loadOffers" />
          <NkSelect v-model="offerDayPart" :options="dayPartOptions" placeholder="餐段" clearable size="sm" style="width: 130px" @change="loadOffers" />
          <NkButton size="sm" @click="loadOffers">查询</NkButton>
          <NkButton size="sm" variant="ghost" :loading="locating" @click="sortByDistance">定位并排序</NkButton>
          <NkButton v-if="myLocation" size="sm" variant="ghost" @click="clearDistance">清除距离</NkButton>
          <div class="food-spacer" />
          <NkButton size="sm" type="primary" @click="openOffer()">新建优惠</NkButton>
        </div>
        <NkCard>
          <table class="food-table">
            <thead><tr><th>优惠</th><th>店铺</th><th>渠道</th><th>价格</th><th>规则</th><th>距离</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="o in offers" :key="o.id">
                <td>
                  {{ o.title }}
                  <NkTag v-if="offerExpired(o)" size="sm" type="danger">已过期</NkTag>
                  <div class="food-muted">{{ o.platform }}</div>
                </td>
                <td>{{ o.merchant_name }}<div class="food-muted">{{ o.branch_name || '全部门店' }}</div></td>
                <td><NkTag size="sm">{{ channelLabel(o.channel) }}</NkTag></td>
                <td><strong>¥{{ o.price }}</strong><div v-if="o.original_price" class="food-muted"><del>¥{{ o.original_price }}</del></div></td>
                <td class="food-rules">{{ ruleText(o) }}</td>
                <td>{{ distanceText(o.id) }}</td>
                <td>
                  <NkButton size="sm" variant="ghost" @click="openOffer(o)">编辑</NkButton>
                  <NkButton size="sm" variant="ghost" type="danger" @click="removeOffer(o)">删除</NkButton>
                </td>
              </tr>
              <tr v-if="offers.length === 0"><td colspan="7" class="food-empty"><NkEmpty description="暂无优惠" /></td></tr>
            </tbody>
          </table>
          <div class="food-pagination"><NkPagination v-model="offerPage" :total="offerTotal" :page-size="20" @change="loadOffers" /></div>
        </NkCard>
      </div>

      <!-- 美食历史 -->
      <HistoryView v-else-if="activeTab === 'history'" />

      <!-- 储值 -->
      <div v-else-if="activeTab === 'stored'">
        <div class="food-toolbar">
          <div class="food-spacer" />
          <NkButton size="sm" type="primary" @click="openStored()">新建储值卡</NkButton>
        </div>
        <div class="food-rec-grid">
          <NkCard v-for="s in storedValues" :key="s.id" class="food-stored-card">
            <div class="food-rec-card__head"><strong>{{ s.card_name }}</strong><NkTag size="sm">{{ storedStatusLabel(s.status) }}</NkTag></div>
            <div class="food-muted">{{ s.merchant_name }} · {{ s.branch_name || '全部门店' }}</div>
            <div class="food-muted">当前余额</div>
            <div class="food-stored-card__balance">{{ s.currency }} {{ s.balance }}</div>
            <div class="food-muted">本金 {{ s.principal }} · 赠金 {{ s.bonus }} · 初始 {{ s.principal + s.bonus }}</div>
            <div v-if="s.principal + s.bonus - s.balance > 0" class="food-muted">已消费/扣减 {{ s.principal + s.bonus - s.balance }}</div>
            <div v-if="s.expire_at" class="food-muted">
              到期日 {{ String(s.expire_at).slice(0, 10) }}
              <NkTag v-if="storedExpiryTag(s)" size="sm" :type="storedExpiryTag(s)!.type">{{ storedExpiryTag(s)!.label }}</NkTag>
            </div>
            <div class="food-inline" style="margin-top: 8px">
              <NkButton size="sm" @click="openTxn(s)">充值/消费</NkButton>
              <NkButton size="sm" variant="ghost" @click="openHistory(s)">流水</NkButton>
              <NkButton size="sm" variant="ghost" @click="openStored(s)">编辑</NkButton>
            </div>
          </NkCard>
        </div>
      </div>

      <!-- 菜谱 -->
      <div v-else-if="activeTab === 'recipes'">
        <div class="food-toolbar">
          <NkInput v-model="recipeKeyword" size="sm" placeholder="搜索菜谱/食材/厨具" clearable @keyup.enter="loadRecipes" />
          <NkSelect v-model="recipeCategoryID" :options="recipeCategoryOptions" size="sm" placeholder="分类" style="width: 150px" @change="loadRecipes" />
          <NkSelect v-model="recipeTemplateFilter" :options="recipeTemplateOptions" size="sm" style="width: 130px" @change="loadRecipes" />
          <NkButton size="sm" @click="loadRecipes">搜索</NkButton>
          <div class="food-spacer" />
          <NkButton size="sm" type="primary" @click="openRecipe()">新建菜谱</NkButton>
        </div>
        <div class="food-rec-grid">
          <NkCard v-for="r in recipes" :key="r.id" class="food-recipe-card">
            <div class="food-rec-card__head">
              <strong>{{ r.name }}</strong>
              <NkTag size="sm" :type="r.status === 'published' ? 'success' : 'neutral'">{{ recipeStatusLabel(r.status) }}</NkTag>
            </div>
            <div class="food-muted">{{ r.description || '暂无描述' }}</div>
            <div class="food-recipe-card__meta">基准份数 {{ r.base_servings }} · 耗时 {{ formatDuration(r.total_duration_seconds) }} · 成本 ¥{{ r.total_cost }}</div>
            <div class="food-muted">v{{ r.version_no }} {{ r.is_template ? ' · 模板' : '' }}</div>
            <div class="food-inline" style="margin-top: 8px; flex-wrap: wrap">
              <NkButton size="sm" @click="$router.push(`/modules/zzz/food/recipes/${r.id}/builder`)">打开构建器</NkButton>
              <NkButton size="sm" variant="ghost" @click="duplicateRecipe(r)">复制</NkButton>
              <NkButton v-if="!r.is_template" size="sm" variant="ghost" @click="saveAsTemplate(r)">存为模板</NkButton>
              <NkButton v-else size="sm" variant="ghost" @click="createFromTemplate(r)">从模板创建</NkButton>
              <NkButton size="sm" variant="ghost" type="danger" @click="removeRecipe(r)">删除</NkButton>
            </div>
          </NkCard>
        </div>
      </div>

      <!-- 厨具 -->
      <UtensilsView v-else-if="activeTab === 'utensils'" />

      <!-- 食材/调料 -->
      <ItemsView v-else-if="activeTab === 'items'" />

      <!-- 地图 -->
      <GeoView v-else-if="activeTab === 'geo'" />
    </template>

    <!-- 储值流水抽屉 -->
    <NkDrawer v-model:visible="txnDrawer" title="储值流水" size="md">
      <div class="food-txn-head">
        <div>
          <strong>{{ txnCard?.card_name }}</strong>
          <div class="food-muted">{{ txnCard?.merchant_name }} · 余额 {{ txnCard?.balance }}</div>
        </div>
        <NkButton size="sm" @click="txnCard && openTxn(txnCard)">充值/消费</NkButton>
      </div>
      <div v-if="txns.length === 0" class="food-empty"><NkEmpty description="暂无流水" /></div>
      <div v-for="t in txns" :key="t.id" class="food-list-row">
        <span>{{ dateTime(t.occurred_at) }} · {{ txnLabel(t.txn_type) }}</span>
        <span>{{ t.amount }} → 余额 {{ t.balance_after }}</span>
      </div>
    </NkDrawer>

    <!-- 店铺弹窗 -->
    <NkDialog v-model:visible="merchantDialog" :title="merchantForm.id ? '编辑店铺' : '新建店铺'" :width="500">
      <div class="food-form">
        <NkInput v-model="merchantForm.name" placeholder="店铺名称" />
        <NkInput v-model="merchantForm.category" placeholder="分类" />
        <NkInput v-model.number="merchantForm.rating" type="number" placeholder="评分 0-5" />
        <NkInput v-model="merchantForm.address_default" placeholder="默认地址" />
        <NkInput v-model="merchantPros" placeholder="优点，逗号分隔" />
        <NkInput v-model="merchantCons" placeholder="缺点，逗号分隔" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="saveMerchant">保存</NkButton></template>
    </NkDialog>

    <!-- 店铺标签弹窗 -->
    <NkDialog v-model:visible="tagDialog" :title="`店铺标签 · ${tagMerchant?.name || ''}`" :width="560">
      <div class="food-form">
        <NkSelect v-model="tagForm.tag_type" :options="tagTypeOptions" placeholder="类型" />
        <NkInput v-model="tagForm.tag" placeholder="标签内容，最多 64 字" />
        <NkInput v-model.number="tagForm.sort_order" type="number" placeholder="排序" />
      </div>
      <div class="food-toolbar" style="margin-top: 10px">
        <NkButton size="sm" type="primary" :loading="savingTag" @click="saveTag">{{ tagForm.id ? '保存修改' : '添加标签' }}</NkButton>
        <NkButton v-if="tagForm.id" size="sm" variant="ghost" @click="resetTagForm">取消编辑</NkButton>
        <div class="food-spacer" />
        <NkButton size="sm" variant="ghost" @click="loadTags(tagMerchant)">刷新</NkButton>
      </div>
      <div v-if="merchantTags.length === 0" class="food-empty"><NkEmpty description="暂无标签" /></div>
      <div v-for="t in merchantTags" :key="t.id" class="food-list-row">
        <span>
          <NkTag size="sm" :type="t.tag_type === 'pro' ? 'success' : 'danger'">{{ t.tag_type === 'pro' ? '优点' : '缺点' }}</NkTag>
          {{ t.tag }} <span class="food-muted">排序 {{ t.sort_order }}</span>
        </span>
        <span>
          <NkButton size="sm" variant="ghost" @click="editTag(t)">编辑</NkButton>
          <NkButton size="sm" variant="ghost" type="danger" @click="removeTag(t)">删除</NkButton>
        </span>
      </div>
    </NkDialog>

    <!-- 分店弹窗 -->
    <NkDialog v-model:visible="branchDialog" title="添加分店" :width="500">
      <div class="food-form">
        <NkInput v-model="branchForm.name" placeholder="分店名称" />
        <NkInput v-model="branchForm.province" placeholder="省" />
        <NkInput v-model="branchForm.city" placeholder="市" />
        <NkInput v-model="branchForm.district" placeholder="区" />
        <NkInput v-model="branchForm.address" placeholder="地址" />
        <NkInput v-model.number="branchForm.lat" type="number" placeholder="纬度" />
        <NkInput v-model.number="branchForm.lng" type="number" placeholder="经度" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="saveBranch">保存</NkButton></template>
    </NkDialog>

    <!-- 优惠弹窗 -->
    <NkDialog v-model:visible="offerDialog" :title="offerForm.id ? '编辑优惠' : '新建优惠'" :width="560">
      <div class="food-form">
        <NkSelect v-model="offerForm.merchant_id" :options="merchantOptions" placeholder="店铺" filterable />
        <NkInput v-model="offerForm.title" placeholder="优惠标题" />
        <NkInput v-model="offerForm.platform" placeholder="平台，如美团" />
        <NkInput v-model.number="offerForm.price" type="number" placeholder="团购价" />
        <NkInput v-model.number="offerForm.original_price" type="number" placeholder="原价" />
        <NkSelect v-model="offerForm.channel" :options="channelOptions" />
        <NkInput v-model="offerForm.valid_from" placeholder="有效期开始 YYYY-MM-DD" />
        <NkInput v-model="offerForm.valid_to" placeholder="有效期结束 YYYY-MM-DD" />
        <NkSelect v-model="offerRule.weekday" :options="weekdayOptions" multiple placeholder="周几" />
        <NkSelect v-model="offerRule.day_part" :options="dayPartOptions" multiple placeholder="餐段" />
        <NkSelect v-model="offerRule.day_scope" :options="dayScopeOptions" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="saveOffer">保存</NkButton></template>
    </NkDialog>

    <!-- 储值弹窗 -->
    <NkDialog v-model:visible="storedDialog" :title="storedForm.id ? '编辑储值卡' : '新建储值卡'" :width="500">
      <div class="food-form">
        <NkSelect v-model="storedForm.merchant_id" :options="merchantOptions" placeholder="店铺" filterable />
        <NkInput v-model="storedForm.card_name" placeholder="卡名称" />
        <NkInput v-model.number="storedForm.principal" type="number" placeholder="本金" />
        <NkInput v-model.number="storedForm.bonus" type="number" placeholder="赠金" />
        <NkInput v-model="storedForm.currency" placeholder="币种 CNY" />
        <NkInput v-model="storedForm.expire_at" placeholder="有效期 YYYY-MM-DD" />
        <NkInput v-model="storedForm.note" placeholder="备注" />
      </div>
      <template #footer><NkButton size="sm" type="primary" :loading="savingStored" @click="saveStored">保存</NkButton></template>
    </NkDialog>

    <!-- 储值流水弹窗 -->
    <NkDialog v-model:visible="txnDialog" title="储值操作" :width="460">
      <div class="food-form">
        <NkSelect v-model="txnForm.txn_type" :options="txnTypeOptions" />
        <NkInput v-model.number="txnForm.amount" type="number" placeholder="金额" />
        <NkInput v-model="txnForm.note" placeholder="备注" />
      </div>
      <div class="food-muted" style="margin-top: 8px">赠金会增加余额和赠金，不计入本金。</div>
      <template #footer><NkButton size="sm" type="primary" @click="saveTxn">提交</NkButton></template>
    </NkDialog>

    <!-- 菜谱弹窗 -->
    <NkDialog v-model:visible="recipeDialog" title="新建菜谱" :width="460">
      <div class="food-form">
        <NkInput v-model="recipeForm.name" placeholder="菜谱名称" />
        <NkInput v-model.number="recipeForm.base_servings" type="number" placeholder="基准份数" />
        <NkInput v-model="recipeForm.description" placeholder="描述" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="saveRecipe">保存</NkButton></template>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { NKMessage } from '@nkui/vue'
import {
  createFoodBranch, createFoodMerchant, createFoodOffer, createFoodRecipe,
  createFoodMerchantTag, createStoredValue, createStoredValueTxn,
  deleteFoodMerchant, deleteFoodMerchantTag, deleteFoodOffer,
  deleteFoodRecipe, listFoodMerchants, listFoodMerchantTags, listFoodOffers, listFoodRecipes,
  listRecipeCategories, listStoredValues, listStoredValueTxns, lowPriceCalendar,
  todayRecommendations, updateFoodMerchant, updateFoodMerchantTag, updateFoodOffer, updateFoodRecipe, copyFoodRecipe,
  updateStoredValue,
} from '@/api/food'
import type {
  CalendarDay, FoodBranch, FoodMerchant, FoodMerchantTag, FoodOffer, FoodRecipe, RecipeCategory, StoredValue, StoredValueTxn,
} from '@/types/food'
import GeoView from './GeoView.vue'
import UtensilsView from './UtensilsView.vue'
import ItemsView from './ItemsView.vue'
import HistoryView from './HistoryView.vue'
import { measureDistance } from '@/api/geo'
import type { GeoPoint } from '@/types/geo'

const tabs = [
  { label: '今日推荐', value: 'today' },
  { label: '低价日历', value: 'calendar' },
  { label: '店铺', value: 'merchants' },
  { label: '优惠', value: 'offers' },
  { label: '历史', value: 'history' },
  { label: '储值', value: 'stored' },
  { label: '菜谱', value: 'recipes' },
  { label: '厨具', value: 'utensils' },
  { label: '食材调料', value: 'items' },
  { label: '地图', value: 'geo' },
]
const route = useRoute()
const initialTab = typeof route.query.tab === 'string' && tabs.some((t) => t.value === route.query.tab)
  ? route.query.tab
  : 'today'
const activeTab = ref(initialTab)
const loading = ref(false)
const today = ref<FoodOffer[]>([])
const todayDayPart = ref('')
const todayDate = ref(new Date().toISOString().slice(0, 10))
const calendar = ref<CalendarDay[]>([])
const calendarFrom = ref(new Date().toISOString().slice(0, 10))
const calendarTo = ref(new Date(Date.now() + 29 * 86400000).toISOString().slice(0, 10))
const merchants = ref<FoodMerchant[]>([])
const merchantKeyword = ref('')
const offers = ref<FoodOffer[]>([])
const offerKeyword = ref('')
const offerChannel = ref('')
const offerDayPart = ref('')
const offerPage = ref(1)
const offerTotal = ref(0)
const myLocation = ref<GeoPoint | null>(null)
const offerDistances = ref<Record<number, number>>({})
const locating = ref(false)
const storedValues = ref<StoredValue[]>([])
const txns = ref<StoredValueTxn[]>([])
const txnDrawer = ref(false)
const txnCard = ref<StoredValue | null>(null)
const recipes = ref<FoodRecipe[]>([])
const recipeKeyword = ref('')
const recipeCategories = ref<RecipeCategory[]>([])
const recipeCategoryID = ref<number | ''>('')
const recipeTemplateFilter = ref<'all' | 'only' | 'none'>('all')
const recipeCategoryOptions = computed(() => [
  { label: '全部分类', value: '' },
  ...recipeCategories.value.map((c) => ({ label: c.name, value: c.id })),
])
const recipeTemplateOptions = [
  { label: '全部菜谱', value: 'all' },
  { label: '仅模板', value: 'only' },
  { label: '非模板', value: 'none' },
]

const dayPartOptions = [
  { label: '早餐', value: 'breakfast' }, { label: '午餐', value: 'lunch' },
  { label: '晚餐', value: 'dinner' }, { label: '夜宵', value: 'late_night' },
]
const channelOptions = [
  { label: '团购', value: 'groupbuy' }, { label: '外卖', value: 'delivery' }, { label: '到店', value: 'dinein' },
]
const dayScopeOptions = [
  { label: '不限', value: 'any' }, { label: '工作日', value: 'workday' },
  { label: '周末', value: 'weekend' }, { label: '节假日', value: 'holiday' },
]
const weekdayOptions = [1, 2, 3, 4, 5, 6, 7].map((v) => ({ label: `周${['一','二','三','四','五','六','日'][v - 1]}`, value: v }))
const txnTypeOptions = [
  { label: '充值', value: 'recharge' }, { label: '赠金', value: 'bonus' }, { label: '消费', value: 'consume' },
  { label: '退款', value: 'refund' }, { label: '退卡', value: 'withdraw' }, { label: '调整', value: 'adjust' },
]
const merchantOptions = computed(() => merchants.value.map((m) => ({ label: m.name, value: m.id })))

const tagTypeOptions = [
  { label: '优点', value: 'pro' }, { label: '缺点', value: 'con' },
]
const merchantDialog = ref(false)
const branchDialog = ref(false)
const tagDialog = ref(false)
const offerDialog = ref(false)
const storedDialog = ref(false)
const txnDialog = ref(false)
const recipeDialog = ref(false)
const tagMerchant = ref<FoodMerchant | null>(null)
const merchantTags = ref<FoodMerchantTag[]>([])
const tagForm = reactive<any>({ id: 0, tag_type: 'pro', tag: '', sort_order: 0 })
const savingTag = ref(false)
const merchantForm = reactive<any>({ id: 0, name: '', category: '', rating: 0, address_default: '' })
const merchantPros = ref('')
const merchantCons = ref('')
const branchForm = reactive<any>({ merchant_id: 0, name: '', province: '', city: '', district: '', address: '', lat: null, lng: null })
const offerForm = reactive<any>({ merchant_id: null, title: '', platform: '', price: 0, original_price: 0, channel: 'groupbuy', valid_from: '', valid_to: '' })
const offerRule = reactive<any>({ weekday: [1,2,3,4,5], day_part: ['lunch','dinner'], day_scope: 'workday' })
const storedForm = reactive<any>({ id: 0, merchant_id: null, card_name: '', principal: 0, bonus: 0, currency: 'CNY', expire_at: '', status: 'active', note: '' })
const savingStored = ref(false)
const txnForm = reactive<any>({ txn_type: 'consume', amount: 0, note: '' })
const txnCardID = ref(0)
const recipeForm = reactive<any>({ name: '', base_servings: 1, description: '' })

async function loadAll() {
  loading.value = true
  try {
    await Promise.all([loadMerchants(), loadToday(), loadCalendar(), loadOffers(), loadStored(), loadRecipes(), loadRecipeCategories()])
  } catch (e: any) {
    NKMessage.error(e.message || '加载美食失败')
  } finally {
    loading.value = false
  }
}

async function loadToday() {
  try {
    today.value = (await todayRecommendations({ date: todayDate.value, day_part: todayDayPart.value })).data || []
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadCalendar() {
  try {
    calendar.value = (await lowPriceCalendar({ from: calendarFrom.value, to: calendarTo.value })).data || []
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadMerchants() {
  try {
    const res = await listFoodMerchants({ keyword: merchantKeyword.value, page_size: 100 })
    merchants.value = res.data.items || []
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadOffers() {
  try {
    const res = await listFoodOffers({
      page: offerPage.value, page_size: 20, keyword: offerKeyword.value,
      channel: offerChannel.value, day_part: offerDayPart.value,
    })
    offers.value = res.data.items || []
    offerTotal.value = res.data.total || 0
  } catch (e: any) { NKMessage.error(e.message) }
}
function distanceText(id: number) {
  const meters = offerDistances.value[id]
  if (meters == null) return '—'
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`
}
function locateMe(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('浏览器不支持定位')); return }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new Error(err.message || '定位失败')),
      { timeout: 8000 },
    )
  })
}
async function sortByDistance() {
  locating.value = true
  try {
    if (!myLocation.value) myLocation.value = await locateMe()
    const origin = myLocation.value
    if (!origin) throw new Error('定位失败')
    localStorage.setItem('food-my-location', JSON.stringify(origin))
    const candidates = offers.value.filter((o) => o.lat != null && o.lng != null)
    if (!candidates.length) { NKMessage.warning('当前优惠没有门店坐标'); return }
    const res = await measureDistance(
      candidates.map((o) => ({ lat: o.lat as number, lng: o.lng as number })),
      origin,
      'driving',
    )
    const map: Record<number, number> = {}
    for (const d of res.data || []) {
      const offer = candidates[d.origin_index]
      if (offer) map[offer.id] = d.distance_meters
    }
    offerDistances.value = map
    offers.value = [...offers.value].sort(
      (a, b) => (map[a.id] ?? Number.MAX_SAFE_INTEGER) - (map[b.id] ?? Number.MAX_SAFE_INTEGER),
    )
    NKMessage.success('已按距离排序')
  } catch (e: any) { NKMessage.error(e.message || '距离计算失败') }
  finally { locating.value = false }
}
function clearDistance() {
  myLocation.value = null
  offerDistances.value = {}
  localStorage.removeItem('food-my-location')
  void loadOffers()
}
async function loadStored() {
  try { storedValues.value = (await listStoredValues()).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function loadRecipeCategories() {
  try { recipeCategories.value = (await listRecipeCategories()).data || [] } catch { recipeCategories.value = [] }
}
async function loadRecipes() {
  try {
    const params: Record<string, any> = { keyword: recipeKeyword.value, page_size: 100 }
    if (recipeCategoryID.value !== '') params.category_id = recipeCategoryID.value
    if (recipeTemplateFilter.value !== 'all') params.is_template = recipeTemplateFilter.value === 'only'
    const res = await listFoodRecipes(params)
    recipes.value = res.data.items || []
  } catch (e: any) { NKMessage.error(e.message) }
}
async function duplicateRecipe(r: FoodRecipe) {
  try {
    await copyFoodRecipe(r.id)
    await loadRecipes()
    NKMessage.success('已复制菜谱')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function saveAsTemplate(r: FoodRecipe) {
  try {
    const copied = await copyFoodRecipe(r.id)
    await updateFoodRecipe(copied.data.id, { name: `${r.name} 模板`, is_template: true })
    await loadRecipes()
    NKMessage.success('已保存为模板')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function createFromTemplate(r: FoodRecipe) {
  try {
    const copied = await copyFoodRecipe(r.id)
    await updateFoodRecipe(copied.data.id, { name: r.name.replace(/ 模板$/, '') + ' 副本', is_template: false })
    await loadRecipes()
    NKMessage.success('已从模板创建草稿')
  } catch (e: any) { NKMessage.error(e.message) }
}

function openMerchant(m?: FoodMerchant) {
  Object.assign(merchantForm, m ? { ...m } : { id: 0, name: '', category: '', rating: 0, address_default: '' })
  merchantPros.value = (m?.pros || []).join(',')
  merchantCons.value = (m?.cons || []).join(',')
  merchantDialog.value = true
}
async function saveMerchant() {
  const payload = {
    ...merchantForm,
    pros: merchantPros.value.split(',').map((s) => s.trim()).filter(Boolean),
    cons: merchantCons.value.split(',').map((s) => s.trim()).filter(Boolean),
  }
  try {
    if (merchantForm.id) await updateFoodMerchant(merchantForm.id, payload)
    else await createFoodMerchant(payload)
    merchantDialog.value = false
    await loadMerchants()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeMerchant(m: FoodMerchant) {
  if (!confirm(`删除店铺 ${m.name}？`)) return
  try { await deleteFoodMerchant(m.id); await loadMerchants() } catch (e: any) { NKMessage.error(e.message) }
}
function resetTagForm() {
  Object.assign(tagForm, { id: 0, tag_type: 'pro', tag: '', sort_order: merchantTags.value.length })
}
function openTags(m: FoodMerchant) {
  tagMerchant.value = m
  merchantTags.value = []
  resetTagForm()
  tagDialog.value = true
  loadTags(m)
}
async function loadTags(m?: FoodMerchant | null) {
  if (!m) return
  try {
    merchantTags.value = (await listFoodMerchantTags({ merchant_id: m.id })).data || []
  } catch (e: any) { NKMessage.error(e.message) }
}
async function refreshAfterTagChange() {
  await loadTags(tagMerchant.value)
  await loadMerchants()
}
function editTag(t: FoodMerchantTag) {
  Object.assign(tagForm, { id: t.id, tag_type: t.tag_type || 'pro', tag: t.tag, sort_order: t.sort_order })
}
async function saveTag() {
  if (!tagMerchant.value) return
  const tag = String(tagForm.tag || '').trim()
  if (!tag) { NKMessage.error('请填写标签内容'); return }
  savingTag.value = true
  try {
    const payload = {
      tag_type: tagForm.tag_type || 'pro',
      tag,
      sort_order: Number(tagForm.sort_order) || 0,
    }
    if (tagForm.id) await updateFoodMerchantTag(tagForm.id, payload)
    else await createFoodMerchantTag({ merchant_id: tagMerchant.value.id, ...payload })
    resetTagForm()
    await refreshAfterTagChange()
    NKMessage.success('标签已保存')
  } catch (e: any) { NKMessage.error(e.message) } finally { savingTag.value = false }
}
async function removeTag(t: FoodMerchantTag) {
  if (!confirm(`删除标签「${t.tag}」？`)) return
  try {
    await deleteFoodMerchantTag(t.id)
    if (tagForm.id === t.id) resetTagForm()
    await refreshAfterTagChange()
    NKMessage.success('标签已删除')
  } catch (e: any) { NKMessage.error(e.message) }
}
function openBranch(m: FoodMerchant) {
  Object.assign(branchForm, { merchant_id: m.id, name: m.name + ' 分店', province: '', city: '', district: '', address: '', lat: null, lng: null })
  branchDialog.value = true
}
async function saveBranch() {
  try {
    await createFoodBranch(branchForm)
    branchDialog.value = false
    NKMessage.success('分店已添加')
  } catch (e: any) { NKMessage.error(e.message) }
}
function openOffer(o?: FoodOffer) {
  const rule = o?.rules?.[0]
  Object.assign(offerForm, o ? {
    id: o.id, merchant_id: o.merchant_id, branch_id: o.branch_id, title: o.title,
    platform: o.platform, price: o.price, original_price: o.original_price, channel: o.channel,
    valid_from: o.valid_from ? String(o.valid_from).slice(0, 10) : '',
    valid_to: o.valid_to ? String(o.valid_to).slice(0, 10) : '',
  } : {
    id: 0, merchant_id: merchants.value[0]?.id || null, branch_id: null, title: '', platform: '',
    price: 0, original_price: 0, channel: 'groupbuy', valid_from: '', valid_to: '',
  })
  Object.assign(offerRule, {
    weekday: rule?.weekday?.length ? rule.weekday : [1, 2, 3, 4, 5],
    day_part: rule?.day_part?.length ? rule.day_part : ['lunch', 'dinner'],
    day_scope: rule?.day_scope || 'workday',
  })
  offerDialog.value = true
}
async function saveOffer() {
  if (!offerForm.merchant_id || !offerForm.title) { NKMessage.error('请选择店铺并填写标题'); return }
  try {
    if (offerForm.id) await updateFoodOffer(offerForm.id, { ...offerForm, rules: [offerRule] })
    else await createFoodOffer({ ...offerForm, rules: [offerRule] })
    offerDialog.value = false
    await loadOffers()
    NKMessage.success('优惠已保存')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeOffer(o: FoodOffer) {
  if (!confirm(`删除优惠 ${o.title}？`)) return
  try { await deleteFoodOffer(o.id); await loadOffers() } catch (e: any) { NKMessage.error(e.message) }
}
function openStored(s?: StoredValue) {
  Object.assign(storedForm, s ? {
    id: s.id,
    merchant_id: s.merchant_id,
    card_name: s.card_name,
    principal: s.principal,
    bonus: s.bonus,
    currency: s.currency || 'CNY',
    expire_at: s.expire_at ? String(s.expire_at).slice(0, 10) : '',
    status: s.status || 'active',
    note: s.note || '',
  } : {
    id: 0,
    merchant_id: merchants.value[0]?.id || null,
    card_name: '', principal: 0, bonus: 0,
    currency: 'CNY', expire_at: '', status: 'active', note: '',
  })
  storedDialog.value = true
}
async function saveStored() {
  if (!storedForm.merchant_id || !storedForm.card_name) { NKMessage.error('请选择店铺并填写卡名称'); return }
  savingStored.value = true
  try {
    const payload = {
      merchant_id: storedForm.merchant_id,
      card_name: storedForm.card_name,
      principal: Number(storedForm.principal) || 0,
      bonus: Number(storedForm.bonus) || 0,
      currency: storedForm.currency || 'CNY',
      expire_at: storedForm.expire_at || undefined,
      status: storedForm.status || 'active',
      note: storedForm.note || '',
    }
    if (storedForm.id) await updateStoredValue(storedForm.id, payload)
    else await createStoredValue(payload)
    storedDialog.value = false
    await loadStored()
    NKMessage.success('储值卡已保存')
  } catch (e: any) { NKMessage.error(e.message) }
  finally { savingStored.value = false }
}
async function loadTxns(s: StoredValue) {
  try { txns.value = (await listStoredValueTxns(s.id)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function openHistory(s: StoredValue) {
  txnCard.value = s
  txnDrawer.value = true
  await loadTxns(s)
}
function openTxn(s: StoredValue) {
  txnCardID.value = s.id
  txnCard.value = s
  Object.assign(txnForm, { txn_type: 'consume', amount: 0, note: '' })
  txnDialog.value = true
}
async function saveTxn() {
  try {
    await createStoredValueTxn(txnCardID.value, txnForm)
    txnDialog.value = false
    await loadStored()
    if (txnCard.value) {
      const fresh = storedValues.value.find((s) => s.id === txnCard.value?.id)
      if (fresh) txnCard.value = fresh
      await loadTxns(txnCard.value)
    }
    NKMessage.success('已提交')
  } catch (e: any) { NKMessage.error(e.message) }
}
function openRecipe() {
  Object.assign(recipeForm, { name: '', base_servings: 1, description: '' })
  recipeDialog.value = true
}
async function saveRecipe() {
  if (!recipeForm.name) { NKMessage.error('菜谱名称不能为空'); return }
  try {
    await createFoodRecipe(recipeForm)
    recipeDialog.value = false
    await loadRecipes()
    NKMessage.success('菜谱已保存')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeRecipe(r: FoodRecipe) {
  if (!confirm(`删除菜谱 ${r.name}？`)) return
  try { await deleteFoodRecipe(r.id); await loadRecipes() } catch (e: any) { NKMessage.error(e.message) }
}

function ruleText(o: FoodOffer): string {
  const r = o.rules?.[0]
  if (!r) return '不限'
  const weekdays = (r.weekday || []).map((v) => `周${['一','二','三','四','五','六','日'][v - 1]}`).join('、')
  const parts = (r.day_part || []).map((v) => dayPartOptions.find((x) => x.value === v)?.label || v).join('、')
  const scope = dayScopeOptions.find((x) => x.value === r.day_scope)?.label || r.day_scope
  return [weekdays || '每天', parts, scope].filter(Boolean).join(' · ')
}
function channelLabel(v: string) { return channelOptions.find((x) => x.value === v)?.label || v }
function txnLabel(v: string) { return txnTypeOptions.find((x) => x.value === v)?.label || v }
const storedStatusMap: Record<string, string> = { active: '生效中', expired: '已过期', used_up: '已用完', closed: '已停用' }
const recipeStatusMap: Record<string, string> = { draft: '草稿', published: '已发布', archived: '已归档' }
function storedStatusLabel(v: string) { return storedStatusMap[v] || v }
function recipeStatusLabel(v: string) { return recipeStatusMap[v] || v }
function formatDuration(sec: number) {
  if (!sec) return '0 分钟'
  const h = Math.floor(sec / 3600)
  const m = Math.round((sec % 3600) / 60)
  return h ? `${h} 小时 ${m} 分钟` : `${m} 分钟`
}
function storedExpiryTag(s: StoredValue): { label: string; type: 'danger' | 'warning' } | null {
  if (s.status !== 'active' || !s.expire_at || Number(s.balance) <= 0) return null
  const exp = new Date(String(s.expire_at).slice(0, 10) + 'T00:00:00')
  if (Number.isNaN(exp.getTime())) return null
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((exp.getTime() - today.getTime()) / 86400000)
  if (days < 0) return { label: `已过期 ${-days} 天`, type: 'danger' }
  if (days === 0) return { label: '今天到期', type: 'warning' }
  if (days <= 30) return { label: `${days} 天后到期`, type: 'warning' }
  return null
}
function offerExpired(o: FoodOffer): boolean {
  if (!o.valid_to) return false
  const exp = new Date(String(o.valid_to).slice(0, 10) + 'T23:59:59')
  if (Number.isNaN(exp.getTime())) return false
  return o.status === 'active' && exp.getTime() < Date.now()
}
function dateTime(v?: string) { return v ? v.replace('T', ' ').slice(0, 16) : '-' }

onMounted(() => {
  try {
    const raw = localStorage.getItem('food-my-location')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (typeof parsed?.lat === 'number' && typeof parsed?.lng === 'number') {
        myLocation.value = { lat: parsed.lat, lng: parsed.lng }
      }
    }
  } catch { /* ignore */ }
  loadAll()
})
</script>

<style lang="scss" scoped>
.food-page { display: flex; flex-direction: column; gap: 16px; }
.food-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.food-title { margin: 0; font-size: $nk-font-size-xl; font-weight: $nk-font-weight-semibold; color: $nk-color-neutral-900; }
.food-subtitle { margin-top: 4px; color: $nk-color-neutral-500; font-size: $nk-font-size-sm; }
.food-actions { display: flex; gap: 8px; }
.food-toolbar { display: flex; gap: 8px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.food-spacer { flex: 1; }
.food-muted { color: $nk-color-neutral-500; font-size: 12px; }
.food-inline { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.food-link { color: $nk-color-primary-600; font-size: 12px; }
.food-empty { text-align: center; padding: 30px 0; }
.food-rec-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.food-rec-card, .food-stored-card, .food-recipe-card { padding: 14px; display: flex; flex-direction: column; gap: 6px; }
.food-rec-card__head { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
.food-rec-card__price { font-size: 18px; font-weight: $nk-font-weight-bold; color: $nk-color-error; }
.food-rec-card__price del { margin-left: 8px; font-size: 12px; color: $nk-color-neutral-400; font-weight: normal; }
.food-stored-card__balance { font-size: 22px; font-weight: $nk-font-weight-bold; color: $nk-color-primary-600; }
.food-recipe-card__meta { font-size: 12px; color: $nk-color-neutral-600; }
.food-calendar { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
.food-day { min-height: 130px; padding: 10px; border: 1px solid $nk-color-neutral-100; border-radius: 8px; background: $nk-color-neutral-0; display: flex; flex-direction: column; gap: 4px; }
.food-day--empty { background: $nk-color-neutral-50; opacity: 0.7; }
.food-day--holiday { border-color: color-mix(in srgb, $nk-color-error 35%, $nk-color-neutral-100); background: color-mix(in srgb, $nk-color-error 4%, $nk-color-neutral-0); }
.food-day--adjusted { border-color: color-mix(in srgb, $nk-color-warning 40%, $nk-color-neutral-100); }
.food-day__head { display: flex; align-items: center; justify-content: space-between; gap: 4px; flex-wrap: wrap; }
.food-day__date { font-weight: $nk-font-weight-semibold; }
.food-day__week { color: $nk-color-neutral-500; font-size: 12px; }
.food-day__price { color: $nk-color-error; font-weight: $nk-font-weight-bold; font-size: 18px; }
.food-day__title { font-size: 12px; color: $nk-color-neutral-700; }
.food-day__platform { font-size: 11px; color: $nk-color-neutral-500; }
.food-table { width: 100%; border-collapse: collapse; font-size: $nk-font-size-sm; }
.food-table th, .food-table td { padding: 10px 8px; border-bottom: 1px solid $nk-color-neutral-100; text-align: left; vertical-align: top; }
.food-table th { color: $nk-color-neutral-500; font-weight: $nk-font-weight-medium; white-space: nowrap; }
.food-rules { max-width: 220px; color: $nk-color-neutral-600; font-size: 12px; }
.food-pagination { display: flex; justify-content: flex-end; margin-top: 12px; }
.food-txn-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid $nk-color-neutral-100; margin-bottom: 8px; }
.food-card-title { font-weight: $nk-font-weight-semibold; margin-bottom: 8px; }
.food-list-row { display: flex; justify-content: space-between; gap: 8px; padding: 6px 0; border-bottom: 1px dashed $nk-color-neutral-100; font-size: 12px; }
.food-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 900px) {
  .food-calendar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .food-form { grid-template-columns: 1fr; }
}
</style>
