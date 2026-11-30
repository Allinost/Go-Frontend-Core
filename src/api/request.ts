import axios from 'axios'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import type { ApiResponse } from '@/types/api'
import { getAccessToken, getRefreshToken, setTokens, clearAuth } from '@/utils/auth'
import { getApiBase } from '@/utils/appSettings'

const request = axios.create({
  baseURL: getApiBase(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken()
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

let isRefreshing = false

interface RefreshSubscriber {
  resolve: (token: string) => void
  reject: (err: unknown) => void
}
let refreshSubscribers: RefreshSubscriber[] = []

function onRefreshed(token: string) {
  refreshSubscribers.forEach((s) => s.resolve(token))
  refreshSubscribers = []
}

function onRefreshFailed(err: unknown) {
  refreshSubscribers.forEach((s) => s.reject(err))
  refreshSubscribers = []
}

// 登录/注册/刷新本身返回 401 时不走刷新与整页跳转，由调用方展示服务端错误文案
const AUTH_PUBLIC_PATHS = ['/auth/login', '/auth/register', '/auth/refresh']

// 服务端未返回 message 时的兜底文案（优先使用服务端 message）
const HTTP_STATUS_MESSAGES: Record<number, string> = {
  403: '没有权限执行此操作',
  404: '请求的资源不存在',
  413: '上传内容超过大小限制',
  500: '服务器内部错误，请稍后重试',
  502: '后端服务暂不可用，请稍后重试',
  503: '后端服务暂不可用，请稍后重试',
  504: '后端服务响应超时，请稍后重试',
}

request.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    // 文件下载（blob）不套用业务 envelope 校验
    if (response.config.responseType === 'blob') {
      return response
    }
    const data = response.data
    if (data.code !== 0) {
      return Promise.reject(new Error(data.message || '请求失败'))
    }
    return response
  },
  async (error) => {
    const originalRequest = error.config
    const url: string = originalRequest?.url ?? ''
    const isAuthPath = AUTH_PUBLIC_PATHS.some((p) => url.endsWith(p))
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthPath) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshSubscribers.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`
              resolve(request(originalRequest))
            },
            reject,
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshToken = getRefreshToken()
        if (!refreshToken) {
          throw new Error('No refresh token')
        }
        const res = await axios.post<ApiResponse>(`${getApiBase()}/auth/refresh`, {
          refresh_token: refreshToken,
        })
        const data = res.data.data as any
        setTokens(data.access_token, data.refresh_token)
        onRefreshed(data.access_token)
        originalRequest.headers.Authorization = `Bearer ${data.access_token}`
        return request(originalRequest)
      } catch (refreshErr) {
        onRefreshFailed(refreshErr)
        clearAuth()
        window.location.href = '/login'
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }
    // 后端在非 2xx 时仍返回统一结构 { code, message }，优先透出服务端文案，
    // 避免前端只显示 "Request failed with status code 502"。
    if (!error.response) {
      const message = error.code === 'ECONNABORTED'
        ? '请求超时，请稍后重试'
        : '网络连接失败，请检查网络或后端地址配置'
      return Promise.reject(new Error(message))
    }
    const serverMessage = error.response?.data?.message
    if (!serverMessage && error.response.status in HTTP_STATUS_MESSAGES) {
      return Promise.reject(new Error(HTTP_STATUS_MESSAGES[error.response.status]))
    }
    if (serverMessage) {
      const wrapped = new Error(serverMessage) as Error & { response?: unknown; config?: unknown }
      wrapped.response = error.response
      wrapped.config = error.config
      return Promise.reject(wrapped)
    }
    return Promise.reject(error)
  },
)

export async function getResponse<T = any>(
  url: string,
  params?: Record<string, any>,
): Promise<ApiResponse<T>> {
  const res = await request.get<ApiResponse<T>>(url, { params })
  return res.data
}

export async function postResponse<T = any>(
  url: string,
  data?: any,
): Promise<ApiResponse<T>> {
  const res = await request.post<ApiResponse<T>>(url, data)
  return res.data
}

export async function putResponse<T = any>(
  url: string,
  data?: any,
): Promise<ApiResponse<T>> {
  const res = await request.put<ApiResponse<T>>(url, data)
  return res.data
}

export async function deleteResponse<T = any>(
  url: string,
): Promise<ApiResponse<T>> {
  const res = await request.delete<ApiResponse<T>>(url)
  return res.data
}

export default request
