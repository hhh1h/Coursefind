<template>
  <div class="forum-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1>讨论区</h1>
    </div>

    <!-- 分类选择 -->
    <div class="category-section">
      <div 
        v-for="(category, index) in displayCategories" 
        :key="category.id"
        :class="['category-card', { active: selectedCategory === index }]"
        @click="selectedCategory = index"
      >
        <div class="category-icon">{{ category.icon }}</div>
        <div class="category-info">
          <span class="category-name">{{ category.name }}</span>
          <span class="category-desc">{{ category.desc }}</span>
        </div>
      </div>
    </div>

    <!-- 帖子列表（从全局状态获取） -->
    <div class="posts-list" v-if="filteredPosts.length > 0">
      <div
        v-for="post in filteredPosts"
        :key="post.id"
        class="post-item"
        @click="goToPost(post.id)"
      >
        <!-- 管理员删除按钮 -->
        <span v-if="isAdmin" class="admin-delete" @click.stop="handleDeletePost(post.id)">×</span>
        <div :class="['avatar', post.avatarColor]">{{ post.author[0] }}</div>
        <div class="post-content">
          <div class="post-top">
            <span :class="['tag', post.tagType]">{{ post.tag }}</span>
            <span class="time">{{ post.time }}</span>
          </div>
          <h4 class="title">{{ post.title }}</h4>
          <p class="excerpt">{{ post.excerpt }}</p>
          <div class="post-meta">
            <span class="author">{{ post.author }}</span>
            <span class="college">{{ post.college }}</span>
            <div class="stats">
              <span>👁 {{ post.views }}</span>
              <span>💬 {{ post.comments }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-state" v-else>
      <span class="empty-icon">📭</span>
      <p>该分类下暂无帖子</p>
      <button @click="$router.push('/publish')">发布第一个帖子</button>
    </div>

    <!-- 发布按钮 -->
    <div class="fab" @click="$router.push('/publish')">
      <img :src="iconEdit" alt="edit">
      <span>发布帖子</span>
    </div>

    <!-- 底部导航 -->
    <TabBar current="forum" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import TabBar from '@/components/TabBar.vue'
import { usePostStore } from '@/composables/usePostStore.js'
import { useScrollMemory } from '@/composables/useScrollMemory.js'
import { useAuthStore } from '@/composables/useAuthStore'

// 图标 (ES Module)
import iconEdit from '@/assets/CodeBuddyAssets/26_285/14.svg'

const router = useRouter()
const { posts, getAvailableTags, isTagBanned, setCurrentPost, deletePost } = usePostStore()
const { isAdmin } = useAuthStore()

// 分类（从标签管理器获取，自动过滤黑名单）
const defaultCategories = [
  { id: 'all', icon: '🔥', name: '全部', desc: '查看所有帖子' },
  { id: 1, icon: '🆘', name: '课程求助', desc: '遇到课程问题', type: 'help' },
  { id: 2, icon: '💡', name: '经验分享', desc: '分享学习心得', type: 'share' },
  { id: 3, icon: '🤔', name: '选课咨询', desc: '选课建议', type: 'consult' },
  { id: 4, icon: '📝', name: '考试相关', desc: '备考资料', type: 'exam' }
]

// 显示的类别列表（过滤黑名单）
const displayCategories = computed(() => {
  // 检查是否有可用的管理器标签
  const mgrTags = getAvailableTags()
  
  if (mgrTags.length > 0) {
    return [
      { id: 'all', icon: '🔥', name: '全部', desc: '查看所有帖子' },
      ...mgrTags.map(t => ({
        id: t.id,
        icon: t.icon,
        name: t.name,
        desc: t.description || '',
        type: t.type
      }))
    ]
  }
  
  // 使用默认值但过滤黑名单
  return defaultCategories.filter(c => !c.type || !isTagBanned(c.type))
})

const selectedCategory = ref(0)

// 帖子数据（从全局状态获取 - 确保与首页一致）
const allPosts = computed(() => Array.from(posts.value))

// 根据分类过滤帖子
const filteredPosts = computed(() => {
  const cat = displayCategories.value[selectedCategory.value]
  
  if (!cat || cat.id === 'all') {
    return allPosts.value
  }
  
  return allPosts.value.filter(p => p.tagType === cat.type)
})

// 滚动位置记忆
useScrollMemory('/forum', filteredPosts)

const goToPost = (id) => {
  setCurrentPost(id)
  router.push(`/post/${id}`)
}

// 管理员删除帖子
async function handleDeletePost(postId) {
  if (!confirm('确定要删除该帖子吗？')) return
  try {
    await deletePost(postId)
    alert('帖子已删除')
  } catch (e) {
    console.warn('删除帖子失败:', e)
    alert('删除失败，请稍后重试')
  }
}
</script>

<style lang="scss" scoped>
.forum-page {
  min-height: 100vh;
  background: #F7F8FC;
  padding-bottom: 84px;
  // 顶部安全区域
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

.page-header {
  padding: 16px 20px;
  background: #fff;
  
  h1 {
    font-size: 24px;
    font-weight: 700;
    color: #1A1F36;
  }
}

.category-section {
  padding: 16px;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  
  .category-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px;
    background: #fff;
    border-radius: 12px;
    border: 2px solid transparent;
    cursor: pointer;
    transition: all 0.2s ease;
    
    &:hover {
      border-color: #E0E7FF;
      transform: translateY(-1px);
    }
    
    &.active {
      border-color: #6366F1;
      background: #F8F7FF;
      
      .category-name { color: #6366F1; font-weight: 700; }
    }
    
    .category-icon {
      font-size: 24px;
    }
    
    .category-info {
      display: flex;
      flex-direction: column;
      
      .category-name {
        font-size: 14px;
        font-weight: 600;
        color: #1A1F36;
      }
      
      .category-desc {
        font-size: 11px;
        color: #9CA3AF;
      }
    }
  }
}

  .posts-list {
  padding: 0 16px;

  .post-item {
    display: flex;
    gap: 12px;
    padding: 16px;
    background: #fff;
    border-radius: 12px;
    margin-bottom: 12px;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
    position: relative;

    &:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    }

    .admin-delete {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 24px;
      height: 24px;
      border-radius: 12px;
      background: #EF4444;
      color: #fff;
      font-size: 16px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 2;
      line-height: 1;

      &:hover {
        background: #DC2626;
      }
    }
    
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
    
    .post-content {
      flex: 1;
      min-width: 0;
      
      .post-top {
        display: flex;
        align-items: center;
        gap: 8px;
        
        .tag {
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          
          &.help { background: #FFF1F2; color: #E11D48; }
          &.share { background: #EFF6FF; color: #2563EB; }
          &.consult { background: #FEF3C7; color: #D97706; }
          &.exam { background: #ECFDF5; color: #059669; }
        }
        
        .time {
          font-size: 11px;
          color: #9CA3AF;
          margin-left: auto;
        }
      }
      
      .title {
        margin-top: 8px;
        font-size: 14px;
        font-weight: 600;
        color: #1A1F36;
        line-height: 1.4;
      }
      
      .excerpt {
        margin-top: 4px;
        font-size: 12px;
        color: #6B7280;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      
      .post-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 8px;
        font-size: 11px;
        color: #9CA3AF;
        
        .stats {
          margin-left: auto;
          display: flex;
          gap: 8px;
        }
      }
    }
  }
}

.empty-state {
  text-align: center;
  padding: 60px 20px;

  .empty-icon {
    font-size: 56px;
    display: block;
    margin-bottom: 12px;
  }

  p {
    font-size: 15px;
    color: #9CA3AF;
    margin-bottom: 20px;
  }

  button {
    padding: 10px 24px;
    background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
    color: #fff;
    border: none;
    border-radius: 20px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.2s;

    &:active {
      transform: scale(0.96);
    }
  }
}

.fab {
  position: fixed;
  right: 20px;
  bottom: 100px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
  border-radius: 24px;
  box-shadow: 0px 10px 25px rgba(99, 102, 241, 0.40);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0px 14px 30px rgba(99, 102, 241, 0.45);
  }
  
  &:active { transform: scale(0.96); }
  
  img { width: 16px; height: 16px; }
}
</style>
