<template>
  <div class="messages-page">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="$router.back()">‹</span>
      <span class="title">消息通知</span>
      <span class="read-all" @click="markAllRead">全部已读</span>
    </div>

    <!-- 消息分类标签 -->
    <div class="tabs">
      <span 
        v-for="tab in tabs" 
        :key="tab.key"
        :class="{ active: currentTab === tab.key }"
        @click="currentTab = tab.key"
      >{{ tab.name }}{{ tab.count ? `(${tab.count})` : '' }}</span>
    </div>

    <!-- 消息列表 -->
    <div class="content">
      <div 
        v-for="msg in filteredMessages" 
        :key="msg.id"
        :class="['message-item', { unread: !msg.read }]"
      >
        <div class="msg-icon">{{ msg.icon }}</div>
        <div class="msg-content">
          <h4>{{ msg.title }}</h4>
          <p>{{ msg.content }}</p>
          <span class="time">{{ msg.time }}</span>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-state" v-if="filteredMessages.length === 0">
      <p>暂无消息</p>
    </div>

    <TabBar current="profile" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import TabBar from '@/components/TabBar.vue'

const currentTab = ref('reply')

const tabs = [
  { key: 'reply', name: '回复', count: 2 },
  { key: 'like', name: '点赞', count: 1 },
  { key: 'system', name: '系统' }
]

const messages = ref([
  { id: 1, type: 'reply', icon: '💬', title: '李四回复了你的帖子', content: '实验报告一般要包含实验目的...', time: '10分钟前', read: false },
  { id: 2, type: 'reply', icon: '💬', title: '王五回复了你的帖子', content: '我这边有往年的模板...', time: '1小时前', read: false },
  { id: 3, type: 'like', icon: '❤️', title: '小明赞了你的帖子', content: '《高数学习心得分享(附笔记)》', time: '3小时前', read: false },
  { id: 4, type: 'system', icon: '🔔', title: '系统通知', content: '欢迎使用觅课App！', time: '昨天', read: true },
])

const filteredMessages = computed(() => {
  return messages.value.filter(m => m.type === currentTab.value)
})

const markAllRead = () => {
  messages.value.forEach(m => m.read = true)
}
</script>

<style lang="scss" scoped>
.messages-page {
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
  .read-all { font-size: 13px; color: #6366F1; cursor: pointer; }
}

.tabs {
  display: flex;
  gap: 24px;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #F0F0F0;

  span {
    font-size: 14px;
    color: #9CA3AF;
    cursor: pointer;
    
    &.active { color: #6366F1; font-weight: 600; border-bottom: 2px solid #6366F1; padding-bottom: 11px; }
  }
}

.content {
  padding: 12px 16px;
  
  .message-item {
    display: flex;
    gap: 12px;
    background: #fff;
    border-radius: 12px;
    padding: 14px;
    margin-bottom: 10px;
    
    &.unread { border-left: 3px solid #6366F1; }
    
    .msg-icon { font-size: 28px; }

    .msg-content {
      flex: 1;
      
      h4 { font-size: 14px; font-weight: 600; color: #1A1F36; }
      p { font-size: 13px; color: #6B7280; margin-top: 4px; line-height: 1.5; }
      .time { font-size: 11px; color: #9CA3AF; display: block; margin-top: 6px; }
    }
  }
}

.empty-state {
  text-align: center;
  padding: 80px 20px;
  color: #9CA3AF;
}
</style>
