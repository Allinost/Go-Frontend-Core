<template>
  <div class="rb-page">
    <div class="rb-header">
      <div>
        <div class="rb-back" @click="$router.push('/modules/zzz/food')">← 返回美食管理</div>
        <h2 class="rb-title">{{ recipe?.name || '菜谱构建器' }}</h2>
        <div class="rb-subtitle">
          {{ recipe?.status }} · 基准 {{ recipe?.base_servings || 1 }} 人份 ·
          总耗时 {{ formatDuration(graphData?.total_duration_seconds || 0) }} ·
          成本 ¥{{ graphData?.recipe?.total_cost ?? 0 }}
        </div>
      </div>
      <div class="rb-actions">
        <NkSelect v-model="targetServings" :options="servingOptions" size="sm" style="width: 100px" @change="openScale" />
        <NkButton size="sm" variant="ghost" :loading="saving" @click="save">保存</NkButton>
        <NkButton size="sm" variant="ghost" @click="validateGraph">校验</NkButton>
        <NkButton size="sm" variant="ghost" @click="openVersions">版本 v{{ recipe?.version_no || 1 }}</NkButton>
        <NkButton size="sm" type="primary" :loading="publishing" @click="openPublish">发布</NkButton>
      </div>
    </div>

    <div class="rb-toolbar">
      <NkButton size="sm" @click="openStep">+ 厨具步骤</NkButton>
      <NkButton size="sm" @click="openItem">+ 食材/调料</NkButton>
      <NkButton size="sm" @click="openSubrecipe">+ 子菜谱</NkButton>
      <NkButton size="sm" variant="ghost" type="danger" @click="removeSelected">删除选中</NkButton>
      <NkButton size="sm" variant="ghost" :disabled="historyIndex <= 0" @click="undo">撤销</NkButton>
      <NkButton size="sm" variant="ghost" :disabled="historyIndex >= history.length - 1" @click="redo">重做</NkButton>
      <NkButton size="sm" variant="ghost" @click="autoLayout">自动布局</NkButton>
      <div class="rb-spacer" />
      <span class="rb-muted">连线类型</span>
      <NkSelect v-model="edgeMode" :options="edgeTypeOptions" size="sm" style="width: 130px" />
      <span class="rb-hint">拖动节点右侧圆点连线；input 边从食材节点连到步骤</span>
    </div>

    <div v-if="graphData?.warnings?.length" class="rb-warnings">
      <div v-for="w in graphData?.warnings" :key="w">{{ w }}</div>
    </div>
    <div v-if="validationErrors.length" class="rb-errors">
      <div v-for="e in validationErrors" :key="e">· {{ e }}</div>
    </div>
    <div v-if="graphData?.critical_path?.length" class="rb-path">
      关键路径：{{ graphData.critical_path.join(' → ') }}
    </div>

    <div class="rb-body">
      <div ref="canvasRef" class="rb-canvas" />

      <aside v-if="selectedNode" class="rb-panel">
        <div class="rb-panel__title">节点属性 · {{ selectedNode.node_type }}</div>
        <NkInput v-model="nodeForm.name" size="sm" placeholder="节点名称" />
        <template v-if="selectedNode.node_type === 'step'">
          <NkSelect v-model="nodeForm.utensil_id" :options="utensilOptions" size="sm" placeholder="厨具" filterable @change="loadNodeFunctions" />
          <NkSelect v-model="nodeForm.function_id" :options="functionOptions" size="sm" placeholder="功能" filterable />
          <NkInput v-model.number="nodeForm.duration_seconds" type="number" size="sm" placeholder="耗时秒数" />
        </template>
        <template v-else-if="selectedNode.node_type === 'item'">
          <NkSelect v-model="nodeForm.item_id" :options="itemOptions" size="sm" placeholder="食材/调料" filterable />
          <NkInput v-model.number="nodeForm.quantity" type="number" size="sm" placeholder="用量" />
          <NkInput v-model="nodeForm.unit" size="sm" placeholder="单位" />
          <NkInput v-model.number="nodeForm.price" type="number" size="sm" placeholder="单价" />
        </template>
        <template v-else-if="selectedNode.node_type === 'subrecipe'">
          <NkSelect v-model="nodeForm.ref_id" :options="recipeOptions" size="sm" placeholder="子菜谱" filterable />
        </template>
        <div class="rb-inline">
          <NkButton size="sm" type="primary" @click="applyNode">应用</NkButton>
          <NkButton size="sm" variant="ghost" @click="duplicateNode">复制</NkButton>
          <NkButton size="sm" variant="ghost" type="danger" @click="deleteNode">删除</NkButton>
        </div>
      </aside>

      <aside v-else-if="selectedEdge" class="rb-panel">
        <div class="rb-panel__title">连线属性</div>
        <div class="rb-muted">{{ selectedEdge.from_node_key }} → {{ selectedEdge.to_node_key }}</div>
        <NkSelect v-model="edgeForm.edge_type" :options="edgeTypeOptions" size="sm" />
        <NkInput v-model="edgeForm.label" size="sm" placeholder="标签" />
        <div class="rb-inline">
          <NkButton size="sm" type="primary" @click="applyEdge">应用</NkButton>
          <NkButton size="sm" variant="ghost" type="danger" @click="removeSelectedEdge">删除连线</NkButton>
        </div>
      </aside>
    </div>

    <div
      v-if="ctxMenu.visible"
      class="rb-ctx"
      :style="{ left: ctxMenu.x + 'px', top: ctxMenu.y + 'px' }"
      @click.stop
    >
      <template v-if="ctxMenu.type === 'node'">
        <button class="rb-ctx__item" @click="ctxCopy">复制节点</button>
        <button class="rb-ctx__item rb-ctx__item--danger" @click="ctxDelete">删除节点</button>
      </template>
      <template v-else>
        <button class="rb-ctx__item rb-ctx__item--danger" @click="ctxDelete">删除连线</button>
      </template>
    </div>

    <div class="rb-legend">
      <span><i class="rb-dot rb-dot--start" /> 起点/终点</span>
      <span><i class="rb-dot rb-dot--step" /> 厨具步骤</span>
      <span><i class="rb-dot rb-dot--item" /> 食材/调料</span>
      <span><i class="rb-dot rb-dot--sub" /> 子菜谱</span>
    </div>

    <!-- 添加步骤 -->
    <NkDialog v-model:visible="stepDialog" title="添加厨具步骤" :width="480">
      <div class="rb-form">
        <NkSelect v-model="stepForm.utensil_id" :options="utensilOptions" placeholder="厨具" filterable @change="loadFunctions" />
        <NkSelect v-model="stepForm.function_id" :options="functionOptions" placeholder="功能" filterable />
        <NkInput v-model="stepForm.name" placeholder="步骤名称（默认取功能名）" />
        <NkInput v-model.number="stepForm.duration_seconds" type="number" placeholder="自定义耗时（秒，可选）" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="addStep">添加</NkButton></template>
    </NkDialog>

    <!-- 添加食材 -->
    <NkDialog v-model:visible="itemDialog" title="添加食材/调料" :width="480">
      <div class="rb-form">
        <NkSelect v-model="itemForm.item_id" :options="itemOptions" placeholder="食材/调料" filterable />
        <NkInput v-model.number="itemForm.quantity" type="number" placeholder="用量（基准份数）" />
        <NkInput v-model="itemForm.unit" placeholder="单位" />
        <NkInput v-model.number="itemForm.price" type="number" placeholder="单价（可选，默认取主数据）" />
      </div>
      <template #footer><NkButton size="sm" type="primary" @click="addItem">添加</NkButton></template>
    </NkDialog>

    <!-- 添加子菜谱 -->
    <NkDialog v-model:visible="subDialog" title="添加子菜谱" :width="480">
      <NkSelect v-model="subRecipeID" :options="recipeOptions" placeholder="选择菜谱" filterable />
      <template #footer><NkButton size="sm" type="primary" @click="addSubrecipe">添加</NkButton></template>
    </NkDialog>

    <!-- 份量换算 -->
    <NkDialog v-model:visible="scaleDialog" title="份量换算" :width="560">
      <div class="rb-muted" style="margin-bottom: 8px">
        基准 {{ scaleData?.base_servings }} 人份 → {{ scaleData?.target_servings }} 人份，
        总成本 ¥{{ scaleData?.total_cost ?? 0 }}
      </div>
      <table class="rb-table">
        <thead><tr><th>食材/调料</th><th>用量</th><th>单价</th><th>成本</th></tr></thead>
        <tbody>
          <tr v-for="i in scaleData?.items || []" :key="i.id || i.item_id">
            <td>{{ itemName(i.item_id) }}</td>
            <td>{{ i.quantity }} {{ i.unit }}</td>
            <td>¥{{ i.price }}</td>
            <td>¥{{ (i.quantity * i.price).toFixed(2) }}</td>
          </tr>
          <tr v-if="!scaleData?.items?.length"><td colspan="4" class="rb-muted">暂无用量数据</td></tr>
        </tbody>
      </table>
    </NkDialog>

    <!-- 发布 -->
    <NkDialog v-model:visible="publishDialog" title="发布菜谱" :width="460">
      <div class="rb-form">
        <NkInput v-model="publishNote" placeholder="发布说明（可选）" />
      </div>
      <div class="rb-muted" style="margin-top: 8px">发布前会先保存当前画布并生成版本快照。</div>
      <template #footer><NkButton size="sm" type="primary" :loading="publishing" @click="confirmPublish">保存并发布</NkButton></template>
    </NkDialog>

    <!-- 版本 -->
    <NkDialog v-model:visible="versionDialog" title="版本历史" :width="560">
      <div v-for="v in versions" :key="v.id" class="rb-version">
        <div>
          <strong>v{{ v.version_no }}</strong>
          <NkTag v-if="v.version_no === recipe?.version_no" size="sm" type="success" style="margin-left: 6px">当前</NkTag>
          <span class="rb-muted">{{ v.note }}</span>
          <div class="rb-muted">{{ v.created_at?.replace('T', ' ').slice(0, 19) }}</div>
        </div>
        <NkButton size="sm" variant="ghost" @click="restore(v)">恢复</NkButton>
      </div>
      <NkEmpty v-if="versions.length === 0" description="暂无版本" />
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Graph } from '@antv/x6'
import { Selection } from '@antv/x6-plugin-selection'
import '@antv/x6/es/index.css'
import { NKMessage } from '@nkui/vue'
import {
  getRecipeGraph, getRecipeScale, listFoodItems, listFoodRecipes, listRecipeVersions,
  listUtensils, listUtensilFunctions, publishRecipe, restoreRecipeVersion,
  saveRecipeGraph,
} from '@/api/food'
import type {
  FoodItem, FoodRecipe, FoodUtensil, FoodUtensilFunction,
  RecipeEdge, RecipeGraph, RecipeItem, RecipeNode, RecipeScale, RecipeVersion,
} from '@/types/food'

const route = useRoute()
const recipeID = Number(route.params.id)
const canvasRef = ref<HTMLElement>()
let x6Graph: Graph | null = null
const isDark = ref(false)
let themeObserver: MutationObserver | null = null

function syncTheme() {
  isDark.value = document.documentElement.getAttribute('data-theme') === 'dark'
}

const recipe = ref<FoodRecipe | null>(null)
const graphData = ref<RecipeGraph | null>(null)
const nodes = ref<RecipeNode[]>([])
const edges = ref<RecipeEdge[]>([])
const items = ref<RecipeItem[]>([])
const utensils = ref<FoodUtensil[]>([])
const functions = ref<FoodUtensilFunction[]>([])
const foodItems = ref<FoodItem[]>([])
const recipes = ref<FoodRecipe[]>([])
const versions = ref<RecipeVersion[]>([])
const saving = ref(false)
const publishing = ref(false)
const edgeMode = ref('flow')

const stepDialog = ref(false)
const itemDialog = ref(false)
const subDialog = ref(false)
const versionDialog = ref(false)
const publishDialog = ref(false)
const publishNote = ref('')
const validationErrors = ref<string[]>([])
const scaleDialog = ref(false)
const scaleData = ref<RecipeScale | null>(null)
const targetServings = ref(2)
const servingOptions = [
  { label: '1 人份', value: 1 }, { label: '2 人份', value: 2 }, { label: '3 人份', value: 3 },
  { label: '4 人份', value: 4 }, { label: '6 人份', value: 6 }, { label: '8 人份', value: 8 },
]
const selectedNode = ref<RecipeNode | null>(null)
type BuilderEdge = Omit<RecipeEdge, 'id'> & { id?: string }
const selectedEdge = ref<BuilderEdge | null>(null)
const ctxMenu = reactive({ visible: false, x: 0, y: 0, type: 'node' as 'node' | 'edge' })
const history = ref<string[]>([])
const historyIndex = ref(-1)
let restoringHistory = false
const nodeForm = reactive<any>({ name: '', utensil_id: null, function_id: null, duration_seconds: 0, item_id: null, ref_id: null, quantity: 0, unit: '', price: 0 })
const edgeForm = reactive<any>({ edge_type: 'flow', label: '' })
const stepForm = reactive<any>({ utensil_id: null, function_id: null, name: '', duration_seconds: 0 })
const itemForm = reactive<any>({ item_id: null, quantity: 100, unit: 'g', price: 0 })
const subRecipeID = ref<number | null>(null)

const edgeTypeOptions = [
  { label: '流程 flow', value: 'flow' },
  { label: '食材 input', value: 'input' },
  { label: '子流程 subflow', value: 'subflow' },
]
const utensilOptions = computed(() => utensils.value.map((u) => ({ label: u.name, value: u.id })))
const functionOptions = computed(() => functions.value.map((f) => ({
  label: `${f.name}（${f.duration_mode === 'range' ? `${f.duration_min_seconds}-${f.duration_max_seconds}` : f.duration_min_seconds}s）`,
  value: f.id,
})))
const itemOptions = computed(() => foodItems.value.map((i) => ({ label: `${i.name}（${i.kind === 'seasoning' ? '调料' : '食材'}）`, value: i.id })))
const recipeOptions = computed(() => recipes.value.filter((r) => r.id !== recipeID).map((r) => ({ label: r.name, value: r.id })))

function nodeLabel(n: RecipeNode): string {
  if (n.node_type === 'step') {
    const cfg = n.config || {}
    const sec = Number(cfg.duration_seconds || cfg.duration_max_seconds || cfg.duration_min_seconds || 0)
    return `${n.name || '步骤'}\n${sec ? formatDuration(sec) : '未设置时间'}`
  }
  return n.name || n.node_type
}

function nodeAttrs(type: string) {
  const palette: Record<string, { fill: string; stroke: string }> = isDark.value
    ? {
        step: { fill: '#12294a', stroke: '#60a5fa' },
        item: { fill: '#12331f', stroke: '#4ade80' },
        subrecipe: { fill: '#3a2a12', stroke: '#fbbf24' },
        start: { fill: '#262626', stroke: '#a3a3a3' },
        end: { fill: '#262626', stroke: '#a3a3a3' },
      }
    : {
        step: { fill: '#e6f4ff', stroke: '#1677ff' },
        item: { fill: '#f6ffed', stroke: '#52c41a' },
        subrecipe: { fill: '#fff7e6', stroke: '#fa8c16' },
        start: { fill: '#f0f0f0', stroke: '#8c8c8c' },
        end: { fill: '#f0f0f0', stroke: '#8c8c8c' },
      }
  return palette[type] || palette.step
}

function snapshotState(): string {
  return JSON.stringify({ nodes: collectNodes(), edges: collectEdges(), items: items.value })
}
function pushHistory() {
  if (restoringHistory || !x6Graph) return
  const snap = snapshotState()
  if (history.value[historyIndex.value] === snap) return
  history.value = history.value.slice(0, historyIndex.value + 1)
  history.value.push(snap)
  if (history.value.length > 60) history.value.shift()
  historyIndex.value = history.value.length - 1
}
function resetHistory() {
  if (!x6Graph) return
  history.value = [snapshotState()]
  historyIndex.value = 0
}
function applyHistory(snap: string) {
  restoringHistory = true
  try {
    const data = JSON.parse(snap)
    nodes.value = data.nodes || []
    edges.value = data.edges || []
    items.value = data.items || []
    selectedNode.value = null
    selectedEdge.value = null
    renderGraph()
  } finally {
    restoringHistory = false
  }
}
function undo() {
  if (historyIndex.value <= 0) return
  historyIndex.value -= 1
  applyHistory(history.value[historyIndex.value])
}
function redo() {
  if (historyIndex.value >= history.value.length - 1) return
  historyIndex.value += 1
  applyHistory(history.value[historyIndex.value])
}

// autoLayout 按流程拓扑分层排列节点，食材节点放在其步骤下方。
function autoLayout() {
  const ns = collectNodes()
  const es = collectEdges()
  const flowAdj = new Map<string, string[]>()
  const indeg = new Map<string, number>()
  const inputTarget = new Map<string, string>()
  for (const n of ns) {
    flowAdj.set(n.node_key, [])
    indeg.set(n.node_key, 0)
  }
  for (const e of es) {
    if (e.edge_type === 'input') {
      inputTarget.set(e.from_node_key, e.to_node_key)
      continue
    }
    if (!flowAdj.has(e.from_node_key) || !indeg.has(e.to_node_key)) continue
    flowAdj.get(e.from_node_key)!.push(e.to_node_key)
    indeg.set(e.to_node_key, (indeg.get(e.to_node_key) || 0) + 1)
  }
  const byKey = new Map(ns.map((n) => [n.node_key, n]))
  const level = new Map<string, number>()
  const queue: string[] = []
  for (const n of ns) {
    if (n.node_type === 'item') continue
    if ((indeg.get(n.node_key) || 0) === 0) {
      level.set(n.node_key, 0)
      queue.push(n.node_key)
    }
  }
  while (queue.length) {
    const key = queue.shift()!
    const nextLevel = (level.get(key) || 0) + 1
    for (const to of flowAdj.get(key) || []) {
      level.set(to, Math.max(level.get(to) || 0, nextLevel))
      indeg.set(to, (indeg.get(to) || 0) - 1)
      if ((indeg.get(to) || 0) === 0) queue.push(to)
    }
  }
  const levelCount = new Map<number, number>()
  for (const n of ns) {
    if (n.node_type === 'item') continue
    const lv = level.get(n.node_key) || 0
    const row = levelCount.get(lv) || 0
    n.x = 60 + lv * 240
    n.y = 80 + row * 120
    levelCount.set(lv, row + 1)
  }
  const itemRows = new Map<string, number>()
  for (const n of ns) {
    if (n.node_type !== 'item') continue
    const target = inputTarget.get(n.node_key)
    const t = target ? byKey.get(target) : undefined
    if (t) {
      const row = itemRows.get(t.node_key) || 0
      n.x = t.x
      n.y = t.y + 90 + row * 70
      itemRows.set(t.node_key, row + 1)
    } else {
      const row = levelCount.get(0) || 0
      n.x = 60
      n.y = 80 + row * 120
      levelCount.set(0, row + 1)
    }
  }
  nodes.value = ns
  renderGraph()
  pushHistory()
  NKMessage.success('已自动布局，记得保存')
}

function renderGraph() {
  if (!x6Graph) return
  x6Graph.clearCells()
  for (const n of nodes.value) {
    const palette = nodeAttrs(n.node_type)
    const isRound = n.node_type === 'start' || n.node_type === 'end'
    x6Graph.addNode({
      id: n.node_key,
      x: n.x, y: n.y,
      width: isRound ? 56 : n.node_type === 'item' ? 140 : 170,
      height: isRound ? 56 : n.node_type === 'item' ? 50 : 64,
      shape: isRound ? 'circle' : 'rect',
      label: nodeLabel(n),
      data: { node_type: n.node_type, ref_id: n.ref_id, name: n.name, config: n.config || {} },
      attrs: {
        body: { fill: palette.fill, stroke: palette.stroke, strokeWidth: 1.5, rx: isRound ? 28 : 8, ry: isRound ? 28 : 8 },
        label: { fill: isDark.value ? '#f5f5f5' : '#262626', fontSize: 12, textWrap: { width: -20, height: -10 } },
      },
    })
  }
  for (const e of edges.value) {
    addEdge(e.from_node_key, e.to_node_key, e.edge_type || 'flow', e.label)
  }
}

function addEdge(from: string, to: string, type: string, label?: string) {
  if (!x6Graph) return
  x6Graph.addEdge({
    source: from,
    target: to,
    data: { edge_type: type },
    label: label || (type === 'input' ? '食材' : type === 'subflow' ? '子流程' : ''),
    attrs: {
      line: {
        stroke: type === 'input' ? '#52c41a' : type === 'subflow' ? '#fa8c16' : '#8c8c8c',
        strokeWidth: 1.5, targetMarker: { name: 'block', width: 8, height: 8 },
      },
    },
  })
}

function applyGraphTheme() {
  if (!x6Graph) return
  x6Graph.drawBackground({ color: isDark.value ? '#171717' : '#fafafa' })
  x6Graph.drawGrid({ size: 10, visible: true, type: 'dot', args: { color: isDark.value ? '#333333' : '#e5e5e5' } } as any)
  renderGraph()
}

function handleThemeChange() {
  syncTheme()
  applyGraphTheme()
}

function createGraph() {
  if (!canvasRef.value) return
  syncTheme()
  x6Graph = new Graph({
    container: canvasRef.value,
    autoResize: true,
    background: { color: isDark.value ? '#171717' : '#fafafa' },
    grid: { size: 10, visible: true, type: 'dot', args: { color: isDark.value ? '#333333' : '#e5e5e5' } },
    panning: true,
    mousewheel: { enabled: true, modifiers: ['ctrl', 'meta'], minScale: 0.4, maxScale: 2 },
    connecting: {
      snap: true,
      allowBlank: false,
      allowLoop: false,
      allowMulti: true,
      highlight: true,
      router: 'manhattan',
      connector: 'rounded',
      createEdge() {
        return x6Graph!.createEdge({
          attrs: { line: { stroke: '#8c8c8c', strokeWidth: 1.5, targetMarker: { name: 'block', width: 8, height: 8 } } },
          data: { edge_type: edgeMode.value },
        })
      },
    },
  })
  x6Graph.use(new Selection({ enabled: true, rubberband: true, showNodeSelectionBox: true }))
  x6Graph.on('node:moved', () => pushHistory())
  x6Graph.on('edge:connected', ({ edge }) => {
    const src = edge.getSourceCell()
    const tgt = edge.getTargetCell()
    const type = edgeMode.value
    const srcType = src?.getData()?.node_type
    const tgtType = tgt?.getData()?.node_type
    if (type === 'input' && (srcType !== 'item' || (tgtType !== 'step' && tgtType !== 'subrecipe'))) {
      NKMessage.warning('食材连线必须从食材节点指向厨具步骤')
      x6Graph?.removeCell(edge)
      return
    }
    edge.setData({ edge_type: type })
    if (type === 'input') edge.setLabels(['食材'])
    if (type === 'subflow') edge.setLabels(['子流程'])
    if (edge.getSourceCellId() && edge.getTargetCellId()) {
      edges.value.push({
        from_node_key: edge.getSourceCellId(),
        to_node_key: edge.getTargetCellId(),
        edge_type: type,
        label: type === 'input' ? '食材' : type === 'subflow' ? '子流程' : '',
      })
      pushHistory()
    }
  })
  x6Graph.on('node:click', ({ node }) => {
    const n = nodes.value.find((x) => x.node_key === node.id)
    if (n) selectNode(n)
    selectedEdge.value = null
  })
  x6Graph.on('edge:click', ({ edge }) => {
    const e = edges.value.find((x) => x.from_node_key === edge.getSourceCellId() && x.to_node_key === edge.getTargetCellId())
    selectedNode.value = null
    selectedEdge.value = e ? { ...e, id: edge.id } : null
    if (selectedEdge.value) Object.assign(edgeForm, { edge_type: selectedEdge.value.edge_type, label: selectedEdge.value.label })
  })
  x6Graph.on('blank:click', () => {
    selectedNode.value = null
    selectedEdge.value = null
    ctxMenu.visible = false
  })
  x6Graph.on('node:contextmenu', ({ e, node }: any) => {
    e.preventDefault()
    const n = nodes.value.find((x) => x.node_key === node.id)
    if (!n) return
    selectNode(n)
    ctxMenu.visible = true
    ctxMenu.type = 'node'
    ctxMenu.x = e.clientX
    ctxMenu.y = e.clientY
  })
  x6Graph.on('edge:contextmenu', ({ e, edge }: any) => {
    e.preventDefault()
    const item = edges.value.find((x) => x.from_node_key === edge.getSourceCellId() && x.to_node_key === edge.getTargetCellId())
    if (!item) return
    selectedNode.value = null
    selectedEdge.value = { ...item, id: edge.id }
    ctxMenu.visible = true
    ctxMenu.type = 'edge'
    ctxMenu.x = e.clientX
    ctxMenu.y = e.clientY
  })
}

function ctxCopy() {
  ctxMenu.visible = false
  duplicateNode()
}
function ctxDelete() {
  ctxMenu.visible = false
  if (ctxMenu.type === 'edge') removeSelectedEdge()
  else deleteNode()
}

function onKeydown(e: KeyboardEvent) {
  const el = document.activeElement as HTMLElement | null
  const typing = !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    save()
    return
  }
  if (typing) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) redo()
    else undo()
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault()
    redo()
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
    e.preventDefault()
    duplicateNode()
    return
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault()
    if (selectedNode.value) deleteNode()
    else if (selectedEdge.value) removeSelectedEdge()
    else removeSelected()
  }
  if (e.key === 'Escape') {
    ctxMenu.visible = false
    selectedNode.value = null
    selectedEdge.value = null
  }
}

function selectNode(n: RecipeNode) {
  selectedNode.value = n
  const cfg = n.config || {}
  const item = items.value.find((i) => i.node_key === n.node_key)
  Object.assign(nodeForm, {
    name: n.name,
    utensil_id: cfg.utensil_id ?? null,
    function_id: cfg.function_id ?? null,
    duration_seconds: cfg.duration_seconds ?? cfg.duration_max_seconds ?? 0,
    item_id: n.ref_id ?? item?.item_id ?? null,
    ref_id: n.ref_id ?? null,
    quantity: item?.quantity ?? 0,
    unit: item?.unit ?? '',
    price: item?.price ?? 0,
  })
  if (n.node_type === 'step' && nodeForm.utensil_id) loadNodeFunctions(nodeForm.utensil_id)
}

async function loadNodeFunctions(utensilID: number) {
  try { functions.value = (await listUtensilFunctions(utensilID)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}

function applyNode() {
  const n = selectedNode.value
  if (!n) return
  n.name = nodeForm.name || n.name
  if (n.node_type === 'step') {
    n.config = {
      ...(n.config || {}),
      utensil_id: nodeForm.utensil_id,
      function_id: nodeForm.function_id,
      duration_seconds: nodeForm.duration_seconds,
    }
  }
  if (n.node_type === 'item') {
    n.ref_id = nodeForm.item_id
    const item = foodItems.value.find((i) => i.id === nodeForm.item_id)
    if (item) n.name = item.name
    const existing = items.value.find((i) => i.node_key === n.node_key)
    if (existing) {
      existing.item_id = nodeForm.item_id
      existing.quantity = nodeForm.quantity
      existing.unit = nodeForm.unit
      existing.price = nodeForm.price
    } else {
      items.value.push({
        node_key: n.node_key, item_id: nodeForm.item_id, quantity: nodeForm.quantity,
        unit: nodeForm.unit, price: nodeForm.price, note: '',
      })
    }
  }
  if (n.node_type === 'subrecipe') {
    n.ref_id = nodeForm.ref_id
    const r = recipes.value.find((x) => x.id === nodeForm.ref_id)
    if (r) n.name = r.name
  }
  renderGraph()
  pushHistory()
  NKMessage.success('节点已更新，记得保存')
}

function applyEdge() {
  const selected = selectedEdge.value
  if (!selected || !x6Graph) return
  selected.edge_type = edgeForm.edge_type
  selected.label = edgeForm.label
  const cell = x6Graph.getCellById(selected.id || '')
  if (cell && 'setData' in cell) {
    ;(cell as any).setData({ edge_type: edgeForm.edge_type })
    ;(cell as any).setLabels(edgeForm.label ? [edgeForm.label] : [])
    ;(cell as any).attr('line/stroke', edgeForm.edge_type === 'input' ? '#52c41a' : edgeForm.edge_type === 'subflow' ? '#fa8c16' : '#8c8c8c')
  }
  pushHistory()
  NKMessage.success('连线已更新，记得保存')
}

function removeSelectedEdge() {
  const selected = selectedEdge.value
  if (!selected || !x6Graph) return
  const cell = x6Graph.getCellById(selected.id || '')
  if (cell) x6Graph.removeCell(cell)
  edges.value = edges.value.filter((e) => !(e.from_node_key === selected.from_node_key && e.to_node_key === selected.to_node_key && e.edge_type === selected.edge_type))
  selectedEdge.value = null
  pushHistory()
}

function duplicateNode() {
  const n = selectedNode.value
  if (!n) return
  if (n.node_type === 'start' || n.node_type === 'end') {
    NKMessage.warning('起点/终点不能复制')
    return
  }
  const key = `${n.node_type}_${Date.now()}`
  const copy: RecipeNode = {
    ...n,
    id: undefined,
    recipe_id: undefined,
    node_key: key,
    x: n.x + 40,
    y: n.y + 40,
    config: { ...(n.config || {}) },
  }
  nodes.value.push(copy)
  const sourceItem = items.value.find((i) => i.node_key === n.node_key)
  if (sourceItem) {
    items.value.push({ ...sourceItem, id: undefined, recipe_id: undefined, node_key: key, node_id: null })
  }
  selectedNode.value = copy
  renderGraph()
  pushHistory()
  NKMessage.success('节点已复制，记得保存')
}

function deleteNode() {
  const n = selectedNode.value
  if (!n) return
  if (n.node_type === 'start' || n.node_type === 'end') {
    NKMessage.warning('起点/终点不能删除')
    return
  }
  nodes.value = nodes.value.filter((x) => x.node_key !== n.node_key)
  edges.value = edges.value.filter((e) => e.from_node_key !== n.node_key && e.to_node_key !== n.node_key)
  items.value = items.value.filter((i) => i.node_key !== n.node_key)
  selectedNode.value = null
  renderGraph()
  pushHistory()
  NKMessage.success('节点已删除，记得保存')
}

async function openScale() {
  try {
    scaleData.value = (await getRecipeScale(recipeID, targetServings.value)).data
    scaleDialog.value = true
  } catch (e: any) {
    NKMessage.error(e.message || '份量换算失败')
  }
}

function itemName(id: number) {
  return foodItems.value.find((i) => i.id === id)?.name || `#${id}`
}

function nextPosition() {
  const n = nodes.value.length
  return { x: 80 + (n % 4) * 220, y: 80 + Math.floor(n / 4) * 130 }
}

function addStep() {
  const fn = functions.value.find((f) => f.id === stepForm.function_id)
  const name = stepForm.name || fn?.name || '厨具步骤'
  const pos = nextPosition()
  const node: RecipeNode = {
    node_key: `step_${Date.now()}`,
    node_type: 'step', name, x: pos.x, y: pos.y,
    config: {
      utensil_id: stepForm.utensil_id,
      function_id: stepForm.function_id,
      ...(stepForm.duration_seconds > 0 ? { duration_seconds: stepForm.duration_seconds } : {}),
    },
  }
  nodes.value.push(node)
  stepDialog.value = false
  renderGraph()
  pushHistory()
}

async function loadFunctions() {
  stepForm.function_id = null
  functions.value = []
  if (!stepForm.utensil_id) return
  try { functions.value = (await listUtensilFunctions(stepForm.utensil_id)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
function openStep() {
  Object.assign(stepForm, { utensil_id: utensils.value[0]?.id || null, function_id: null, name: '', duration_seconds: 0 })
  stepDialog.value = true
  if (stepForm.utensil_id) loadFunctions()
}
function openItem() {
  Object.assign(itemForm, { item_id: foodItems.value[0]?.id || null, quantity: 100, unit: foodItems.value[0]?.unit || 'g', price: foodItems.value[0]?.default_price || 0 })
  itemDialog.value = true
}
function addItem() {
  const fi = foodItems.value.find((i) => i.id === itemForm.item_id)
  if (!fi) { NKMessage.error('请选择食材/调料'); return }
  const pos = nextPosition()
  const key = `item_${Date.now()}`
  nodes.value.push({ node_key: key, node_type: 'item', ref_id: fi.id, name: fi.name, x: pos.x, y: pos.y, config: {} })
  items.value.push({ node_key: key, item_id: fi.id, quantity: itemForm.quantity, unit: itemForm.unit || fi.unit, price: itemForm.price || fi.default_price, note: '' })
  itemDialog.value = false
  renderGraph()
  pushHistory()
}
function openSubrecipe() {
  subRecipeID.value = null
  subDialog.value = true
}
function addSubrecipe() {
  const r = recipes.value.find((x) => x.id === subRecipeID.value)
  if (!r) { NKMessage.error('请选择子菜谱'); return }
  const pos = nextPosition()
  nodes.value.push({
    node_key: `sub_${Date.now()}`, node_type: 'subrecipe', ref_id: r.id, name: r.name, x: pos.x, y: pos.y, config: {},
  })
  subDialog.value = false
  renderGraph()
  pushHistory()
}

function removeSelected() {
  if (!x6Graph) return
  const cells = x6Graph.getSelectedCells()
  if (!cells.length) { NKMessage.warning('请先选中节点或连线'); return }
  const removedKeys = new Set(cells.map((c) => c.id))
  x6Graph.removeCells(cells)
  nodes.value = nodes.value.filter((n) => !removedKeys.has(n.node_key))
  edges.value = edges.value.filter((e) => !removedKeys.has(e.from_node_key) && !removedKeys.has(e.to_node_key))
  items.value = items.value.filter((i) => !i.node_key || !removedKeys.has(i.node_key))
  pushHistory()
}

function collectNodes(): RecipeNode[] {
  return nodes.value.map((n) => {
    const cell = x6Graph?.getCellById(n.node_key)
    if (cell && 'getPosition' in cell) {
      const pos = (cell as any).getPosition()
      return { ...n, x: pos.x, y: pos.y }
    }
    return n
  })
}
function collectEdges(): RecipeEdge[] {
  if (!x6Graph) return []
  return x6Graph.getEdges().map((e) => {
    const src = e.getSourceCellId()
    const tgt = e.getTargetCellId()
    return {
      from_node_key: src, to_node_key: tgt,
      edge_type: e.getData()?.edge_type || 'flow',
      label: typeof e.getLabels()?.[0] === 'string' ? e.getLabels()[0] as any : '',
    }
  }).filter((e) => e.from_node_key && e.to_node_key)
}

async function save(): Promise<boolean> {
  saving.value = true
  try {
    const res = await saveRecipeGraph(recipeID, { nodes: collectNodes(), edges: collectEdges(), items: items.value })
    graphData.value = res.data
    recipe.value = res.data.recipe
    nodes.value = res.data.nodes || nodes.value
    edges.value = res.data.edges || []
    items.value = res.data.items || items.value
    renderGraph()
    resetHistory()
    NKMessage.success(`已保存，总耗时 ${formatDuration(res.data.total_duration_seconds)}`)
    return true
  } catch (e: any) {
    NKMessage.error(e.message || '保存失败')
    return false
  } finally {
    saving.value = false
  }
}

function validateGraph(): boolean {
  const errors: string[] = []
  const nodeKeys = new Set(nodes.value.map((n) => n.node_key))
  const starts = nodes.value.filter((n) => n.node_type === 'start')
  const ends = nodes.value.filter((n) => n.node_type === 'end')
  if (starts.length !== 1) errors.push('必须有且只有一个起点')
  if (ends.length !== 1) errors.push('必须有且只有一个终点')
  const graphEdges = collectEdges()
  for (const e of graphEdges) {
    if (!nodeKeys.has(e.from_node_key) || !nodeKeys.has(e.to_node_key)) errors.push(`连线引用了不存在的节点：${e.from_node_key} → ${e.to_node_key}`)
  }
  for (const n of nodes.value) {
    if (n.node_type === 'step') {
      const sec = Number(n.config?.duration_seconds || n.config?.duration_max_seconds || 0)
      if (!sec && !n.config?.function_id) errors.push(`厨具步骤缺少耗时：${n.name || n.node_key}`)
      const inFlow = graphEdges.some((e) => e.edge_type !== 'input' && e.to_node_key === n.node_key)
      const outFlow = graphEdges.some((e) => e.edge_type !== 'input' && e.from_node_key === n.node_key)
      if (!inFlow) errors.push(`厨具步骤缺少前序流程：${n.name || n.node_key}`)
      if (!outFlow) errors.push(`厨具步骤缺少后续流程：${n.name || n.node_key}`)
    }
    if (n.node_type === 'item') {
      const connected = graphEdges.some((e) => e.edge_type === 'input' && e.from_node_key === n.node_key)
      if (!connected) errors.push(`食材/调料未接入步骤：${n.name || n.node_key}`)
    }
    if (n.node_type === 'subrecipe') {
      const inFlow = graphEdges.some((e) => e.to_node_key === n.node_key)
      const outFlow = graphEdges.some((e) => e.from_node_key === n.node_key)
      if (!inFlow || !outFlow) errors.push(`子菜谱必须接入主流程：${n.name || n.node_key}`)
    }
  }
  validationErrors.value = errors
  if (errors.length) NKMessage.warning(`发现 ${errors.length} 个问题`)
  else NKMessage.success('画布校验通过')
  return errors.length === 0
}

function openPublish() {
  publishNote.value = `发布 v${recipe.value?.version_no || 1}`
  publishDialog.value = true
}

async function confirmPublish() {
  if (!validateGraph()) return
  publishing.value = true
  try {
    // 发布前先保存，确保快照是当前画布。
    const saved = await save()
    if (!saved) return
    const res = await publishRecipe(recipeID, publishNote.value)
    NKMessage.success(`已发布 v${res.data.version_no}`)
    publishDialog.value = false
    await loadVersions()
  } catch (e: any) {
    NKMessage.error(e.message || '发布失败')
  } finally {
    publishing.value = false
  }
}

async function openVersions() {
  await loadVersions()
  versionDialog.value = true
}
async function loadVersions() {
  try { versions.value = (await listRecipeVersions(recipeID)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function restore(v: RecipeVersion) {
  if (!confirm(`恢复到 v${v.version_no}？当前未发布修改会丢失。`)) return
  try {
    const res = await restoreRecipeVersion(recipeID, v.version_no)
    graphData.value = res.data
    recipe.value = res.data.recipe
    nodes.value = res.data.nodes || []
    edges.value = res.data.edges || []
    items.value = res.data.items || []
    renderGraph()
    resetHistory()
    versionDialog.value = false
    NKMessage.success(`已恢复 v${v.version_no}`)
  } catch (e: any) { NKMessage.error(e.message) }
}

function formatDuration(sec: number) {
  if (!sec) return '0 分钟'
  const h = Math.floor(sec / 3600)
  const m = Math.round((sec % 3600) / 60)
  return h ? `${h} 小时 ${m} 分钟` : `${m} 分钟`
}

async function load() {
  try {
    const [g, u, it, rs] = await Promise.all([
      getRecipeGraph(recipeID), listUtensils(), listFoodItems(), listFoodRecipes({ page_size: 100 }),
    ])
    graphData.value = g.data
    recipe.value = g.data.recipe
    targetServings.value = g.data.recipe.base_servings || 1
    nodes.value = g.data.nodes || []
    edges.value = g.data.edges || []
    items.value = g.data.items || []
    utensils.value = u.data || []
    foodItems.value = it.data || []
    recipes.value = rs.data.items || []
    if (nodes.value.length === 0) {
      nodes.value = [
        { node_key: 'start', node_type: 'start', name: '开始', x: 60, y: 120, config: {} },
        { node_key: 'end', node_type: 'end', name: '结束', x: 620, y: 120, config: {} },
      ]
    } else if (nodes.value.every((n) => n.x === 0 && n.y === 0)) {
      // 旧数据/冒烟数据可能没有坐标，首次打开时自动排布。
      nodes.value.forEach((n, i) => {
        n.x = 80 + (i % 4) * 220
        n.y = 80 + Math.floor(i / 4) * 130
      })
    }
    await nextTick()
    createGraph()
    renderGraph()
    resetHistory()
  } catch (e: any) {
    NKMessage.error(e.message || '加载菜谱失败')
  }
}

onMounted(() => {
  syncTheme()
  themeObserver = new MutationObserver(handleThemeChange)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  window.addEventListener('keydown', onKeydown)
  load()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  themeObserver?.disconnect()
  themeObserver = null
  x6Graph?.dispose()
  x6Graph = null
})
</script>

<style lang="scss" scoped>
.rb-page { display: flex; flex-direction: column; gap: 12px; }
.rb-header { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; align-items: flex-start; }
.rb-back { color: $nk-color-primary-600; font-size: 12px; cursor: pointer; margin-bottom: 4px; }
.rb-title { margin: 0; font-size: $nk-font-size-xl; font-weight: $nk-font-weight-semibold; }
.rb-subtitle { margin-top: 4px; color: $nk-color-neutral-500; font-size: $nk-font-size-sm; }
.rb-actions { display: flex; gap: 8px; }
.rb-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px; background: $nk-color-neutral-0; border: 1px solid $nk-color-neutral-100; border-radius: 8px; }
.rb-spacer { flex: 1; }
.rb-muted { color: $nk-color-neutral-500; font-size: 12px; }
.rb-hint { color: $nk-color-neutral-400; font-size: 12px; }
.rb-warnings { padding: 8px 12px; border-radius: 8px; background: color-mix(in srgb, var(--nk-color-warning) 14%, var(--nk-color-neutral-0)); color: var(--nk-color-warning); font-size: 12px; }
.rb-errors { padding: 8px 12px; border-radius: 8px; background: color-mix(in srgb, var(--nk-color-error) 12%, var(--nk-color-neutral-0)); color: var(--nk-color-error); font-size: 12px; }
.rb-path { padding: 6px 12px; border-radius: 8px; background: color-mix(in srgb, var(--nk-color-success) 12%, var(--nk-color-neutral-0)); color: var(--nk-color-success); font-size: 12px; }
.rb-body { display: flex; gap: 12px; align-items: stretch; }
.rb-canvas { flex: 1; width: 100%; height: calc(100vh - 250px); min-height: 460px; border: 1px solid $nk-color-neutral-100; border-radius: 8px; overflow: hidden; background: $nk-color-neutral-50; }
.rb-panel { width: 260px; flex-shrink: 0; padding: 12px; background: $nk-color-neutral-0; border: 1px solid $nk-color-neutral-100; border-radius: 8px; display: flex; flex-direction: column; gap: 8px; }
.rb-panel__title { font-weight: $nk-font-weight-semibold; font-size: 13px; }
.rb-inline { display: flex; gap: 8px; }
.rb-legend { display: flex; gap: 16px; color: $nk-color-neutral-500; font-size: 12px; flex-wrap: wrap; }
.rb-dot { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 4px; }
.rb-dot--start { background: #f0f0f0; border: 1px solid #8c8c8c; }
.rb-dot--step { background: #e6f4ff; border: 1px solid #1677ff; }
.rb-dot--item { background: #f6ffed; border: 1px solid #52c41a; }
.rb-dot--sub { background: #fff7e6; border: 1px solid #fa8c16; }
[data-theme='dark'] {
  .rb-dot--start { background: #262626; border-color: #a3a3a3; }
  .rb-dot--step { background: #12294a; border-color: #60a5fa; }
  .rb-dot--item { background: #12331f; border-color: #4ade80; }
  .rb-dot--sub { background: #3a2a12; border-color: #fbbf24; }
}
.rb-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.rb-version { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 0; border-bottom: 1px dashed $nk-color-neutral-100; }
.rb-ctx { position: fixed; z-index: 3000; min-width: 130px; padding: 4px; background: $nk-color-neutral-0; border: 1px solid $nk-color-neutral-200; border-radius: 8px; box-shadow: 0 6px 20px rgba(0,0,0,.12); }
.rb-ctx__item { display: block; width: 100%; padding: 7px 10px; border: 0; background: transparent; color: $nk-color-neutral-800; text-align: left; font-size: 12px; cursor: pointer; border-radius: 6px; }
.rb-ctx__item:hover { background: $nk-color-neutral-50; }
.rb-ctx__item--danger { color: $nk-color-error; }
.rb-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.rb-table th, .rb-table td { padding: 8px 6px; border-bottom: 1px solid $nk-color-neutral-100; text-align: left; }
.rb-table th { color: $nk-color-neutral-500; font-weight: 500; }
@media (max-width: 800px) { .rb-form { grid-template-columns: 1fr; } }
</style>
