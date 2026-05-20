<template>
  <div class="tab-bar">
    <div 
      class="tab-item" 
      :class="{ active: current === 'home' }"
      @click="$router.push('/')"
    >
      <div class="icon-wrap">
        <svg class="tab-icon" viewBox="0 0 24 24">
          <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
        </svg>
      </div>
      <span>首页</span>
    </div>
    <div
      v-if="!isAdmin"
      class="tab-item"
      :class="{ active: current === 'schedule' }"
      @click="$router.push('/schedule')"
    >
      <div class="icon-wrap">
        <svg class="tab-icon" viewBox="0 0 24 24">
          <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/>
          <rect x="7" y="10" width="3" height="2"/>
          <rect x="14" y="10" width="3" height="2"/>
          <rect x="7" y="14" width="3" height="2"/>
          <rect x="14" y="14" width="3" height="2"/>
        </svg>
      </div>
      <span>课表</span>
    </div>
    <div 
      class="tab-item"
      :class="{ active: current === 'forum' }"
      @click="$router.push('/forum')"
    >
      <div class="icon-wrap">
        <svg class="tab-icon" viewBox="0 0 24 24">
          <path d="M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1z"/>
        </svg>
      </div>
      <span>讨论区</span>
    </div>
    <div 
      class="tab-item"
      :class="{ active: current === 'profile' }"
      @click="$router.push('/profile')"
    >
      <div class="icon-wrap">
        <svg class="tab-icon" viewBox="0 0 24 24">
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
      </div>
      <span>我的</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/composables/useAuthStore'

const { isAdmin } = useAuthStore()

defineProps({
  current: {
    type: String,
    default: 'home'
  }
})
</script>

<style lang="scss" scoped>
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 375px;
  height: 84px;
  background: rgba(255, 255, 255, 0.96);
  border-top: 1px solid #EEF0F7;
  backdrop-filter: blur(10px);
  display: flex;
  align-items: flex-start;
  padding-top: 9px;
  z-index: 100;
  
  .tab-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    
    // 图标容器 - 控制图标颜色
    .icon-wrap {
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      
      // 默认状态：灰色图标
      .tab-icon {
        width: 22px;
        height: 22px;
        fill: #9CA3AF;
        transition: fill 0.2s ease;
      }
    }
    
    // 文字默认灰色
    span {
      font-size: 11px;
      font-weight: 500;
      color: #9CA3AF;
      transition: color 0.2s ease;
    }
    
    // 仅选中时应用深蓝色
    &.active {
      .icon-wrap .tab-icon {
        fill: #6366F1;  // 深蓝色填充
      }
      
      span {
        color: #6366F1;
        font-weight: 600;
      }
    }
  }
}
</style>
