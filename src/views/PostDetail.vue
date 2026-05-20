<template>
  <div class="post-detail">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="goBack">‹</span>
      <span class="title">帖子详情</span>
      <span v-if="isAdmin" class="admin-action" @click="handleAdminAction">管理</span>
      <span v-else class="share">分享</span>
    </div>

    <!-- 帖子内容（从全局状态获取） -->
    <div class="post-content" v-if="post">
      <div class="post-header">
        <span :class="['tag', post.tagType]">{{ post.tag }}</span>
        <span class="emoji">{{ post.emoji }}</span>
      </div>
      
      <h1 class="post-title">{{ post.title }}</h1>
      
      <div class="author-info">
        <div :class="['avatar', post.avatarColor]">{{ post.author[0] }}</div>
        <div class="author-detail">
          <span class="name">{{ post.author }}</span>
          <span class="meta">{{ post.college }} · {{ post.time }}</span>
        </div>
      </div>
      
      <div class="post-body">
        <p>{{ post.fullContent || post.content || '暂无详细内容' }}</p>
      </div>
      
      <div class="course-tag" v-if="post.course">
        <span class="tag-icon">📚</span>
        <span>课程:{{ post.course }}</span>
      </div>
      
      <!-- 互动栏（使用全局状态同步点赞） -->
      <div class="interaction-bar">
        <div class="interaction-item">
          <svg class="action-icon" viewBox="0 0 24 24"><path fill="#6B7280" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.27 2.67 3.22 4.5 6.07 5.82L12 21l4.93-3.18C19.78 16.5 21.73 14.17 23 11.5c-1.73-4.39-6-7.5-11-7.5zM12 15c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z"/></svg>
          <span>{{ post.views }}</span>
        </div>
        <LikeButton 
          ref="likeButtonRef"
          v-model="post.isLiked"
          :initial-count="post.likes"
          @change="(e) => onLikeChange(e)"
        />
        <div class="interaction-item collect-btn" :class="{ collected: isCollected }" @click="toggleCollect">
          <svg class="collect-icon" viewBox="0 0 24 24">
            <path :fill="isCollected ? '#F59E0B' : 'none'" :stroke="isCollected ? '#F59E0B' : '#6B7280'" stroke-width="2" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.509c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.865 0zM12 15.36l3.75 2.25v-10.5a45.263 45.263 0 00-7.5 0v10.5L12 15.36z"/>
          </svg>
          <span>{{ isCollected ? '已收藏' : '收藏' }}</span>
        </div>
      </div>
    </div>

    <!-- 评论列表（从全局状态获取） -->
    <div class="comments-section" v-if="post">
      <h3 class="section-title">评论 ({{ comments.length }})</h3>
      
      <div v-if="comments.length === 0" class="empty-comments">
        <span class="empty-icon">💬</span>
        <p>暂无评论，快来发表第一条吧~</p>
      </div>
      
      <div v-for="comment in comments" :key="comment.id" class="comment-item">
        <div :class="['avatar', comment.avatarColor]">{{ comment.author[0] }}</div>
        <div class="comment-content">
          <div class="comment-header">
            <span class="author">{{ comment.author }}</span>
            <span class="time">{{ comment.time }}</span>
          </div>
          <p class="comment-text">{{ comment.content }}</p>
          <div class="comment-actions">
            <span class="reply-btn" @click="replyComment(comment)">回复</span>
            <span 
              :class="['action-btn', { liked: comment.isLiked, 'like-animating': comment.isLikeAnimating }]"
              @click="likeCommentWithAnimation(comment)"
            >
              <svg viewBox="0 0 24 24">
                <path 
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                  :fill="comment.isLiked ? '#EF4444' : 'none'"
                  :stroke="comment.isLiked ? '#EF4444' : '#9CA3AF'"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              <span>{{ comment.likes }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部输入框 -->
    <div class="input-bar">
      <input 
        v-model="commentText" 
        type="text" 
        placeholder="写下你的评论..."
        @keyup.enter="submitComment"
      >
      <button class="send-btn" @click="submitComment">发送</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LikeButton from '@/components/LikeButton.vue'
import { usePostStore } from '@/composables/usePostStore.js'
import { useAuthStore } from '@/composables/useAuthStore'

const route = useRoute()
const router = useRouter()

// 使用全局 store（posts 返回原始 reactive 对象）
const { getPost, getComments, addComment, toggleCommentLike, togglePostLike, fetchComments, deletePost } = usePostStore()
const { isAdmin } = useAuthStore()

// 从路由获取帖子ID
const postId = computed(() => parseInt(route.params.id))

// 帖子数据（直接引用 store 中的原始 reactive 对象）
const post = computed(() => getPost(postId.value))

// 🔑 LikeButton 组件引用（用于重置动画状态）
const likeButtonRef = ref(null)

// 收藏状态（本地即可）
const isCollected = ref(false)

// 评论列表（从全局状态获取 - reactive 数组引用）
const comments = ref([])
const commentText = ref('')

// 防抖常量
const LIKE_DEBOUNCE_MS = 300

// ============================================================
//  初始化：加载帖子数据 + 重置动画状态
// ============================================================
onMounted(() => {
  loadPostData()
  // 🔑 重置 LikeButton 动画状态（防止从其他页面返回时残留旧动画）
  nextTick(() => {
    if (likeButtonRef.value) {
      likeButtonRef.value.reset()
    }
  })
})

watch(postId, () => {
  // 切换帖子时也重置动画
  if (likeButtonRef.value) {
    likeButtonRef.value.reset()
  }
  loadPostData()
})

async function loadPostData() {
  const id = postId.value
  const postData = getPost(id)
  
  if (postData) {
    // 🔑 从数据库加载真实的评论数据（替换默认数据）
    const dbComments = await fetchComments(id)
    comments.value = dbComments || []
    console.log(`[Detail] ✅ loaded #${id} liked=${postData.isLiked} likes=${postData.likes} comments=${comments.value.length}`)
  } else {
    // 🔑 帖子不存在：不强制跳转，显示空状态或提示
    console.warn(`[Detail] ⚠️ 帖子 #${id} 不存在`)
    // 延迟重试（等 API 加载完）
    setTimeout(async () => {
      const retryData = getPost(id)
      if (retryData) {
        const dbComments = await fetchComments(id)
        comments.value = dbComments || []
        console.log(`[Detail] 🔄 重试成功 #${id}`)
      }
    }, 500)
    
    // 如果确实不存在，再跳转
    setTimeout(() => {
      if (!getPost(id)) {
        router.push('/')
      }
    }, 1000)
  }
}

/** 
 * 帖子点赞处理（v8.0: 乐观更新 + API 持久化 + 防双重反转）
 * 
 * 数据流：
 * 1. 用户点击 → LikeButton handleClick()
 * 2. pendingLiked 立即设置 → UI 变红（同一 tick）
 * 3. emit('update:modelValue', newLiked) → v-model 自动同步 post.isLiked ✅
 * 4. emit('change', {liked, count}) → 这里接收
 * 5. post.value.likes = event.count (乐观显示)
 * 6. await togglePostLike(id) → 尝试写入数据库
 * 7. 仅 API 成功时用 DB 权威值覆盖；失败则保留乐观更新
 */
async function onLikeChange(event) {
  if (!post.value) return
  
  // 🔑 第 4-5 步：v-model 已同步 isLiked，这里只同步 likes
  post.value.likes = event.count
  
  // 🔑 第 6 步：尝试写入数据库
  try {
    const dbResult = await togglePostLike(postId.value)
    
    // 🔑 第 7 步：仅当 API 明确成功返回时才用 DB 值覆盖
    // （togglePostLike 失败时会返回当前状态，不需要再覆盖）
    if (dbResult && typeof dbResult.liked === 'boolean') {
      // DB 值和当前值应该一致，但为确保绝对一致，做一次同步
      post.value.isLiked = dbResult.liked
      post.value.likes = dbResult.count
    }
    
    console.log(`[Detail] #${postId.value} 👍 最终: liked=${post.value.isLiked} likes=${post.value.likes}`)
  } catch (e) {
    // API 完全异常（网络错误等）→ 保留乐观更新值，不做任何改变
    console.warn(`[Detail] ⚠️ #${postId.value} 离线模式: 保留 liked=${post.value.isLiked}`)
  }
}

// 收藏切换
function toggleCollect() {
  const now = Date.now()
  if (now - (window._lastCollectTime || 0) < LIKE_DEBOUNCE_MS) return
  window._lastCollectTime = now
  isCollected.value = !isCollected.value
}

// 提交评论
function submitComment() {
  if (!commentText.value.trim()) return

  addComment(postId.value, {
    content: commentText.value.trim(),
    author: '我',
    avatarColor: 'purple'
  })

  comments.value = getComments(postId.value) || []
  commentText.value = ''
}


function replyComment(comment) {
  commentText.value = `@${comment.author} `
  document.querySelector('.input-bar input')?.focus()
}

// 评论点赞（v8.0: 同时乐观更新 isLiked + likes，确保 UI 一致）
async function likeCommentWithAnimation(comment) {
  const now = Date.now()
  const lockKey = `cmt_${postId.value}_${comment.id}`
  const lastClick = parseInt(sessionStorage.getItem(lockKey) || '0')
  
  if (now - lastClick < LIKE_DEBOUNCE_MS) return
  sessionStorage.setItem(lockKey, now.toString())

  // 🔑 乐观更新：同时切换 isLiked 和 likes（确保 UI 立即正确显示）
  const wasLiked = comment.isLiked
  comment.isLiked = !wasLiked
  comment.likes += wasLiked ? -1 : 1  // 取消 -1，点赞 +1
  if (comment.likes < 0) comment.likes = 0 // 确保不为负

  // 动画立即触发
  comment.isLikeAnimating = true
  setTimeout(() => { comment.isLikeAnimating = false }, 400)

  // 调用 API 写入数据库
  try {
    const dbResult = await toggleCommentLike(postId.value, comment.id)
    // 用数据库返回的权威值覆盖（确保与 DB 完全一致）
    if (dbResult && typeof dbResult.liked === 'boolean') {
      comment.isLiked = dbResult.liked
      comment.likes = dbResult.count
    }
    console.log(`[Detail] 💬 评论#${comment.id} ✅ DB: liked=${comment.isLiked} likes=${comment.likes}`)
  } catch (e) {
    // 🔑 API 失败时的降级：保留乐观更新（不翻转，不回滚）
    console.warn(`[Detail] ⚠️ 评论#${comment.id} 离线模式: liked=${comment.isLiked}`)
    // 乐观更新已正确切换 isLiked + likes，保持即可
  }
}

function goBack() {
  router.back()
}

// 管理员操作
async function handleAdminAction() {
  if (!post.value) return
  const action = confirm('点击「确定」删除该帖子，点击「取消」返回')
  if (action) {
    await deletePost(postId.value)
    alert('帖子已删除')
    router.push('/forum')
  }
}
</script>

<style lang="scss" scoped>
.post-detail {
  min-height: 100vh;
  background: #F7F8FC;
  padding-bottom: 80px;
  // 顶部安全区域
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #F3F4F6;
  position: sticky;
  top: 0;
  z-index: 10;
  
  .back { 
    font-size: 28px; 
    color: #1A1F36; 
    cursor: pointer;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;
    border-radius: 50%;
    
    &:hover {
      background: rgba(99, 102, 241, 0.08);
    }
  }
  .title { font-size: 16px; font-weight: 600; color: #1A1F36; }
  .share,
  .admin-action {
    font-size: 14px;
    color: #6366F1;
    cursor: pointer;
    padding: 6px 10px;
    transition: background 0.2s;
    border-radius: 8px;

    &:hover {
      background: rgba(99, 102, 241, 0.08);
    }
  }

  .admin-action {
    color: #EF4444;

    &:hover {
      background: rgba(239, 68, 68, 0.08);
    }
  }
}

.post-content {
  background: #fff;
  padding: 16px;
  margin-bottom: 12px;
  
  .post-header {
    display: flex;
    align-items: center;
    gap: 8px;
    
    .tag {
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      
      &.help { background: #FFF1F2; color: #E11D48; }
      &.share { background: #EFF6FF; color: #2563EB; }
      &.consult { background: #FEF3C7; color: #D97706; }
    }
    
    .emoji { font-size: 18px; }
  }
  
  .post-title {
    margin-top: 12px;
    font-size: 20px;
    font-weight: 700;
    color: #1A1F36;
    line-height: 1.4;
  }
  
  .author-info {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 16px;
    
    .avatar {
      width: 40px;
      height: 40px;
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      font-weight: 700;
      color: #fff;
      
      &.purple { background: linear-gradient(135deg, #A78BFA 0%, #6366F1 100%); }
      &.orange { background: linear-gradient(135deg, #FB923C 0%, #F97316 100%); }
      &.pink { background: linear-gradient(135deg, #F472B6 0%, #EC4899 100%); }
    }
    
    .author-detail {
      .name { font-size: 15px; font-weight: 600; color: #1A1F36; }
      .meta { font-size: 12px; color: #9CA3AF; display: block; margin-top: 2px; }
    }
  }
  
  .post-body {
    margin-top: 20px;
    
    p {
      font-size: 15px;
      line-height: 1.8;
      color: #374151;
    }
  }
  
  .course-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 16px;
    padding: 8px 12px;
    background: #F3F4F6;
    border-radius: 8px;
    font-size: 13px;
    color: #6B7280;
    
    .tag-icon { font-size: 14px; }
  }
  
  .interaction-bar {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid #F3F4F6;
    
    .interaction-item {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 13px;
      color: #6B7280;
      
      .action-icon {
        width: 18px;
        height: 18px;
        opacity: 0.7;
        
        &:hover { opacity: 1; }
      }
      
      &.collect-btn {
        cursor: pointer;
        padding: 4px 8px;
        border-radius: 12px;
        transition: all 0.2s ease;
        
        .collect-icon {
          width: 18px;
          height: 18px;
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        
        &.collected {
          color: #F59E0B;
          
          .collect-icon {
            animation: starPop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
          }
          
          span { font-weight: 600; }
        }
        
        &:hover:not(.collected) {
          background: rgba(245, 158, 11, 0.08);
        }
        
        &:active {
          .collect-icon { transform: scale(0.85); }
        }
      }
    }
  }
}

.comments-section {
  background: #fff;
  padding: 16px;
  
  .section-title {
    font-size: 16px;
    font-weight: 600;
    color: #1A1F36;
    margin-bottom: 16px;
  }

  .empty-comments {
    text-align: center;
    padding: 40px 20px;

    .empty-icon {
      font-size: 48px;
      display: block;
      margin-bottom: 12px;
    }

    p {
      font-size: 14px;
      color: #9CA3AF;
      margin: 0;
    }
  }
  
  .comment-item {
    display: flex;
    gap: 12px;
    padding-bottom: 16px;
    border-bottom: 1px solid #F3F4F6;
    margin-bottom: 16px;
    
    &:last-child { border-bottom: none; }
    
    .avatar {
      width: 36px;
      height: 36px;
      border-radius: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 700;
      color: #fff;
      flex-shrink: 0;
      
      &.purple { background: linear-gradient(135deg, #A78BFA 0%, #6366F1 100%); }
      &.orange { background: linear-gradient(135deg, #FB923C 0%, #F97316 100%); }
      &.pink { background: linear-gradient(135deg, #F472B6 0%, #EC4899 100%); }
    }
    
    .comment-content {
      flex: 1;
      
      .comment-header {
        display: flex;
        justify-content: space-between;
        
        .author { font-size: 14px; font-weight: 600; color: #1A1F36; }
        .time { font-size: 12px; color: #9CA3AF; }
      }
      
      .comment-text {
        margin-top: 8px;
        font-size: 14px;
        line-height: 1.6;
        color: #374151;
      }
      
      .comment-actions {
        display: flex;
        gap: 16px;
        margin-top: 10px;
        align-items: center;
        
        .action-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          color: #9CA3AF;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 12px;
          transition: all 0.2s ease;
          
          &:hover { 
            background: rgba(99, 102, 241, 0.06); 
            color: #6366F1; 
          }
          
          &.liked { 
            color: #EF4444; 
            
            &:hover {
              background: rgba(239, 68, 68, 0.08);
              color: #EF4444;
            }
            
            svg path { fill: #EF4444 !important; }
          }
          
          // 点赞动画
          &.like-animating {
            animation: likeBounce 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
          }
          
          svg {
            width: 14px;
            height: 14px;
            transition: transform 0.2s;
            
            path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
          }
        }
        
        .reply-btn {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-size: 12px;
          color: #9CA3AF;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 12px;
          transition: all 0.2s ease;
          
          &:hover { background: rgba(99, 102, 241, 0.06); color: #6366F1; }
        }
      }
    }
  }
}

.input-bar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 375px;
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid #F3F4F6;
  
  input {
    flex: 1;
    padding: 10px 16px;
    border: 1px solid #E5E7EB;
    border-radius: 22px;
    font-size: 14px;
    outline: none;
    transition: border-color 0.2s;
    
    &:focus { border-color: #6366F1; }
  }
  
  .send-btn {
    padding: 10px 20px;
    background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
    color: #fff;
    border: none;
    border-radius: 20px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
    
    &:hover {
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
    }
    
    &:active { transform: scale(0.96); }
  }
}

// ====== 动画关键帧 ======

@keyframes likeBounce {
  0% { transform: scale(1); }
  30% { transform: scale(1.35); }
  50% { transform: scale(1.15); }
  70% { transform: scale(1.25); }
  100% { transform: scale(1); }
}

@keyframes starPop {
  0% { transform: scale(0.8) rotate(-10deg); }
  50% { transform: scale(1.3) rotate(8deg); }
  75% { transform: scale(0.95); }
  100% { transform: scale(1) rotate(0deg); }
}

@keyframes heartBeat {
  0% { transform: scale(1); }
  25% { transform: scale(1.2); }
  50% { transform: scale(1); }
  75% { transform: scale(1.15); }
  100% { transform: scale(1); }
}
</style>
