/**
 * ============================================================
 *  全局状态管理中心 v5.0 (数据库版)
 * ============================================================
 * 
 * 🔑 核心变化：
 * - 数据源从 localStorage → MySQL 数据库（通过 API）
 * - 点赞操作调用后端事务接口，保证原子性和持久化
 * - 评论操作写入数据库，触发器自动更新计数
 * 
 * 架构:
 * ┌─────────────┐   HTTP/JSON    ┌──────────────┐   MySQL    ┌──────────┐
 * │  前端 Store  │ ───────────→ │  后端 API     │ ────────→ │ MySQL DB │
 * │ (Vue reactive)│               │ (Express+mysql2)│            │          │
 * └─────────────┘               └──────────────┘            └──────────┘
 */
import { reactive, computed } from 'vue'
import { postApi, commentApi } from '@/services/api.js'
import { useTagManager } from './useTagManager.js'

// ============================================================
//  初始数据（作为离线/加载中的默认值）
// ============================================================
const DEFAULT_POSTS = [
  {
    id: 1, tag: '课程求助', tagType: 'help', emoji: '🚨',
    title: '计网实验报告怎么写?求学长学姐指点!',
    excerpt: '学长学姐们!请问第五次实验的实验报告格式是什么样的?',
    fullContent: '学长学姐们！请问第五次实验的实验报告格式是什么样的？需要包含哪些内容？有没有模板可以参考一下？谢谢大家！',
    author: '张三', avatarColor: 'purple', college: '计算机学院',
    time: '1天前', course: '计算机网络', courseId: 'CS301',
    views: 123, likes: 8, isLiked: false, category: 'help'
  },
  {
    id: 2, tag: '经验分享', tagType: 'share', emoji: '💡',
    title: '想读软件工程的可以进来看看',
    excerpt: '软件工程平时的给分和作业情况分析,想了解的同学快来看看!',
    fullContent: '软件工程平时的给分和作业情况分析。这门课主要讲软件开发生命周期、设计模式等内容。',
    author: '李四', avatarColor: 'orange', college: '计算机学院',
    time: '3天前', course: '软件工程', courseId: 'SE201',
    views: 256, likes: 45, isLiked: false, category: 'share'
  },
  {
    id: 3, tag: '选课咨询', tagType: 'consult', emoji: '🤔',
    title: '医学专业大一新生怎么选课?',
    excerpt: '求医学专业的学长学姐指点迷津，不知道该选哪些基础课程比较好...',
    fullContent: '求医学专业的学长学姐指点迷津！我是大一新生，不太了解选课系统...',
    author: '王五', avatarColor: 'pink', college: '医学院',
    time: '2小时前', course: null, courseId: null,
    views: 24, likes: 0, isLiked: false, category: 'consult'
  },
  {
    id: 4, tag: '课程求助', tagType: 'help', emoji: '🚨',
    title: '数据结构与算法期末考试重点?',
    excerpt: '马上要期末了,求学长学姐给点复习建议和考试重点范围!',
    fullContent: '马上要期末了！求学长学姐给点复习建议和考试重点范围！',
    author: '赵六', avatarColor: 'purple', college: '计算机学院',
    time: '5小时前', course: '数据结构', courseId: 'DS202',
    views: 89, likes: 3, isLiked: false, category: 'help'
  },
  {
    id: 5, tag: '经验分享', tagType: 'share', emoji: '💡',
    title: '高数学习心得分享(附笔记)',
    excerpt: '大一高数95分学姐来分享学习经验和复习资料,需要的同学自取~',
    fullContent: '大一高数95分学姐来分享学习经验！主要内容包括：极限、导数、积分、级数等。',
    author: '孙七', avatarColor: 'orange', college: '数学学院',
    time: '1周前', course: '高等数学', courseId: 'MATH101',
    views: 512, likes: 89, isLiked: false, category: 'share'
  }
]

const DEFAULT_COMMENTS = {
  1: [
    { id: 1, author: '李四', avatarColor: 'orange', content: '实验报告一般要包含实验目的、实验原理、实验步骤、实验结果和分析这几个部分。', time: '20小时前', likes: 12, isLiked: false },
    { id: 2, author: '王五', avatarColor: 'pink', content: '我这边有往年的模板，需要的话可以私信我~', time: '18小时前', likes: 5, isLiked: false }
  ],
  2: [
    { id: 3, author: '小明', avatarColor: 'purple', content: '这门课给分挺公平的，只要认真做项目就能拿到不错的成绩', time: '2天前', likes: 34, isLiked: false }
  ],
  3: [],
  4: [],
  5: [
    { id: 4, author: '学霸君', avatarColor: 'orange', content: '高数重点是微积分和级数，这两块占分最多！', time: '3天前', likes: 67, isLiked: false }
  ]
}

// ============================================================
// 存储键名（localStorage 作为离线缓存/降级方案）
// ============================================================
const CACHE_KEY = 'coursefind_db_cache'

// ============================================================
// 创建 store 实例
// ============================================================

export const createStore = () => {
  const tagManager = useTagManager()

  // Reactive Map 存储
  const postsMap = reactive(new Map())
  const commentsMap = reactive(new Map())

  // 状态标志
  let _ready = false
  let _loading = false
  let _cachedPostIds = new Set()  // 追踪哪些帖子的 isLiked 已从 localStorage 恢复

  // 用默认数据初始化
  DEFAULT_POSTS.forEach(p => {
    postsMap.set(p.id, reactive({ ...p }))
  })
  Object.entries(DEFAULT_COMMENTS).forEach(([id, list]) => {
    commentsMap.set(Number(id), reactive(list))
  })

  // 为每个帖子添加 comments getter
  for (const [id] of postsMap.entries()) {
    installCommentsGetter(id)
  }

  function installCommentsGetter(postId) {
    const post = postsMap.get(postId)
    if (!post || Object.prototype.hasOwnProperty.call(post, '_commentsGetterInstalled')) return
    
    Object.defineProperty(post, 'comments', {
      get() { return commentsMap.get(postId)?.length || 0 },
      configurable: true,
      enumerable: true
    })
    post._commentsGetterInstalled = true
  }

  // ============================================================
  //  计算属性
  // ============================================================
  const posts = computed(() => {
    const result = []
    for (const [id, post] of postsMap.entries()) {
      if (tagManager.isTagBanned(post.tagType)) continue
      result.push(post)
    }
    return result
  })

  // ============================================================
  //  核心：数据库同步方法
  // ============================================================

  /**
   * 从后端 API 加载帖子列表（合并/更新本地默认数据）
   * 
   * 🔑 关键修复：不再清空 postsMap！
   * 采用"先有后优"策略：
   *   1. 默认数据始终可用（兜底）
   *   2. API 数据到达后逐条 merge/更新
   */
  async function fetchPosts() {
    if (_loading) return
    _loading = true

    try {
      console.log('[Store] 📡 正在从数据库加载帖子...')
      const apiPosts = await postApi.getPosts('recommend')
      
      if (Array.isArray(apiPosts) && apiPosts.length > 0) {
        // 🔑 修复：不清空！而是 merge/更新
        for (const p of apiPosts) {
          if (postsMap.has(p.id)) {
            // 已存在的帖子：更新字段
            const existing = postsMap.get(p.id)
            // 🔑 关键：localStorage 缓存优先于 API 值
            // _cachedPostIds 记录哪些帖子已从 localStorage 恢复了 isLiked
            // - 已缓存 → 保持缓存值（用户最近的操作）
            // - 未缓存 → 使用 API 数据库权威值（MySQL 0/1 → boolean）
            if ('isLiked' in p && !_cachedPostIds.has(p.id)) {
              existing.isLiked = !!p.isLiked  // 0→false, 1→true
            }
            // 已从缓存恢复的帖子，isLiked 保持缓存值不动
            
            if ('likes' in p) {
              // likes 优先使用数据库权威值（DB 计数更准确）
              existing.likes = p.likes
            }
            if ('comments' in p) {
              // comments 由 getter 动态计算，不需要存
            }
            // 更新其他可能的字段
            Object.keys(p).forEach(key => {
              if (!['id', 'isLiked', 'likes', 'comments'].includes(key)) {
                existing[key] = p[key]
              }
            })
          } else {
            // 新帖子：添加
            postsMap.set(p.id, reactive({
              ...p,
              category: p.tag_type || p.category,
              tagType: p.tag_type || p.category,
              avatarColor: p.avatarColor || 'purple'
            }))
            installCommentsGetter(p.id)
            
            if (!commentsMap.has(p.id)) {
              commentsMap.set(p.id, reactive([]))
            }
          }
        }

        console.log(`[Store] ✅ 从数据库加载 ${apiPosts.length} 个帖子`)
        
        // 🔑 修复：保存合并后的状态（包含用户缓存中的isLiked），不覆盖用户操作
        saveCurrentState()
      } else {
        console.log('[Store] ⚠️ API 返回空数据，使用默认数据')
      }
    } catch (e) {
      console.warn('[Store] ⚠️ 加载失败，使用缓存或默认数据:', e.message)
      
      // 尝试恢复离线缓存
      restoreCache()
    } finally {
      _loading = false
      _ready = true
    }
  }

  /**
   * 从后端加载指定帖子的评论（替换默认数据，以 API 为权威）
   */
  async function fetchComments(postId) {
    try {
      const apiComments = await commentApi.getByPostId(postId)
      
      if (Array.isArray(apiComments) && apiComments.length > 0) {
        // 🔑 关键修复：API 数据是权威的，直接替换（不合并！）
        // ⚠️ MySQL CASE WHEN 返回 0/1，需要转换为 boolean
        const normalized = apiComments.map(c => ({
          ...c,
          isLiked: !!c.isLiked  // 0→false, 1→true
        }))
        commentsMap.set(postId, reactive(normalized))
        
        console.log(`[Store] 💬 #${postId} 评论已从DB加载 (${normalized.length}条)`)
      } else {
        // API 返回空 → 保持默认数据不变（兜底）
        if (!commentsMap.has(postId)) {
          commentsMap.set(postId, reactive([]))
        }
        console.log(`[Store] 💬 #${postId} 无评论数据，使用默认`)
      }
    } catch (e) {
      console.warn(`[Store] ⚠️ 加载 #${postId} 评论失败:`, e.message)
    }
    
    return commentsMap.get(postId) || []
  }

  // ============================================================
  //  点赞操作（核心：调用后端 API 实现持久化）
  // ============================================================

  /**
   * 切换帖子点赞
   * 
   * 调用后端 POST /api/posts/:id/toggle-like
   * 后端在数据库中执行事务：
   *   1. INSERT/DELETE like_record 表（唯一索引防重复）
   *   2. UPDATE evaluation.like_count 计数器
   *   3. 返回最终 { liked, count }
   */
  /**
   * 切换帖子点赞（v7.0: 单向同步，不自动翻转）
   * 
   * 🔑 关键设计：不再在 catch 中自动翻转状态！
   * 
   * 原因：调用方 (onLikeChange) 已经通过 v-model/乐观更新设置了正确值。
   *      如果这里再 !isLiked，会导致双重反转 → 状态归零!
   * 
   * 行为：
   * - API 成功 → 用 DB 权威值覆盖（确保一致性）
   * - API 失败 → 返回当前值（不改变，保留调用方的乐观更新）
   */
  async function togglePostLike(postId) {
    const post = postsMap.get(postId)
    if (!post) return { liked: false, count: 0 }

    try {
      const result = await postApi.toggleLike(postId)

      if (result && typeof result.liked === 'boolean') {
        // ✅ API 成功：用数据库权威值覆盖
        post.isLiked = result.liked
        post.likes = result.count
        console.log(`[Store] 👍 #${postId} DB synced: liked=${result.liked}, count=${result.count}`)
        // 🔑 立即保存到 localStorage（确保刷新后恢复）
        saveCurrentState()
        return result
      } else {
        // API 返回异常格式：保持当前状态不变
        console.warn(`[Store] ⚠️ #${postId} API 返回格式异常，保持状态`)
        saveCurrentState()
        return { liked: post.isLiked, count: post.likes }
      }
    } catch (e) {
      // 🔑 API 失败：不翻转！保留乐观更新值并保存到 localStorage
      console.warn(`[Store] ⚠️ #${postId} 离线模式（保持 liked=${post.isLiked}, ${e.message})`)
      saveCurrentState()
      return { liked: post.isLiked, count: post.likes }
    }
  }

  /**
   * 切换评论点赞（v7.0: 单向同步，不自动翻转）
   * 
   * 与 togglePostLike 相同的设计：
   * - 调用方已通过乐观更新设置正确值
   * - catch 中不再翻转，保留当前状态
   */
  async function toggleCommentLike(postId, commentId) {
    const comments = commentsMap.get(postId)
    if (!comments) return null

    const comment = comments.find(c => c.id === commentId)
    if (!comment) return null

    try {
      const result = await commentApi.toggleLike(commentId)
      
      if (result && typeof result.liked === 'boolean') {
        // ✅ API 成功：用 DB 权威值覆盖
        comment.isLiked = result.liked
        comment.likes = result.count
        // 🔑 立即保存到 localStorage（确保刷新后恢复）
        saveCurrentState()
        return result
      } else {
        console.warn(`[Store] ⚠️ 评论#${commentId} API 返回异常`)
        saveCurrentState()
        return { liked: comment.isLiked, count: comment.likes }
      }
    } catch (e) {
      // 🔑 API 失败：保留乐观更新值并保存到 localStorage
      console.warn(`[Store] ⚠️ 评论#${commentId} 离线模式 (${e.message})`)
      saveCurrentState()
      return { liked: comment.isLiked, count: comment.likes }
    }
  }

  // ============================================================
  //  评论 CRUD（写入数据库）
  // ============================================================

  async function addComment(postId, data) {
    try {
      const newComment = await commentApi.create(postId, data.content)
      
      if (newComment && newComment.id) {
        // 添加到本地状态
        if (!commentsMap.has(postId)) {
          commentsMap.set(postId, reactive([]))
        }
        commentsMap.get(postId).push(reactive(newComment))

        // 触发器会自动更新 evaluation.comment_count
        // 但我们也需要刷新本地帖子计数（通过 getter 自动反映）

        console.log(`[Store] 💬 #${postId} 新评论已写入DB: id=${newComment.id}`)
        return newComment
      }
    } catch (e) {
      console.error('[Store] ❌ 发表评论失败:', e.message)
      // 降级：仅本地添加
      if (!commentsMap.has(postId)) {
        commentsMap.set(postId, reactive([]))
      }
      const local = reactive({
        id: Date.now(),
        author: data.author || '我',
        avatarColor: data.avatarColor || 'purple',
        content: data.content,
        time: '刚刚',
        likes: 0,
        isLiked: false
      })
      commentsMap.get(postId).push(local)
      return local
    }
  }

  // ============================================================
  //  查询方法
  // ============================================================

  function getPost(id) {
    return postsMap.get(id) || null
  }

  function getComments(postId) {
    if (!commentsMap.has(postId)) {
      commentsMap.set(postId, reactive([]))
    }
    return commentsMap.get(postId)
  }

  function setPostState(postId, { isLiked, likes }) {
    const post = postsMap.get(postId)
    if (!post) return false
    if (isLiked !== undefined) post.isLiked = isLiked
    if (likes !== undefined) post.likes = likes
    return true
  }

  function setCurrentPost(id) { /* 占位 */ }

  /** 删除帖子（管理员权限） */
  async function deletePost(postId) {
    try {
      // 调用后端 API 删除
      await postApi.deletePost(postId)
    } catch (e) {
      console.warn('[Store] 删除帖子 API 失败，使用本地删除:', e.message)
    }

    // 本地也删除（确保 UI 立即更新）
    const existed = postsMap.has(postId)
    if (existed) {
      postsMap.delete(postId)
      commentsMap.delete(postId)
      saveCurrentState()
    }
    return existed
  }

  function removeComment(postId, commentId) {
    const comments = getComments(postId)
    const idx = comments.findIndex(c => c.id === commentId)
    if (idx > -1) comments.splice(idx, 1)
  }

  // ============================================================
  //  离线缓存（localStorage 降级方案）
  // ============================================================

  /** 
   * 保存当前状态到 localStorage（用于离线持久化）
   * 
   * 🔑 v5.1 修复：始终保存所有帖子的完整状态，而非仅"变化"的帖子。
   * 
   * 旧逻辑致命 bug：取消点赞后 isLiked 回到默认 false，
   * 与 DEFAULT_POSTS 相同 → 不保存 → localStorage 残留旧值 true →
   * 刷新后 restoreCache() 恢复旧值 → 红心仍亮 ❌
   * 
   * 新逻辑：保存每个帖子的 { isLiked, likes }，无论是否与默认值相同。
   * 这样取消点赞时 false 也会覆盖 localStorage 中旧的 true。
   */
  function saveCurrentState() {
    try {
      const postsSnapshot = []
      for (const [id, post] of postsMap.entries()) {
        postsSnapshot.push({
          id,
          isLiked: !!post.isLiked,  // 确保boolean
          likes: typeof post.likes === 'number' ? post.likes : 0
        })
      }

      localStorage.setItem(CACHE_KEY, JSON.stringify({
        version: '5.1-db',
        savedAt: new Date().toISOString(),
        source: 'user-action',
        posts: postsSnapshot
      }))
      console.log(`[Store] 💾 状态已保存 (${postsSnapshot.length} 个帖子)`)
    } catch (e) {
      console.warn('[Store] ⚠️ 保存状态失败:', e.message)
    }
  }
  function saveCache(apiPosts) {
    try {
      const snapshot = {
        version: '5.0-db',
        savedAt: new Date().toISOString(),
        source: 'database-api',
        posts: apiPosts.map(p => ({
          id: p.id,
          isLiked: p.isLiked || false,
          likes: p.likes || 0,
          tag: p.tag,
          tagType: p.tag_type,
          emoji: p.emoji,
          title: p.title,
          excerpt: p.excerpt,
          fullContent: p.fullContent || p.content,
          author: p.author,
          avatarColor: p.avatarColor,
          college: p.college,
          time: p.time,
          course: p.course,
          views: p.views,
          category: p.category
        }))
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot))
    } catch (e) {}
  }

  /** 恢复缓存 */
  function restoreCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY)
      if (!raw) return
      
      const data = JSON.parse(raw)
      // 🔑 接受两种来源：数据库缓存 和 用户操作缓存
      if (!['database-api', 'user-action'].includes(data.source)) return

      console.log(`[Store] 📂 恢复离线缓存 v${data.version} (${data.source})`)
      
      let count = 0
      for (const p of data.posts) {
        if (postsMap.has(p.id)) {
          const existing = postsMap.get(p.id)
          // 只覆盖可变状态（不覆盖 title, content 等静态字段）
          if ('isLiked' in p && typeof p.isLiked === 'boolean') {
            existing.isLiked = p.isLiked
            _cachedPostIds.add(p.id)  // 标记此帖子已从缓存恢复
            console.log(`[Store]   ↻ #${p.id} isLiked=${p.isLiked}`)
          }
          if ('likes' in p && typeof p.likes === 'number') {
            existing.likes = p.likes
          }
          count++
        }
      }

      if (count > 0) console.log(`[Store] ✅ 恢复 ${count} 个帖子的点赞状态`)
    } catch (e) {
      console.warn('[Store] ⚠️ 缓存恢复失败:', e.message)
    }
  }

  // ============================================================
  //  初始化：先恢复缓存，再从数据库加载
  // ============================================================

  // 🔑 立即恢复 localStorage 缓存（同步，确保首次渲染就有正确状态）
  restoreCache()

  // 异步初始化（不阻塞渲染）
  setTimeout(() => fetchPosts(), 100)

  // ============================================================
  //  公开 API
  // ============================================================
  return {
    get _ready() { return _ready },
    posts,

    // 帖子操作
    getPost,
    togglePostLike,
    setPostState,
    setCurrentPost,
    deletePost,

    // 评论操作
    getComments,
    addComment,
    removeComment,
    toggleCommentLike,

    // 数据库加载
    fetchPosts,
    fetchComments,

    // 标签
    tagManager,
    getAvailableTags: () => tagManager.getAvailableTags(),
    isTagBanned: (t) => tagManager.isTagBanned(t),

    // 工具（兼容旧代码）
    persist: () => {},  // 不再需要手动 persist，API 调用即持久化
    clearCache: () => localStorage.removeItem(CACHE_KEY),
    reset: () => {
      localStorage.removeItem(CACHE_KEY)
      location.reload()
    },

    debug: () => ({
      version: '5.0-db',
      mode: _loading ? 'loading' : (_ready ? 'connected' : 'initializing'),
      postsCount: postsMap.size,
      postsState: Array.from(postsMap.entries()).map(([i, p]) => ({
        id: i,
        liked: p.isLiked,
        likes: p.likes,
        comments: commentsMap.get(i)?.length ?? '?'
      })),
      hasCache: !!localStorage.getItem(CACHE_KEY),
      ready: _ready
    }),

    _postsMap: postsMap,
    _commentsMap: commentsMap
  }
}

// ============================================================
// 单例
// ============================================================
let instance = null

export const usePostStore = () => {
  if (!instance) {
    instance = createStore()
    if (import.meta?.env?.DEV) {
      window.__store = instance
    }
  }
  return instance
}

export default usePostStore
