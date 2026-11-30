import { getResponse, postResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type {
  GeoGeocodeResult,
  GeoMetrics,
  GeoNavigation,
  GeoPlace,
  GeoPoint,
  GeoProviderInfo,
  GeoRegion,
  GeoRoute,
  GeoTileStatus,
} from '@/types/geo'

export function getGeoProvider(): Promise<ApiResponse<GeoProviderInfo>> {
  return getResponse('/geo/provider')
}

export function getGeoMetrics(): Promise<ApiResponse<GeoMetrics>> {
  return getResponse('/geo/metrics')
}

export function getGeoTileStatus(): Promise<ApiResponse<GeoTileStatus>> {
  return getResponse('/geo/tile-status')
}

export function listGeoRegions(parent?: string): Promise<ApiResponse<GeoRegion[]>> {
  return getResponse('/geo/regions', parent ? { parent } : undefined)
}

export function geocode(address: string, city?: string): Promise<ApiResponse<GeoGeocodeResult[]>> {
  return getResponse('/geo/geocode', { address, city })
}

export function reverseGeocode(lat: number, lng: number): Promise<ApiResponse<GeoGeocodeResult>> {
  return getResponse('/geo/reverse', { lat, lng })
}

export function searchGeoPOI(keyword: string, city?: string, limit = 10): Promise<ApiResponse<GeoPlace[]>> {
  return getResponse('/geo/poi/search', { keyword, city, limit })
}

export function navigationURL(params: {
  to_lat?: number
  to_lng?: number
  from_lat?: number
  from_lng?: number
  address?: string
  city?: string
  name?: string
  mode?: string
  platform?: string
}): Promise<ApiResponse<GeoNavigation>> {
  return getResponse('/geo/navigation-url', params)
}

export function planRoute(origin: GeoPoint, destination: GeoPoint, mode = 'driving'): Promise<ApiResponse<GeoRoute>> {
  return postResponse('/geo/route', { origin, destination, mode })
}

export interface GeoDistance {
  origin_index: number
  dest_index: number
  distance_meters: number
  duration_seconds: number
  source: string
}

export function measureDistance(origins: GeoPoint[], destination: GeoPoint, mode = 'driving'): Promise<ApiResponse<GeoDistance[]>> {
  return postResponse('/geo/distance', { origins, destination, mode })
}
