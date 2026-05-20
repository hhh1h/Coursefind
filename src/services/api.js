/**
 * ============================================================
 *  API 服务层 - 连接后端数据库
 * ============================================================
 * 
 * 所有数据操作（帖子、点赞、评论）都通过这里发送到后端
 * 后端写入 MySQL 数据库，实现真正的持久化！
 */

// 开发环境使用相对路径（Vite 代理到 localhost:3001）
// 生产环境可配置为完整 URL
const API_BASE = '/api'

// ============================================================
//  基础请求封装
// ============================================================

async function request(url, options = {}) {
  try {
    // 自动附加 JWT Token（如果已登录）
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    }
    try {
      const token = localStorage.getItem('coursefind_token')
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
    } catch {}

    const response = await fetch(`${API_BASE}${url}`, {
      headers,
      ...options
    })
    
    const data = await response.json()
    
    if (!response.ok) {
      console.error(`[API] ${url} failed:`, data.error)
      throw new Error(data.error || '请求失败')
    }
    
    return data
  } catch (e) {
    console.warn(`[API] ${url} error:`, e.message)
    // 网络错误时返回 null（不阻塞 UI）
    return { success: false, data: [], error: e.message }
  }
}

// ============================================================
//  帖子 API
// ============================================================
export const postApi = {

  /** 获取帖子列表 */
  async getPosts(tab = 'recommend') {
    const res = await request(`/posts?tab=${tab}`)
    return res.data || []
  },

  /** 获取帖子详情 */
  async getPost(id) {
    const res = await request(`/posts/${id}`)
    return res.data || null
  },

  /**
   * 切换点赞状态（核心接口！）
   *
   * 后端执行事务：
   * 1. 检查/创建 like_record 记录（唯一索引防重复）
   * 2. 更新 evaluation.like_count 计数器
   * 3. 返回最终状态
   */
  async toggleLike(postId) {
    const res = await request(`/posts/${postId}/toggle-like`, {
      method: 'POST'
    })
    return res.data // { liked, count }
  },

  /** 删除帖子（管理员权限） */
  async deletePost(postId) {
    const res = await request(`/posts/${postId}`, {
      method: 'DELETE'
    })
    return res
  }
}

// ============================================================
//  评论 API
// ============================================================
export const commentApi = {

  /** 获取评论列表 */
  async getByPostId(postId) {
    const res = await request(`/posts/${postId}/comments`)
    return res.data || []
  },

  /** 发表评论 */
  async create(postId, content) {
    const res = await request(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content })
    })
    return res.data
  },

  /** 切换评论点赞 */
  async toggleLike(commentId) {
    const res = await request(`/comments/${commentId}/toggle-like`, {
      method: 'POST'
    })
    return res.data // { liked, count }
  }
}

// ============================================================
//  用户 API
// ============================================================
export const userApi = {

  /** 获取当前用户所有点赞记录（用于恢复点赞状态） */
  async getLikes() {
    const res = await request('/user/likes')
    return res.data || []
  },

  /** 检查是否已点赞某目标 */
  async checkLike(targetType, targetId) {
    // 通过 getLikes 本地检查即可
    const likes = await this.getLikes()
    return likes.some(l => l.target_type === targetType && l.target_id === targetId)
  }
}

// ============================================================
//  课程 API
// ============================================================
export const courseApi = {
  async getAll() {
    const res = await request('/courses')
    return res.data || []
  }
}

// ============================================================
//  课表 API
// ============================================================
export const scheduleApi = {
  async get() {
    const res = await request('/schedule')
    return res.data || []
  }
}
