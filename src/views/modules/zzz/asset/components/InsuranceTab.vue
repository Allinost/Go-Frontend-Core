<template>
  <div>
    <div class="asset-toolbar">
      <span class="asset-muted">保单 · 被保人 · 缴费计划</span>
      <div class="asset-toolbar__spacer" />
      <NkButton v-if="can('asset.insurance', 'create')" size="sm" type="primary" @click="openPolicy()">新建保单</NkButton>
    </div>
    <NkCard>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>保单</th><th>保险机构</th><th>保费</th><th>频率</th><th>下次缴费</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="p in policies" :key="p.id">
              <td>{{ p.name }}<div class="asset-muted">{{ p.policy_no || '-' }} · {{ p.insured_name || '-' }}</div></td>
              <td>{{ p.insurer || '-' }}</td>
              <td>{{ moneyText(p.premium_amount) }} {{ p.currency }}</td>
              <td>{{ frequencyLabel(p.payment_frequency) }}</td>
              <td>{{ p.next_payment_date ? p.next_payment_date.slice(0, 10) : '-' }}</td>
              <td><NkTag size="sm" :type="p.status === 'active' ? 'success' : 'neutral'">{{ p.status }}</NkTag></td>
              <td>
                <NkButton v-if="can('asset.insurance', 'update')" size="sm" variant="ghost" @click="openPolicy(p)">编辑</NkButton>
                <NkButton size="sm" variant="ghost" @click="openPremiums(p)">缴费</NkButton>
                <NkButton v-if="can('asset.insurance', 'delete')" size="sm" variant="ghost" type="danger" @click="removePolicy(p)">删除</NkButton>
                <span v-if="!can('asset.insurance', 'update') && !can('asset.insurance', 'delete')" class="asset-muted">—</span>
              </td>
            </tr>
            <tr v-if="policies.length === 0"><td colspan="7" class="asset-empty"><NkEmpty description="暂无保单" /></td></tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkDialog v-model:visible="policyDialog" :title="policyForm.id ? '编辑保单' : '新建保单'" :width="760" :loading="saving" confirm-text="保存" @confirm="savePolicy">
      <div class="asset-form asset-form--triple">
        <NkInput v-model="policyForm.name" label="保单名称" placeholder="请输入保单名称" />
        <NkInput v-model="policyForm.policy_no" label="保单号" placeholder="可选" />
        <NkInput v-model="policyForm.insurer" label="保险机构" placeholder="请输入保险机构" />
        <NkInput v-model="policyForm.policy_type" label="险种" placeholder="如 重疾险 / 医疗险" />
        <NkInput v-model="policyForm.insured_name" label="被保人" placeholder="可选" />
        <NkInput v-model="policyForm.beneficiary" label="受益人" placeholder="可选" />
        <NkInput v-model="policyForm.coverage_amount" label="保额" placeholder="0" />
        <NkInput v-model="policyForm.premium_amount" label="每期保费" placeholder="0" />
        <NkSelect v-model="policyForm.currency" :options="currencyOptions" label="币种" />
        <NkSelect v-model="policyForm.payment_frequency" :options="frequencyOptions" label="缴费频率" />
        <NkInput v-model="policyForm.start_date" label="起保日" placeholder="YYYY-MM-DD" />
        <NkInput v-model="policyForm.end_date" label="到期日" placeholder="YYYY-MM-DD" />
        <NkInput v-model="policyForm.next_payment_date" label="下次缴费日" placeholder="YYYY-MM-DD" />
        <NkInput v-model.number="policyForm.reminder_days" type="number" label="提前提醒天数" placeholder="30" />
        <div class="asset-field">
          <span class="asset-field__label">净资产</span>
          <label class="asset-check"><NkSwitch v-model="policyForm.include_in_net_worth" size="sm" /> 计入净资产</label>
        </div>
        <NkInput v-model="policyForm.note" label="备注" placeholder="可选" class="asset-field--full" />
        <div class="asset-attachments">
          <div class="asset-muted">保单附件</div>
          <div v-for="(a, i) in policyForm.attachments || []" :key="a.path || i" class="asset-attachment">
            <a :href="downloadFile(a.path)" target="_blank" rel="noopener">{{ a.name || a.path }}</a>
            <a class="asset-link" @click="removeAttachment(i)">移除</a>
          </div>
          <NkButton size="sm" variant="ghost" :loading="uploading" @click="pickAttachment">上传附件</NkButton>
          <input ref="attachmentInput" type="file" style="display: none" @change="handleAttachment" />
        </div>
      </div>
    </NkDialog>

    <NkDialog v-model:visible="premiumDialog" :title="`缴费 · ${selectedPolicy?.name || ''}`" :width="640">
      <div class="asset-toolbar">
        <NkInput v-if="can('asset.insurance', 'update')" v-model.number="generateCount" type="number" placeholder="生成期数" style="width: 120px" />
        <NkButton v-if="can('asset.insurance', 'update')" size="sm" @click="generate">生成缴费计划</NkButton>
        <div class="asset-toolbar__spacer" />
        <NkButton size="sm" variant="ghost" @click="loadPremiums">刷新</NkButton>
      </div>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>期次</th><th>到期</th><th>金额</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="p in premiums" :key="p.id">
              <td>#{{ p.period_no }}</td>
              <td>{{ p.due_date.slice(0, 10) }}</td>
              <td>{{ moneyText(p.amount) }} {{ p.currency }}</td>
              <td><NkTag size="sm" :type="p.status === 'paid' ? 'success' : p.status === 'overdue' ? 'danger' : 'warning'">{{ p.status }}</NkTag></td>
              <td><NkButton v-if="p.status !== 'paid' && can('asset.insurance', 'update')" size="sm" variant="ghost" @click="openPay(p)">缴费</NkButton><span v-else class="asset-muted">—</span></td>
            </tr>
            <tr v-if="premiums.length === 0"><td colspan="5" class="asset-empty"><NkEmpty description="暂无缴费计划" /></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer><NkButton variant="outline" @click="premiumDialog = false">关闭</NkButton></template>
    </NkDialog>

    <NkDialog v-model:visible="payDialog" title="缴纳保费" :width="480" :loading="saving" confirm-text="确认缴费" @confirm="pay">
      <div class="asset-form">
        <NkSelect v-model="payForm.account_id" :options="accountOptions" label="付款账户" placeholder="请选择付款账户" class="asset-field--full" />
        <NkInput v-model="payForm.paid_date" label="缴费日期" placeholder="YYYY-MM-DD" />
        <NkInput v-model="payForm.note" label="备注" placeholder="可选" />
      </div>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  createInsurancePolicy, deleteInsurancePolicy, generateInsurancePremiums,
  listInsurancePolicies, listInsurancePremiums, payInsurancePremium, updateInsurancePolicy,
} from '@/api/asset'
import { downloadFile, uploadFile } from '@/api/rustfs'
import type { InsurancePolicy, InsurancePremium } from '@/types/asset'

const s: any = inject('assetTabState')
const can = s.can
const policies = ref<InsurancePolicy[]>([])
const premiums = ref<InsurancePremium[]>([])
const selectedPolicy = ref<InsurancePolicy | null>(null)
const policyDialog = ref(false)
const premiumDialog = ref(false)
const payDialog = ref(false)
const generateCount = ref(1)
const uploading = ref(false)
const saving = ref(false)
const attachmentInput = ref<HTMLInputElement | null>(null)
const policyForm = reactive<any>({ id: 0, name: '', policy_no: '', insurer: '', policy_type: '', insured_name: '', beneficiary: '', coverage_amount: '', premium_amount: '', currency: 'CNY', payment_frequency: 'yearly', start_date: '', end_date: '', next_payment_date: '', include_in_net_worth: false, reminder_days: 30, note: '', attachments: [] })
const payForm = reactive<any>({ premium_id: 0, account_id: 0, paid_date: '', note: '' })

const frequencyOptions = [
  { label: '每月', value: 'monthly' }, { label: '每季', value: 'quarterly' },
  { label: '每年', value: 'yearly' }, { label: '一次性', value: 'once' },
]
const currencyOptions = [{ label: 'CNY', value: 'CNY' }, { label: 'USD', value: 'USD' }]
const accountOptions = computed(() => (s.accounts || [])
  .filter((a: any) => !a.deleted && a.include_in_assets && a.name !== '期初余额科目'
    && (a.currency === 'CNY' || a.currency === 'USD') && a.account_type !== 'expense' && a.account_type !== 'revenue')
  .map((a: any) => ({ label: `${a.name} (${a.currency} ${a.balance})`, value: a.id })))

function moneyText(v?: string | number) {
  return Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function frequencyLabel(v: string) {
  return frequencyOptions.find((o) => o.value === v)?.label || v
}

async function load() {
  try { policies.value = (await listInsurancePolicies()).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
function openPolicy(p?: InsurancePolicy) {
  Object.assign(policyForm, p
    ? {
        ...p,
        start_date: p.start_date ? p.start_date.slice(0, 10) : '',
        end_date: p.end_date ? p.end_date.slice(0, 10) : '',
        next_payment_date: p.next_payment_date ? p.next_payment_date.slice(0, 10) : '',
      }
    : { id: 0, name: '', policy_no: '', insurer: '', policy_type: '', insured_name: '', beneficiary: '', coverage_amount: '', premium_amount: '', currency: 'CNY', payment_frequency: 'yearly', start_date: '', end_date: '', next_payment_date: '', include_in_net_worth: false, reminder_days: 30, note: '', attachments: [] })
  policyForm.attachments = Array.isArray(policyForm.attachments) ? [...policyForm.attachments] : []
  policyDialog.value = true
}
function pickAttachment() {
  attachmentInput.value?.click()
}
async function handleAttachment(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const res = await uploadFile(file, `insurance/${Date.now()}-${file.name}`)
    const data = res.data
    policyForm.attachments = [
      ...(policyForm.attachments || []),
      { name: data.name, path: data.path, size: data.size, content_type: data.content_type },
    ]
    NKMessage.success('附件已上传')
  } catch (e: any) { NKMessage.error(e.message) } finally {
    uploading.value = false
    input.value = ''
  }
}
function removeAttachment(index: number) {
  policyForm.attachments = (policyForm.attachments || []).filter((_: any, i: number) => i !== index)
}

async function savePolicy() {
  saving.value = true
  try {
    if (policyForm.id) await updateInsurancePolicy(policyForm.id, policyForm)
    else await createInsurancePolicy(policyForm)
    policyDialog.value = false
    await load()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
async function removePolicy(p: InsurancePolicy) {
  if (!confirm(`删除保单 ${p.name}？`)) return
  try { await deleteInsurancePolicy(p.id); await load(); NKMessage.success('已删除') } catch (e: any) { NKMessage.error(e.message) }
}
async function openPremiums(p: InsurancePolicy) {
  selectedPolicy.value = p
  premiumDialog.value = true
  await loadPremiums()
}
async function loadPremiums() {
  if (!selectedPolicy.value) return
  try { premiums.value = (await listInsurancePremiums({ policy_id: selectedPolicy.value.id })).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function generate() {
  if (!selectedPolicy.value) return
  try {
    await generateInsurancePremiums(selectedPolicy.value.id, { count: generateCount.value || 1 })
    await loadPremiums()
    await load()
    NKMessage.success('已生成缴费计划')
  } catch (e: any) { NKMessage.error(e.message) }
}
function openPay(p: InsurancePremium) {
  payForm.premium_id = p.id
  const accounts = (s.accounts || []).filter((a: any) => a.include_in_assets && a.name !== '期初余额科目')
  const matched = accounts.find((a: any) => a.currency === p.currency)
    || accounts.find((a: any) => a.currency === 'CNY')
  payForm.account_id = matched?.id || accountOptions.value[0]?.value || 0
  payForm.paid_date = new Date().toISOString().slice(0, 10)
  payForm.note = ''
  payDialog.value = true
}
async function pay() {
  if (!payForm.account_id) { NKMessage.warning('请选择付款账户'); return }
  saving.value = true
  try {
    await payInsurancePremium(payForm.premium_id, { ...payForm })
    payDialog.value = false
    await loadPremiums()
    await load()
    NKMessage.success('已缴费并入账')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
onMounted(load)
</script>
