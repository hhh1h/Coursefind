<template>
  <div class="settings-page">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="$router.back()">‹</span>
      <span class="title">设置</span>
      <span class="placeholder"></span>
    </div>

    <!-- 设置列表 -->
    <div class="content">
      <!-- 账号设置 -->
      <div class="section-title">账号设置</div>
      <div class="setting-group">
        <div class="setting-item" @click="$router.push('/profile')">
          <span>个人资料</span>
          <span class="arrow">›</span>
        </div>
        <div class="setting-item">
          <span>账号安全</span>
          <span class="arrow">›</span>
        </div>
        <div class="setting-item">
          <span>隐私设置</span>
          <span class="arrow">›</span>
        </div>
      </div>

      <!-- 通用设置 -->
      <div class="section-title">通用</div>
      <div class="setting-group">
        <div class="setting-item">
          <span>消息通知</span>
          <label class="switch"><input type="checkbox" checked><span></span></label>
        </div>
        <div class="setting-item">
          <span>深色模式</span>
          <label class="switch"><input type="checkbox"><span></span></label>
        </div>
        <div class="setting-item">
          <span>字体大小</span>
          <span class="value">标准 ›</span>
        </div>
      </div>

      <!-- 其他 -->
      <div class="section-title">其他</div>
      <div class="setting-group">
        <div class="setting-item" @click="clearCache">
          <span>清除缓存</span>
          <span class="value">{{ cacheSize }}MB</span>
        </div>
        <div class="setting-item">
          <span>关于觅课</span>
          <span class="value">v1.0.0 ›</span>
        </div>
        <div class="setting-item logout" @click="handleLogout">
          <span>退出登录</span>
        </div>
      </div>
    </div>

    <TabBar current="profile" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/composables/useAuthStore'

const router = useRouter()
const { logout } = useAuthStore()
const cacheSize = ref(2.4)

const clearCache = () => {
  if (confirm('确定清除所有缓存吗？')) {
    localStorage.clear()
    sessionStorage.clear()
    alert('缓存已清除，页面将刷新')
    window.location.reload()
  }
}

const handleLogout = () => {
  if (confirm('确定退出登录吗？')) {
    logout()
    router.push('/login')
  }
}
</script>

<style lang="scss" scoped>
.settings-page {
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

  .section-title {
    font-size: 13px;
    font-weight: 600;
    color: #9CA3AF;
    padding: 12px 4px 8px;
  }

  .setting-group {
    background: #fff;
    border-radius: 12px;
    overflow: hidden;
    margin-bottom: 20px;

    .setting-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 16px;
      font-size: 15px;
      color: #1A1F36;
      cursor: pointer;

      &:not(:last-child) { border-bottom: 1px solid #F3F4F6; }

      &.logout { color: #EF4444; justify-content: center; }
      &:logout:hover { background: #FEF2F2; }

      .arrow, .value { color: #D1D5DB; font-size: 14px; }
    }
  }
}

.switch {
  position: relative;
  width: 44px;
  height: 24px;

  input { display: none; }

  span {
    position: absolute;
    inset: 0;
    background: #E5E7EB;
    border-radius: 12px;
    cursor: pointer;
    transition: background 0.3s;

    &::before {
      content: '';
      position: absolute;
      top: 2px; left: 2px;
      width: 20px; height: 20px;
      background: #fff;
      border-radius: 50%;
      box-shadow: 0 1px 3px rgba(0,0,0,0.2);
      transition: transform 0.3s;
    }
  }

  input:checked + span { background: #6366F1; }
  input:checked + span::before { transform: translateX(20px); }
}
</style>
