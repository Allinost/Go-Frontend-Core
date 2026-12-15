<template>
  <div ref="wrapRef" class="ia-chart" :style="{ height: `${height}px` }">
    <div v-if="!hasData" class="ia-chart__empty">
      <NkEmpty :description="emptyText" />
    </div>
    <template v-else>
      <svg
        :viewBox="`0 0 ${width} ${height}`"
        :width="width"
        :height="height"
        class="ia-chart__svg"
        role="img"
        :aria-label="ariaLabel"
        @mousemove="onMove"
        @mouseleave="hoverIndex = -1"
      >
        <defs>
          <linearGradient
            v-for="(item, index) in series"
            :id="gradientId(index)"
            :key="`grad-${index}`"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="0%" :stop-color="colorOf(item, index)" stop-opacity="0.26" />
            <stop offset="100%" :stop-color="colorOf(item, index)" stop-opacity="0" />
          </linearGradient>
        </defs>

        <g class="ia-chart__grid">
          <line
            v-for="tick in yTicks"
            :key="`grid-${tick.value}`"
            :x1="padding.left"
            :x2="width - padding.right"
            :y1="tick.y"
            :y2="tick.y"
          />
          <text
            v-for="tick in yTicks"
            :key="`y-${tick.value}`"
            :x="padding.left - 10"
            :y="tick.y + 4"
            text-anchor="end"
          >
            {{ formatValue(tick.value) }}
          </text>
        </g>

        <path
          v-for="(path, index) in areaPaths"
          v-show="path"
          :key="`area-${index}`"
          :d="path"
          :fill="`url(#${gradientId(index)})`"
        />
        <path
          v-for="(path, index) in linePaths"
          :key="`line-${index}`"
          :d="path"
          fill="none"
          :stroke="colorOf(series[index], index)"
          :stroke-width="2"
          :stroke-dasharray="series[index].dashed ? '5 4' : undefined"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <g class="ia-chart__last">
          <template v-for="(point, index) in lastPoints" :key="`last-${index}`">
            <circle
              v-if="point"
              :cx="point.x"
              :cy="point.y"
              r="3.5"
              :fill="colorOf(series[index], index)"
              stroke="var(--nk-color-neutral-0)"
              stroke-width="2"
            />
          </template>
        </g>

        <g v-if="hoverIndex >= 0" class="ia-chart__hover">
          <line
            :x1="hoverX"
            :x2="hoverX"
            :y1="padding.top"
            :y2="height - padding.bottom"
          />
          <template v-for="(point, index) in hoverPoints" :key="`hover-${index}`">
            <circle
              v-if="point"
              :cx="point.x"
              :cy="point.y"
              r="4"
              :fill="colorOf(series[index], index)"
              stroke="var(--nk-color-neutral-0)"
              stroke-width="2"
            />
          </template>
        </g>

        <g class="ia-chart__x">
          <text
            v-for="tick in xTicks"
            :key="`x-${tick.index}`"
            :x="tick.x"
            :y="height - 10"
            text-anchor="middle"
          >
            {{ tick.label }}
          </text>
        </g>
      </svg>

      <div v-if="showLegend" class="ia-chart__legend">
        <span v-for="(item, index) in series" :key="`legend-${index}`" class="ia-chart__legend-item">
          <i :style="{ background: colorOf(item, index) }" />
          {{ item.name }}
        </span>
      </div>

      <div v-if="hoverIndex >= 0" class="ia-chart__tooltip" :style="tooltipStyle">
        <strong>{{ labels[hoverIndex] }}</strong>
        <div v-for="(item, index) in series" :key="`tip-${index}`" class="ia-chart__tooltip-row">
          <i :style="{ background: colorOf(item, index) }" />
          <span>{{ item.name }}</span>
          <b>{{ formatValue(item.values[hoverIndex]) }}</b>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref } from 'vue'

export interface ChartSeries {
  name: string
  values: Array<number | null | undefined>
  color?: string
  dashed?: boolean
  area?: boolean
}

const props = withDefaults(defineProps<{
  labels: string[]
  series: ChartSeries[]
  height?: number
  valueFormatter?: (value: number) => string
  showLegend?: boolean
  emptyText?: string
  ariaLabel?: string
}>(), {
  height: 260,
  showLegend: true,
  emptyText: '暂无数据',
  ariaLabel: '趋势图',
})

const palette = ['#1677ff', '#fa8c16', '#52c41a', '#13c2c2', '#eb2f96', '#722ed1']
const layout = { left: 58, right: 18, top: 16, bottom: 36 }
const wrapRef = ref<HTMLElement>()
const width = ref(760)
const hoverIndex = ref(-1)

const instance = getCurrentInstance()
const chartUid = instance?.uid ?? Math.floor(Math.random() * 100000)

const padding = layout
const hasData = computed(() => props.labels.length > 0 && props.series.some((s) => s.values.some(isFiniteNumber)))

const allValues = computed(() => {
  const out: number[] = []
  for (const item of props.series) {
    for (const value of item.values) {
      if (isFiniteNumber(value)) out.push(value)
    }
  }
  return out
})

const bounds = computed(() => {
  if (!allValues.value.length) return { min: 0, max: 1 }
  let min = Math.min(...allValues.value)
  let max = Math.max(...allValues.value)
  if (min === max) {
    const pad = Math.abs(min) * 0.05 || 1
    min -= pad
    max += pad
  } else {
    const pad = (max - min) * 0.08
    min -= pad
    max += pad
  }
  return { min, max }
})

const plotWidth = computed(() => Math.max(10, width.value - layout.left - layout.right))
const plotHeight = computed(() => Math.max(10, props.height - layout.top - layout.bottom))

const yTicks = computed(() => {
  const count = 5
  const { min, max } = bounds.value
  const step = (max - min) / (count - 1)
  return Array.from({ length: count }, (_, i) => {
    const value = max - step * i
    return { value, y: yForValue(value) }
  })
})

const xTicks = computed(() => {
  const total = props.labels.length
  if (total <= 1) return [{ index: 0, x: layout.left + plotWidth.value / 2, label: shortLabel(props.labels[0] || '') }]
  const count = width.value < 460 ? 3 : width.value < 760 ? 4 : 5
  const indexes = new Set<number>()
  for (let i = 0; i < count; i++) indexes.add(Math.round((i * (total - 1)) / (count - 1)))
  return [...indexes].map((index) => ({
    index,
    x: xForIndex(index),
    label: shortLabel(props.labels[index] || ''),
  }))
})

const linePaths = computed(() => props.series.map((item) => buildLinePath(item.values)))
const areaPaths = computed(() => props.series.map((item, index) => {
  if (!item.area && props.series.length > 1) return ''
  return buildAreaPath(item.values)
}))

const lastPoints = computed(() => props.series.map((item) => {
  for (let i = item.values.length - 1; i >= 0; i--) {
    if (isFiniteNumber(item.values[i])) return { x: xForIndex(i), y: yForValue(item.values[i] as number) }
  }
  return null
}))

const hoverPoints = computed(() => props.series.map((item) => {
  const value = item.values[hoverIndex.value]
  if (!isFiniteNumber(value)) return null
  return { x: xForIndex(hoverIndex.value), y: yForValue(value) }
}))

const hoverX = computed(() => xForIndex(hoverIndex.value))

const tooltipStyle = computed(() => {
  const maxLeft = Math.max(8, width.value - 220)
  return {
    left: `${Math.min(Math.max(hoverX.value + 12, 8), maxLeft)}px`,
    top: '8px',
  }
})

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && wrapRef.value) {
    resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(wrapRef.value)
  }
  window.addEventListener('resize', measure)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', measure)
})

function measure() {
  const measured = Math.round(wrapRef.value?.clientWidth || 0)
  if (measured > 0) width.value = measured
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function colorOf(item: ChartSeries, index: number) {
  return item.color || palette[index % palette.length]
}

function gradientId(index: number) {
  return `ia-chart-grad-${chartUid}-${index}`
}

function xForIndex(index: number) {
  const total = props.labels.length
  if (total <= 1) return layout.left + plotWidth.value / 2
  return layout.left + (index / (total - 1)) * plotWidth.value
}

function yForValue(value: number) {
  const { min, max } = bounds.value
  const ratio = (value - min) / (max - min || 1)
  return layout.top + plotHeight.value - ratio * plotHeight.value
}

function buildLinePath(values: Array<number | null | undefined>) {
  let path = ''
  let started = false
  values.forEach((value, index) => {
    if (!isFiniteNumber(value)) {
      started = false
      return
    }
    path += `${started ? 'L' : 'M'}${xForIndex(index).toFixed(2)} ${yForValue(value).toFixed(2)} `
    started = true
  })
  return path.trim()
}

function buildAreaPath(values: Array<number | null | undefined>) {
  let first = -1
  let last = -1
  values.forEach((value, index) => {
    if (isFiniteNumber(value)) {
      if (first < 0) first = index
      last = index
    }
  })
  if (first < 0 || last <= first) return ''
  const line = buildLinePath(values)
  if (!line) return ''
  const bottom = layout.top + plotHeight.value
  return `${line} L${xForIndex(last).toFixed(2)} ${bottom} L${xForIndex(first).toFixed(2)} ${bottom} Z`
}

function shortLabel(label: string) {
  if (/^\d{4}-\d{2}-\d{2}/.test(label)) return label.slice(5, 10)
  return label.length > 8 ? label.slice(0, 8) : label
}

function formatValue(value: number | null | undefined) {
  if (!isFiniteNumber(value)) return '-'
  if (props.valueFormatter) return props.valueFormatter(value)
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 4 })
}

function onMove(event: MouseEvent) {
  const svg = event.currentTarget as SVGElement | null
  if (!svg) return
  const rect = svg.getBoundingClientRect()
  if (!rect.width) return
  const x = ((event.clientX - rect.left) / rect.width) * width.value
  if (x < layout.left || x > width.value - layout.right) {
    hoverIndex.value = -1
    return
  }
  const ratio = (x - layout.left) / plotWidth.value
  const total = props.labels.length
  hoverIndex.value = Math.max(0, Math.min(total - 1, Math.round(ratio * (total - 1))))
}
</script>

<style lang="scss" scoped>
.ia-chart {
  position: relative;
  width: 100%;
  min-width: 0;

  &__svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  &__empty {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__grid {
    line {
      stroke: color-mix(in srgb, $nk-color-neutral-200 70%, transparent);
      stroke-width: 1;
      stroke-dasharray: 3 5;
    }
    text {
      fill: $nk-color-neutral-400;
      font-size: 11px;
    }
  }

  &__x text {
    fill: $nk-color-neutral-400;
    font-size: 11px;
  }

  &__last circle {
    filter: drop-shadow(0 0 4px color-mix(in srgb, $nk-color-primary-500 35%, transparent));
  }

  &__hover {
    line {
      stroke: color-mix(in srgb, $nk-color-neutral-400 55%, transparent);
      stroke-width: 1;
      stroke-dasharray: 4 4;
    }
    circle {
      filter: drop-shadow(0 0 5px color-mix(in srgb, $nk-color-primary-500 30%, transparent));
    }
  }

  &__legend {
    position: absolute;
    top: 0;
    right: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    padding: 2px 4px;
    pointer-events: none;
  }

  &__legend-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-600;

    i {
      width: 8px;
      height: 8px;
      border-radius: 2px;
    }
  }

  &__tooltip {
    position: absolute;
    z-index: 2;
    min-width: 150px;
    max-width: 230px;
    padding: 8px 10px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-md;
    background: color-mix(in srgb, $nk-color-neutral-0 96%, transparent);
    box-shadow: $nk-shadow-md;
    pointer-events: none;

    strong {
      display: block;
      margin-bottom: 5px;
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-800;
    }
  }

  &__tooltip-row {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-600;

    i {
      width: 7px;
      height: 7px;
      border-radius: 2px;
      flex-shrink: 0;
    }

    span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    b {
      margin-left: auto;
      color: $nk-color-neutral-900;
      font-weight: $nk-font-weight-semibold;
      white-space: nowrap;
    }
  }
}
</style>
