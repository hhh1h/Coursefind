<template>
  <div class="favorites-page">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="$router.back()">‹</span>
      <span class="title">我的收藏</span>
      <span class="placeholder"></span>
    </div>

    <!-- 收藏列表 -->
    <div class="content" v-if="favoritePosts.length > 0">
      <div 
        v-for="post in favoritePosts" 
        :key="post.id"
        class="fav-item"
        @click="goToPost(post.id)"
      >
        <span :class="['tag', post.tagType]">{{ post.tag }}</span>
        <h3>{{ post.title }}</h3>
        <p class="meta">{{ post.author }} · {{ post.college }}</p>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-state" v-else>
      <span class="icon">⭐</span>
      <p>暂无收藏内容</p>
      <button @click="$router.push('/')">去发现好内容</button>
    </div>

    <TabBar current="profile" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import TabBar from '@/components/TabBar.vue'
import { usePostStore } from '@/composables/usePostStore.js'
import { useScrollMemory } from '@/composables/useScrollMemory.js'

const router = useRouter()
const { posts } = usePostStore()

// 模拟收藏数据（实际应从 store 获取）
const favoritePosts = computed(() => {
  return Array.from(posts.value).filter(p => p.id === 1 || p.id === 5)
})

// 滚动位置记忆
useScrollMemory('/favorites', favoritePosts)

const goToPost = (id) => {
  router.push(`/post/${id}`)
}
</script>

<style lang="scss" scoped>
.favorites-page {
  min-height: 100vh;
  background: #F7F8FC;
  padding-bottom: 84px;
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  
  .back { font-size: 28px; cursor: pointer; }
  .title { font-size: 16px; font-weight: 600; color: #1A1F36; }
  .placeholder { width: 28px; }
}

.content {
  padding: 16px;
  
  .fav-item {
    background: #fff;
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 12px;
    cursor: pointer;
    
    .tag {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      
      &.help { background: #FFF1F2; color: #E11D48; }
      &.share { background: #EFF6FF; color: #2563EB; }
    }
    
    h3 { margin-top: 10px; font-size: 15px; color: #1A1F36; }
    .meta { margin-top: 6px; font-size: 12px; color: #9CA3AF; }
  }
}

.empty-state {
  text-align: center;
  padding: 80px 20px;

  .icon { font-size: 56px; }
  p { margin: 16px 0 24px; color: #9CA3AF; }
  
  button {
    padding: 10px 24px;
    background: linear-gradient(135deg, #6366F1, #8B5CF6);
    color: #fff;
    border: none;
    border-radius: 20px;
    cursor: pointer;
  }
}
</style>
