/**
 * useAuthStore - 用户认证状态管理
 * 功能：登录/注册/登出/Token管理/用户信息缓存
 */
import { reactive, computed } from 'vue'
import axios from 'axios'

const API = axios.create({ baseURL: 'http://localhost:3001/api' })

// ========== 持久化存储工具 ==========
const TOKEN_KEY = 'coursefind_token'
const USER_KEY = 'coursefind_user'

function loadToken() {
  try { return localStorage.getItem(TOKEN_KEY) || '' } catch { return '' }
}
function saveToken(token) {
  try { localStorage.setItem(TOKEN_KEY, token) } catch {}
}
function removeToken() {
  try { localStorage.removeItem(TOKEN_KEY) } catch {}
}

function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}
function saveUser(user) {
  try { localStorage.setItem(USER_KEY, JSON.stringify(user)) } catch {}
}
function removeUser() {
  try { localStorage.removeItem(USER_KEY) } catch {}
}

// ========== 全局单例状态 ==========
const state = reactive({
  token: loadToken(),
  user: loadUser(),
  loading: false,
  error: ''
})

// 设置请求拦截器（每次请求自动带上 JWT token）
API.interceptors.request.use(config => {
  if (state.token) {
    config.headers.Authorization = `Bearer ${state.token}`
  }
  return config
})

// ========== Export ==========
export function useAuthStore() {
  const isLoggedIn = computed(() => !!state.token && !!state.user)
  const isAdmin = computed(() => state.user?.role === 'admin')

  /** 注册新用户 */
  async function register({ username, password, nickname, college, major, grade }) {
    state.loading = true
    state.error = ''
    try {
      const { data } = await API.post('/auth/register', {
        username, password, nickname, college, major, grade
      })
      if (!data.success) {
        state.error = data.error || '注册失败'
        return { success: false, error: state.error }
      }
      // 保存 token 和用户信息
      state.token = data.data.token
      state.user = data.data.user
      saveToken(state.token)
      saveUser(state.user)
      return { success: true }
    } catch (e) {
      state.error = e.response?.data?.error || '网络错误，请稍后重试'
      return { success: false, error: state.error }
    } finally {
      state.loading = false
    }
  }

  /** 登录 */
  async function login({ username, password }) {
    state.loading = true
    state.error = ''
    try {
      const { data } = await API.post('/auth/login', { username, password })
      if (!data.success) {
        state.error = data.error || '登录失败'
        return { success: false, error: state.error }
      }
      state.token = data.data.token
      state.user = data.data.user
      saveToken(state.token)
      saveUser(state.user)
      return { success: true }
    } catch (e) {
      state.error = e.response?.data?.error || '网络错误，请稍后重试'
      return { success: false, error: state.error }
    } finally {
      state.loading = false
    }
  }

  /** 登出 */
  function logout() {
    state.token = ''
    state.user = null
    state.error = ''
    removeToken()
    removeUser()
  }

  /** 刷新用户信息（从服务端拉取最新） */
  async function refreshProfile() {
    if (!state.token) return
    try {
      const { data } = await API.get('/auth/profile')
      if (data.success) {
        state.user = data.data
        saveUser(state.user)
      }
    } catch {
      // token 过期或无效 → 自动登出
      logout()
    }
  }

  /** 更新用户资料 */
  async function updateProfile(updates) {
    if (!state.token) return { success: false, error: '未登录' }
    state.loading = true
    state.error = ''

    // 先本地保存（即使 API 失败也能保留用户修改）
    const localUser = { ...state.user, ...updates }
    state.user = localUser
    saveUser(state.user)

    try {
      const { data } = await API.put('/auth/profile', updates)
      if (!data.success) {
        state.error = data.error || '更新失败'
        // API 返回失败，但本地已保存，返回成功让用户看到效果
        return { success: true, data: localUser, warning: data.error }
      }
      // 合并并保存用户信息（以服务端为准）
      state.user = { ...state.user, ...data.data }
      saveUser(state.user)
      return { success: true, data: state.user }
    } catch (e) {
      // 网络错误，但本地已保存，返回成功
      console.warn('[Auth] updateProfile API failed, using local save:', e.message)
      state.error = ''
      return { success: true, data: localUser, warning: '已本地保存，网络异常时请稍后重试' }
    } finally {
      state.loading = false
    }
  }

  /** 获取带认证头的 axios 实例 */
  function getAuthApi() {
    return API
  }

  return {
    // 状态
    state,
    isLoggedIn,
    isAdmin,
    // 方法
    register,
    login,
    logout,
    refreshProfile,
    updateProfile,
    getAuthApi
  }
}
