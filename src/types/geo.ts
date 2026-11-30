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
