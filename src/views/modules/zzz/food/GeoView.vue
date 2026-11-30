<template>
  <div class="geo-page">
    <div class="geo-toolbar">
      <span class="geo-muted">自部署 OSM</span>
      <NkTag size="sm" :type="provider?.provider === 'osm' ? 'success' : 'neutral'">{{ provider?.provider || 'unknown' }}</NkTag>
      <NkTag size="sm" :type="tileStatus?.ready ? 'success' : 'neutral'">瓦片{{ tileStatus?.ready ? '就绪' : '未就绪' }}</NkTag>
      <NkButton size="sm" variant="ghost" @click="loadTileStatus">刷新瓦片状态</NkButton>
      <span v-if="provider?.tile_url" class="geo-muted">底图 {{ provider.tile_url }}</span>
      <span v-if="metrics" class="geo-muted">
        调用 {{ metrics.provider_calls }} · 错误 {{ metrics.provider_errors }} ·
        缓存命中 {{ metrics.geocode_cache_hits + metrics.reverse_cache_hits + metrics.poi_cache_hits }} ·
        降级 {{ metrics.distance_fallback + metrics.route_fallback }}
      </span>
    </div>

    <div class="geo-grid">
      <NkCard class="geo-card">
        <div class="geo-title">行政区划</div>
        <div class="geo-form">
          <NkSelect v-model="province" :options="provinceOptions" size="sm" placeholder="省/直辖市" filterable @change="onProvince" />
          <NkSelect v-model="city" :options="cityOptions" size="sm" placeholder="城市" filterable @change="onCity" />
          <NkSelect v-model="district" :options="districtOptions" size="sm" placeholder="区/县" filterable />
        </div>
        <div class="geo-muted">当前：{{ regionLabel || '未选择' }}</div>
      </NkCard>

      <NkCard class="geo-card">
        <div class="geo-title">地点搜索</div>
        <div class="geo-inline">
          <NkInput v-model="keyword" size="sm" placeholder="搜索地点，如：天安门" @keyup.enter="search" />
          <NkButton size="sm" type="primary" :loading="searching" @click="search">搜索</NkButton>
        </div>
        <div class="geo-inline">
          <span class="geo-muted">导航平台</span>
          <NkSelect v-model="platform" :options="platformOptions" size="sm" style="width: 110px" />
        </div>
        <div v-if="places.length === 0" class="geo-empty"><NkEmpty description="输入关键词搜索附近地点" /></div>
        <div v-for="p in places" :key="p.id" class="geo-place" @click="selectPlace(p)">
          <div>
            <strong>{{ p.name }}</strong>
            <div class="geo-muted">{{ p.address || p.city || p.district || '—' }}</div>
          </div>
          <div class="geo-place__right">
            <NkTag size="sm">{{ p.type || 'place' }}</NkTag>
            <span class="geo-coord">{{ p.location.lat.toFixed(4) }}, {{ p.location.lng.toFixed(4) }}</span>
          </div>
        </div>
      </NkCard>

      <NkCard class="geo-card">
        <div class="geo-title">导航 / 逆地理</div>
        <div v-if="selected" class="geo-selected">
          <strong>{{ selected.name }}</strong>
          <div class="geo-muted">{{ selected.address || '—' }}</div>
          <div class="geo-muted">{{ selected.location.lat }}, {{ selected.location.lng }}</div>
          <NkButton size="sm" type="primary" @click="openNavigation(selected)">打开导航</NkButton>
        </div>
        <div v-else class="geo-empty"><NkEmpty description="点击左侧搜索结果" /></div>

        <div class="geo-preview">
          <div class="geo-muted">瓦片预览 z13</div>
          <img v-if="tilePreview && !tileError" :src="tilePreview" alt="map tile" @error="tileError = true" />
          <div v-else class="geo-empty"><NkEmpty description="瓦片暂不可用（检查 tile-server 的 run 模式）" /></div>
        </div>

        <div class="geo-divider" />
        <div class="geo-inline">
          <NkInput v-model.number="lat" size="sm" type="number" placeholder="纬度" />
          <NkInput v-model.number="lng" size="sm" type="number" placeholder="经度" />
          <NkButton size="sm" variant="ghost" :loading="reversing" @click="reverse">逆地理</NkButton>
        </div>
        <div v-if="reverseResult" class="geo-reverse">
          <strong>{{ reverseResult.formatted_address }}</strong>
          <div class="geo-muted">{{ reverseResult.city }} {{ reverseResult.district }} {{ reverseResult.street }}</div>
          <NkButton size="sm" variant="ghost" @click="navigateTo(reverseResult.location, reverseResult.formatted_address)">导航到此</NkButton>
        </div>
      </NkCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  getGeoMetrics, getGeoProvider, getGeoTileStatus, listGeoRegions, navigationURL, reverseGeocode, searchGeoPOI,
} from '@/api/geo'
import type { GeoGeocodeResult, GeoMetrics, GeoPlace, GeoPoint, GeoProviderInfo, GeoRegion, GeoTileStatus } from '@/types/geo'

const provider = ref<GeoProviderInfo | null>(null)
const metrics = ref<GeoMetrics | null>(null)
const tileStatus = ref<GeoTileStatus | null>(null)
const provinces = ref<GeoRegion[]>([])
const cities = ref<GeoRegion[]>([])
const districts = ref<GeoRegion[]>([])
const province = ref('')
const city = ref('')
const district = ref('')
const keyword = ref('')
const platform = ref('amap')
const places = ref<GeoPlace[]>([])
const selected = ref<GeoPlace | null>(null)
const searching = ref(false)
const reversing = ref(false)
const tileError = ref(false)
const lat = ref(39.9087)
const lng = ref(116.3975)
const reverseResult = ref<GeoGeocodeResult | null>(null)

const platformOptions = [
  { label: '高德', value: 'amap' },
  { label: '百度', value: 'baidu' },
  { label: 'Apple', value: 'apple' },
  { label: 'Google', value: 'google' },
]
const provinceOptions = computed(() => provinces.value.map((r) => ({ label: r.name, value: r.code })))
const cityOptions = computed(() => cities.value.map((r) => ({ label: r.name, value: r.code })))
const districtOptions = computed(() => districts.value.map((r) => ({ label: r.name, value: r.code })))
const regionLabel = computed(() => {
  const names = [province.value, city.value, district.value]
    .map((code) => [...provinces.value, ...cities.value, ...districts.value].find((r) => r.code === code)?.name)
    .filter(Boolean)
  return names.join(' / ')
})
const cityName = computed(() => {
  const code = city.value || province.value
  return [...provinces.value, ...cities.value].find((r) => r.code === code)?.name || ''
})
const previewPoint = computed<GeoPoint>(() => selected.value?.location || { lat: 39.9087, lng: 116.3975 })
const tilePreview = computed(() => {
  const template = provider.value?.tile_url
  if (!template) return ''
  const z = 13
  const { x, y } = latLngToTile(previewPoint.value.lat, previewPoint.value.lng, z)
  return template.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))
})
function latLngToTile(lat: number, lng: number, z: number) {
  const n = 2 ** z
  const x = Math.floor(((lng + 180) / 360) * n)
  const rad = (lat * Math.PI) / 180
  const y = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n)
  return { x, y }
}

async function loadProvider() {
  try { provider.value = (await getGeoProvider()).data } catch (e: any) { NKMessage.error(e.message) }
}
async function loadMetrics() {
  try { metrics.value = (await getGeoMetrics()).data } catch { metrics.value = null }
}
async function loadTileStatus() {
  try { tileStatus.value = (await getGeoTileStatus()).data; tileError.value = !tileStatus.value?.ready } catch { tileStatus.value = null }
}
async function loadProvinces() {
  try { provinces.value = (await listGeoRegions()).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function onProvince() {
  city.value = ''
  district.value = ''
  cities.value = []
  districts.value = []
  if (!province.value) return
  try { cities.value = (await listGeoRegions(province.value)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function onCity() {
  district.value = ''
  districts.value = []
  if (!city.value) return
  try { districts.value = (await listGeoRegions(city.value)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function search() {
  if (!keyword.value.trim()) { NKMessage.warning('请输入搜索关键词'); return }
  searching.value = true
  try {
    places.value = (await searchGeoPOI(keyword.value.trim(), cityName.value, 10)).data || []
    selected.value = null
    if (places.value.length === 0) NKMessage.warning('没有找到地点')
  } catch (e: any) { NKMessage.error(e.message) }
  finally { searching.value = false; void loadMetrics() }
}
function selectPlace(p: GeoPlace) {
  selected.value = p
  lat.value = p.location.lat
  lng.value = p.location.lng
  tileError.value = false
}
async function reverse() {
  if (!lat.value || !lng.value) { NKMessage.warning('请输入经纬度'); return }
  reversing.value = true
  try { reverseResult.value = (await reverseGeocode(lat.value, lng.value)).data } catch (e: any) { NKMessage.error(e.message) }
  finally { reversing.value = false; void loadMetrics() }
}
async function openNavigation(p: GeoPlace) {
  await navigateTo(p.location, p.name)
}
async function navigateTo(point: GeoPoint, name: string) {
  try {
    const res = await navigationURL({ to_lat: point.lat, to_lng: point.lng, name, platform: platform.value })
    const url = res.data.url || res.data.links?.[platform.value]
    if (!url) { NKMessage.error('导航链接为空'); return }
    window.open(url, '_blank', 'noopener')
  } catch (e: any) { NKMessage.error(e.message) }
}

onMounted(() => {
  void loadProvider()
  void loadMetrics()
  void loadTileStatus()
  void loadProvinces()
})
</script>

<style lang="scss" scoped>
.geo-page { display: flex; flex-direction: column; gap: 12px; }
.geo-toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.geo-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 12px; align-items: start; }
.geo-card { padding: 14px; }
.geo-title { font-weight: 600; margin-bottom: 10px; }
.geo-form { display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px; }
.geo-inline { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; flex-wrap: wrap; }
.geo-muted { color: $nk-color-neutral-500; font-size: 12px; }
.geo-empty { padding: 16px 0; }
.geo-place { display: flex; justify-content: space-between; gap: 10px; padding: 8px; border-radius: 8px; cursor: pointer; border-bottom: 1px dashed $nk-color-neutral-100; }
.geo-place:hover { background: $nk-color-neutral-50; }
.geo-place__right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.geo-coord { font-size: 11px; color: $nk-color-neutral-400; }
.geo-selected { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.geo-divider { height: 1px; background: $nk-color-neutral-100; margin: 14px 0; }
.geo-reverse { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; margin-top: 8px; }
.geo-preview { margin-top: 12px; display: flex; flex-direction: column; gap: 6px; }
.geo-preview img { width: 100%; max-width: 320px; height: auto; border-radius: 8px; border: 1px solid $nk-color-neutral-100; }
</style>
