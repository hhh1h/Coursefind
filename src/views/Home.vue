<template>
  <div class="home-page">
    <!-- 搜索栏 -->
    <div class="search-section">
      <div class="search-bar" @click="onSearch">
        <img :src="iconSearch" alt="search" class="search-icon">
        <span class="placeholder">请输入课程或话题</span>
      </div>
    </div>

    <!-- 分类标签 -->
    <div class="category-tabs">
      <div 
        v-for="(tab, index) in tabs" 
        :key="tab.name"
        :class="['tab-item', { active: currentTab === index }]"
        @click="currentTab = index"
      >
        <span>{{ tab.name }}</span>
        <div v-if="currentTab === index" class="tab-indicator"></div>
      </div>
    </div>

    <!-- 帖子列表 -->
    <div class="posts-container">
      <div 
        v-for="post in filteredPosts" 
        :key="post.id" 
        class="post-card"
        @click="goToPost(post.id)"
      >
        <!-- 卡片头部 -->
        <div class="card-header">
          <span :class="['tag', post.tagType]">{{ post.tag }}</span>
          <span class="emoji">{{ post.emoji }}</span>
        </div>
        
        <!-- 标题 -->
        <h3 class="post-title">{{ post.title }}</h3>
        
        <!-- 内容摘要 -->
        <p class="post-excerpt">{{ post.excerpt }}</p>
        
        <!-- 用户信息 -->
        <div class="user-info">
          <div :class="['avatar', post.avatarColor]">{{ post.author[0] }}</div>
          <span class="author-name">{{ post.author }}</span>
          <span class="separator">·</span>
          <span class="college">{{ post.college }}</span>
          <span class="time">{{ post.time }}</span>
        </div>
        
        <!-- 关联课程 -->
        <div class="course-tag" v-if="post.course">
          <img :src="iconBook" alt="book">
          <span>课程:{{ post.course }}</span>
        </div>
        
        <!-- 互动数据 -->
        <div class="interaction-bar" @click.stop>
          <div class="interaction-item">
            <svg class="action-icon" viewBox="0 0 24 24"><path fill="#6B7280" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.27 2.67 3.22 4.5 6.07 5.82L12 21l4.93-3.18C19.78 16.5 21.73 14.17 23 11.5c-1.73-4.39-6-7.5-11-7.5zM12 15c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z"/></svg>
            <span>{{ post.views }}</span>
          </div>
          <!-- 评论按钮：点击跳转到帖子详情（详情页内可点赞） -->
          <div class="interaction-item comment-btn" @click="goToPost(post.id)">
            <svg class="action-icon" viewBox="0 0 24 24"><path fill="#6B7280" d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12zM7 9h10v2H7zm4 4H7v-2h4zm4 0h-2v-2h2z"/></svg>
            <span>{{ post.comments }}</span>
          </div>
          <!-- 🔑 点赞仅限详情页：列表页显示只读状态 -->
          <div class="interaction-item like-display" :class="{ 'is-liked': post.isLiked }">
            <svg class="action-icon" viewBox="0 0 24 24">
              <path :fill="post.isLiked ? '#EF4444' : '#6B7280'" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
            <span>{{ post.likes }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 悬浮发布按钮 -->
    <div class="fab" @click="$router.push('/publish')">
      <img :src="iconEdit" alt="edit">
      <span>发布帖子</span>
    </div>

    <!-- 底部导航 -->
    <TabBar current="home" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import TabBar from '@/components/TabBar.vue'
import { usePostStore } from '@/composables/usePostStore.js'
import { useScrollMemory } from '@/composables/useScrollMemory.js'

// 图标 (ES Module)
import iconSearch from '@/assets/CodeBuddyAssets/26_285/4.svg'
import iconBook from '@/assets/CodeBuddyAssets/26_285/6.svg'
import iconEdit from '@/assets/CodeBuddyAssets/26_285/14.svg'

const router = useRouter()
const store = usePostStore()
const { posts, setCurrentPost } = store
// posts 现在直接返回 reactive 数组（v4.0: 原始对象引用）

// 标签页
const tabs = [
  { name: '推荐' },
  { name: '热门' },
  { name: '最新' },
  { name: '求助' }
]
const currentTab = ref(0)

// 根据标签页过滤帖子（直接操作原始 reactive 对象）
const filteredPosts = computed(() => {
  const tabName = tabs[currentTab.value].name
  
  // posts.value 是 computed 返回的原始 reactive 对象数组
  let result = [...posts.value]  // 浅拷贝数组（元素仍是原始引用）
  
  if (tabName === '求助') result = result.filter(p => p.category === 'help')
  if (tabName === '热门') result.sort((a, b) => b.likes - a.likes)
  if (tabName === '最新') result.sort((a, b) => a.id - b.id)
  
  return result
})

// 搜索
const onSearch = () => {
  // TODO: 跳转搜索页面
}

// 跳转帖子详情
const goToPost = (id) => {
  router.push(`/post/${id}`)
}

// 滚动位置记忆：离开时自动保存，返回时等数据渲染完毕后自动恢复
useScrollMemory('/', filteredPosts)
</script>

<style lang="scss" scoped>
.home-page {
  background: #fff;
  min-height: 100vh;
  padding-bottom: 84px;
  // 顶部安全区域（系统状态栏预留）
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

// 搜索栏
.search-section {
  padding: 0 20px 12px;
  background: #fff;
  
  .search-bar {
    display: flex;
    align-items: center;
    padding: 10px 16px;
    background: #F3F5FA;
    border-radius: 22px;
    gap: 12px;
    
    .search-icon {
      width: 18px;
      height: 18px;
    }
    
    .placeholder {
      font-size: 14px;
      color: #9AA0B4;
    }
  }
}

// 分类标签
.category-tabs {
  display: flex;
  padding: 0 20px;
  background: #fff;
  border-bottom: 1px solid #F0F2F8;
  height: 49px;
  align-items: center;
  
  .tab-item {
    position: relative;
    padding-right: 30px;
    font-size: 15px;
    color: #6B7280;
    font-weight: 500;
    cursor: pointer;
    
    &.active {
      color: #6366F1;
      font-weight: 700;
    }
    
    .tab-indicator {
      position: absolute;
      bottom: -13px;
      left: 50%;
      transform: translateX(-50%);
      
      img {
        width: 16px;
        height: 4px;
      }
      
      &::after {
        content: '';
        display: block;
        width: 16px;
        height: 4px;
        background: linear-gradient(90deg, #6366F1 0%, #8B5CF6 100%);
        border-radius: 2px;
      }
    }
  }
}

// 帖子容器
.posts-container {
  padding: 14px 16px;
  background: #F7F8FC;
  min-height: calc(100vh - 200px);
}

// 帖子卡片
.post-card {
  background: #fff;
  border-radius: 16px;
  padding: 15px 17px;
  margin-bottom: 12px;
  box-shadow: 0px 2px 6px rgba(99, 102, 241, 0.04);
  outline: 1px #EEF0F7 solid;
  outline-offset: -1px;
  cursor: pointer;
  
  .card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    
    .tag {
      display: inline-flex;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      
      &.help { background: #FFF1F2; color: #E11D48; }
      &.share { background: #EFF6FF; color: #2563EB; }
      &.consult { background: #FEF3C7; color: #D97706; }
    }
    
    .emoji {
      font-size: 16px;
    }
  }
  
  .post-title {
    margin-top: 10px;
    font-size: 15px;
    font-weight: 700;
    color: #1A1F36;
    line-height: 1.4;
  }
  
  .post-excerpt {
    margin-top: 6px;
    font-size: 13px;
    color: #4B5563;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  .user-info {
    display: flex;
    align-items: center;
    margin-top: 10px;
    font-size: 12px;
    color: #6B7280;
    gap: 4px;
    
    .avatar {
      width: 22px;
      height: 22px;
      border-radius: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 700;
      color: #fff;
      
      &.purple { background: linear-gradient(135deg, #A78BFA 0%, #6366F1 100%); }
      &.orange { background: linear-gradient(135deg, #FB923C 0%, #F97316 100%); }
      &.pink { background: linear-gradient(135deg, #F472B6 0%, #EC4899 100%); }
    }
    
    .separator {
      margin: 0 2px;
    }
    
    .time {
      margin-left: auto;
    }
  }
  
  .course-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-top: 8px;
    padding: 4px 8px 4px 4px;
    background: #F3F4F6;
    border-radius: 10px;
    font-size: 11px;
    color: #6B7280;
    
    img {
      width: 14px;
      height: 14px;
    }
  }
  
  .interaction-bar {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid #F3F4F6;
    
    .interaction-item {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #6B7280;
      
      .action-icon {
        width: 15px;
        height: 15px;
        opacity: 0.7;
        transition: opacity 0.2s;
        
        &:hover { opacity: 1; }
      }
      
      // 评论按钮样式
      &.comment-btn {
        cursor: pointer;
        padding: 4px 6px;
        border-radius: 8px;
        transition: all 0.2s ease;
        
        &:hover {
          background: rgba(99, 102, 241, 0.08);
          
          .action-icon { opacity: 1; }
          
          span { color: #6366F1; }
        }
        
        &:active {
          transform: scale(0.95);
        }
      }
    }
  }
}

// 悬浮发布按钮
// 只读点赞显示（列表页不可点击，跳转到详情页操作）
.like-display {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #6B7280;
  cursor: default;           /* 非 pointer，表示不可交互 */
  
  .action-icon {
    width: 15px;
    height: 15px;
    transition: opacity 0.2s;
  }
  
  &.is-liked {
    color: #EF4444;
    font-weight: 600;
    
    .action-icon path {
      transition: fill 0.2s ease;
    }
  }
}

.fab {
  position: fixed;
  right: 20px;
  bottom: 90px;           /* TabBar(84px) + 安全间距 */
  z-index: 200;           /* 必须高于 TabBar(z-index=100) */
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
  
  &:active {
    transform: scale(0.96);
  }
  
  img {
    width: 16px;
    height: 16px;
  }
}
</style>
