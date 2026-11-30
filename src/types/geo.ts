export interface GeoPoint {
  lat: number
  lng: number
}

export interface GeoRegion {
  code: string
  name: string
  level: string
  parent_code: string
  has_children: boolean
}

export interface GeoProviderInfo {
  provider: string
  disable_fallback: boolean
  cache_ttl: string
  default_coordinate: string
  tile_url?: string
}

export interface GeoMetrics {
  provider: string
  started_at: string
  uptime_seconds: number
  geocode_total: number
  geocode_cache_hits: number
  reverse_total: number
  reverse_cache_hits: number
  poi_total: number
  poi_cache_hits: number
  distance_total: number
  distance_cache_hits: number
  distance_fallback: number
  route_total: number
  route_cache_hits: number
  route_fallback: number
  provider_calls: number
  provider_errors: number
}

export interface GeoTileStatus {
  ready: boolean
  status_code?: number
  error?: string
  url?: string
}

export interface GeoPlace {
  id: string
  name: string
  address: string
  city?: string
  district?: string
  type?: string
  location: GeoPoint
  provider: string
}

export interface GeoGeocodeResult {
  address: string
  formatted_address: string
  province?: string
  city?: string
  district?: string
  street?: string
  level?: string
  location: GeoPoint
  provider: string
}

export interface GeoNavigation {
  provider: string
  platform: string
  url: string
  links?: Record<string, string>
}

export interface GeoRouteStep {
  instruction: string
  distance_meters: number
  duration_seconds: number
}

export interface GeoRoute {
  distance_meters: number
  duration_seconds: number
  mode: string
  source: string
  steps?: GeoRouteStep[]
}
