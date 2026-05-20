<template>
  <div class="history-page">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="$router.back()">‹</span>
      <span class="title">浏览历史</span>
      <span class="clear" @click="clearHistory">清空</span>
    </div>

    <!-- 历史列表（模拟数据） -->
    <div class="content" v-if="historyList.length > 0">
      <div class="date-group" v-for="(group, date) in groupedHistory" :key="date">
        <div class="date-label">{{ date }}</div>
        <div 
          v-for="item in group" 
          :key="item.id"
          class="history-item"
          @click="goToPost(item.id)"
        >
          <span :class="['tag', item.tagType]">{{ item.tag }}</span>
          <h4>{{ item.title }}</h4>
          <span class="time">{{ item.time }}</span>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-state" v-else>
      <span class="icon">🕐</span>
      <p>暂无浏览记录</p>
      <button @click="$router.push('/')">去逛逛吧</button>
    </div>

    <TabBar current="profile" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import TabBar from '@/components/TabBar.vue'
import { usePostStore } from '@/composables/usePostStore.js'
import { useScrollMemory } from '@/composables/useScrollMemory.js'

const router = useRouter()
const { posts } = usePostStore()

// 模拟浏览历史
const historyList = ref([
  ...Array.from(posts.value).slice(0, 3).map(p => ({ ...p, viewTime: new Date() })),
])

const groupedHistory = computed(() => {
  const groups = {}
  historyList.forEach(item => {
    const date = new Date().toLocaleDateString('zh-CN')
    if (!groups[date]) groups[date] = []
    groups[date].push(item)
  })
  return groups
})

// 滚动位置记忆
useScrollMemory('/history', historyList)

const goToPost = (id) => router.push(`/post/${id}`)
const clearHistory = () => {
  if (confirm('确定清空所有浏览记录吗？')) {
    historyList.value = []
  }
}
</script>

<style lang="scss" scoped>
.history-page {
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
  .clear { font-size: 14px; color: #EF4444; cursor: pointer; }
}

.content {
  padding: 16px;
  
  .date-label {
    font-size: 13px;
    font-weight: 600;
    color: #9CA3AF;
    padding: 8px 0;
  }

  .history-item {
    background: #fff;
    border-radius: 12px;
    padding: 14px;
    margin-bottom: 10px;
    cursor: pointer;
    
    .tag {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      
      &.help { background: #FFF1F2; color: #E11D48; }
      &.share { background: #EFF6FF; color: #2563EB; }
    }
    
    h4 { margin: 8px 0 4px; font-size: 14px; color: #1A1F36; }
    .time { font-size: 11px; color: #9CA3AF; }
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
