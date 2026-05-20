<template>
  <div class="profile-page">
    <!-- ========== 已登录：用户信息卡片 ========== -->
    <template v-if="isLoggedIn">
      <!-- 顶部栏 -->
      <div class="top-bar">
        <h1 class="page-title">个人中心</h1>
        <div class="top-actions">
          <span class="top-icon" @click="navigateOrLogin('/messages')">
            <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>
          </span>
          <span class="top-icon" @click="$router.push('/settings')">
            <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84a.484.484 0 00-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.488.488 0 00-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.27.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.58 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
          </span>
        </div>
      </div>

      <div class="profile-header">
        <div class="user-card">
          <div class="avatar-wrapper">
            <div class="avatar" :style="avatarStyle">{{ avatarChar }}</div>
            <div class="user-info">
              <div class="name-row">
                <h2 class="username">{{ displayName }}</h2>
                <span v-if="isAdmin" class="admin-badge">管理员</span>
              </div>
              <!-- 普通用户：显示学院、专业、年级 -->
              <template v-if="!isAdmin">
                <p class="college" v-if="user.college">{{ user.college }}{{ user.major ? ' · ' + user.major : '' }}</p>
                <p class="grade" v-if="user.grade">{{ user.grade }}</p>
              </template>
              <!-- 管理员：仅显示管理员标识行 -->
              <p v-else class="role-line">系统管理员</p>
              <p class="bio" v-if="user.bio">{{ user.bio }}</p>
              <p class="uid">UID: {{ user.uid }}</p>
            </div>
          </div>

          <!-- 编辑资料入口 -->
          <div class="edit-bar">
            <button class="btn-edit" @click="$router.push('/profile/edit')">编辑资料</button>
          </div>

          <div class="stats-row">
            <div class="stat-item">
              <span class="number">{{ stats.posts }}</span>
              <span class="label">发帖</span>
            </div>
            <div class="stat-item">
              <span class="number">{{ stats.likes }}</span>
              <span class="label">获赞</span>
            </div>
            <div class="stat-item">
              <span class="number">{{ stats.following }}</span>
              <span class="label">关注</span>
            </div>
            <div class="stat-item">
              <span class="number">{{ stats.followers }}</span>
              <span class="label">粉丝</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 功能列表 -->
      <div class="menu-section">
        <div class="menu-group">
          <div class="menu-item" @click="navigateOrLogin('/favorites')">
            <div class="menu-left">
              <span class="menu-icon">⭐</span>
              <span class="menu-text">我的收藏</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
          <div class="menu-item" @click="navigateOrLogin('/history')">
            <div class="menu-left">
              <span class="menu-icon">🕐</span>
              <span class="menu-text">浏览历史</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
          <div v-if="!isAdmin" class="menu-item" @click="navigateOrLogin('/courses')">
            <div class="menu-left">
              <span class="menu-icon">📚</span>
              <span class="menu-text">我的课程</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
        </div>

        <div class="menu-group">
          <div class="menu-item" @click="navigateOrLogin('/messages')">
            <div class="menu-left">
              <span class="menu-icon">🔔</span>
              <span class="menu-text">消息通知</span>
            </div>
            <div class="menu-right">
              <span v-if="isLoggedIn" class="badge">3</span>
              <span class="menu-arrow">›</span>
            </div>
          </div>
          <div class="menu-item" @click="$router.push('/settings')">
            <div class="menu-left">
              <span class="menu-icon">⚙️</span>
              <span class="menu-text">设置</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
          <div class="menu-item" @click="navigateOrLogin('/help')">
            <div class="menu-left">
              <span class="menu-icon">❓</span>
              <span class="menu-text">帮助与反馈</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
        </div>

        <!-- 登出按钮（仅已登录时显示） -->
        <div class="menu-group">
          <div class="menu-item logout-item" @click="handleLogout">
            <div class="menu-left">
              <span class="menu-icon">🚪</span>
              <span class="menu-text logout-text">退出登录</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
        </div>
      </div>
    </template>

    <!-- ========== 未登录：引导卡片（与参考图一致） ========== -->
    <template v-else>
      <!-- 顶部栏 -->
      <div class="top-bar">
        <h1 class="page-title">个人中心</h1>
        <div class="top-actions">
          <span class="top-icon" @click="$router.push('/settings')">
            <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84a.484.484 0 00-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.488.488 0 00-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.27.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.58 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
          </span>
          <span class="top-icon" @click="navigateOrLogin('/messages')">
            <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>
          </span>
        </div>
      </div>

      <div class="profile-header">
        <div class="login-card" @click="$router.push('/login')">
          <div class="login-avatar">
            <svg viewBox="0 0 24 24" class="default-avatar">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          </div>
          <h3 class="login-title">点击登录</h3>
          <p class="login-desc">登录解锁更多精彩内容~</p>
        </div>
      </div>

      <!-- 未登录时的功能列表（仅展示，点击跳转登录） -->
      <div class="menu-section">
        <div class="menu-group">
          <div class="menu-item" @click="navigateOrLogin('/favorites')">
            <div class="menu-left">
              <span class="menu-icon">⭐</span>
              <span class="menu-text">我的收藏</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
          <div class="menu-item" @click="navigateOrLogin('/history')">
            <div class="menu-left">
              <span class="menu-icon">🕐</span>
              <span class="menu-text">浏览历史</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
          <div class="menu-item" @click="navigateOrLogin('/courses')">
            <div class="menu-left">
              <span class="menu-icon">📚</span>
              <span class="menu-text">我的课程</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
        </div>

        <div class="menu-group">
          <div class="menu-item" @click="navigateOrLogin('/messages')">
            <div class="menu-left">
              <span class="menu-icon">🔔</span>
              <span class="menu-text">消息通知</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
          <div class="menu-item" @click="$router.push('/settings')">
            <div class="menu-left">
              <span class="menu-icon">⚙️</span>
              <span class="menu-text">设置</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
          <div class="menu-item" @click="navigateOrLogin('/help')">
            <div class="menu-left">
              <span class="menu-icon">❓</span>
              <span class="menu-text">帮助与反馈</span>
            </div>
            <span class="menu-arrow">›</span>
          </div>
        </div>
      </div>
    </template>

    <!-- 底部导航 -->
    <TabBar current="profile" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import TabBar from '@/components/TabBar.vue'
import { useAuthStore } from '@/composables/useAuthStore'

const router = useRouter()
const { state, isLoggedIn, isAdmin, logout, getAuthApi } = useAuthStore()

const user = computed(() => state.user || {})
const displayName = computed(() => user.value.nickname || user.value.username || '用户')

const avatarChar = computed(() => {
  const name = displayName.value
  return name.charAt(0)
})

const avatarStyle = computed(() => {
  if (user.value.avatar) {
    return { backgroundImage: `url(${user.value.avatar})`, backgroundSize: 'cover', color: 'transparent' }
  }
  return {}
})

const stats = ref({
  posts: 0,
  likes: 0,
  following: 0,
  followers: 0
})

// 加载用户统计数据
async function loadStats() {
  if (!isLoggedIn.value) return
  try {
    const api = getAuthApi()
    const [statsRes] = await Promise.allSettled([
      api.get('/auth/stats')
    ])
    if (statsRes.status === 'fulfilled' && statsRes.value.data?.success) {
      const d = statsRes.value.data.data
      stats.value = {
        posts: d.posts || 0,
        likes: d.likes || 0,
        following: d.following || 0,
        followers: d.followers || 0
      }
    }
  } catch {
    // 统计加载失败不影响主流程
  }
}

// 导航：未登录则跳转登录
function navigateOrLogin(path) {
  if (!isLoggedIn.value) {
    router.push('/login')
  } else {
    router.push(path)
  }
}

function handleLogout() {
  if (confirm('确定退出登录吗？')) {
    logout()
    router.push('/login')
  }
}

onMounted(() => {
  loadStats()
})
</script>

<style lang="scss" scoped>
.profile-page {
  min-height: 100vh;
  background: #F7F8FC;
  padding-bottom: 84px;
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

// 顶部栏
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: #fff;

  .page-title {
    font-size: 20px;
    font-weight: 700;
    color: #1A1F36;
    margin: 0;
  }

  .top-actions {
    display: flex;
    align-items: center;
    gap: 16px;

    .top-icon {
      width: 24px;
      height: 24px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 22px;
        height: 22px;
        fill: #1A1F36;
      }
    }
  }
}

.profile-header {
  padding: 16px 20px 20px;
  background: #fff;

  .user-card {
    background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
    border-radius: 20px;
    padding: 24px;
    color: #fff;

    .avatar-wrapper {
      display: flex;
      gap: 16px;
      align-items: center;

      .avatar {
        width: 64px;
        height: 64px;
        border-radius: 32px;
        background: rgba(255, 255, 255, 0.2);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        font-weight: 700;
        border: 2px solid rgba(255, 255, 255, 0.5);
        flex-shrink: 0;
      }

      .user-info {
        flex: 1;
        min-width: 0;

        .name-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .username { font-size: 22px; font-weight: 700; margin: 0; }
        .admin-badge {
          background: rgba(255, 255, 255, 0.25);
          color: #FDE68A;
          font-size: 11px;
          padding: 2px 8px;
          border-radius: 10px;
          font-weight: 500;
          flex-shrink: 0;
        }
        .college { font-size: 13px; opacity: 0.9; margin-top: 4px; }
        .grade { font-size: 12px; opacity: 0.7; margin-top: 2px; }
        .role-line { font-size: 13px; opacity: 0.9; margin-top: 4px; }
        .bio {
          font-size: 12px;
          opacity: 0.8;
          margin-top: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .uid { font-size: 11px; opacity: 0.65; margin-top: 4px; font-family: monospace; }
      }
    }

    .edit-bar {
      margin-top: 16px;
      display: flex;
      justify-content: flex-end;

      .btn-edit {
        padding: 6px 16px;
        background: rgba(255, 255, 255, 0.2);
        border: 1px solid rgba(255, 255, 255, 0.4);
        border-radius: 14px;
        color: #fff;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.2s;

        &:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      }
    }

    .stats-row {
      display: flex;
      justify-content: space-around;
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.2);

      .stat-item {
        text-align: center;

        .number { font-size: 20px; font-weight: 700; }
        .label { font-size: 11px; opacity: 0.8; display: block; margin-top: 2px; }
      }
    }
  }

  // 未登录卡片
  .login-card {
    display: flex;
    align-items: center;
    gap: 16px;
    cursor: pointer;
    padding: 8px 0;

    .login-avatar {
      width: 64px;
      height: 64px;
      border-radius: 32px;
      background: #E5E7EB;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      .default-avatar {
        width: 36px;
        height: 36px;
        fill: #9CA3AF;
      }
    }

    .login-title {
      font-size: 20px;
      font-weight: 700;
      color: #1A1F36;
      margin: 0 0 6px;
    }

    .login-desc {
      font-size: 14px;
      color: #9CA3AF;
      margin: 0;
    }
  }
}

.menu-section {
  padding: 12px 16px;

  .menu-group {
    background: #fff;
    border-radius: 16px;
    margin-bottom: 12px;
    overflow: hidden;

    .menu-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px;
      cursor: pointer;

      &:not(:last-child) {
        border-bottom: 1px solid #F3F4F6;
      }

      &.logout-item {
        &:active { background: #FEF2F2; }
      }

      .menu-left {
        display: flex;
        align-items: center;
        gap: 12px;

        .menu-icon { font-size: 20px; }
        .menu-text { font-size: 15px; color: #1A1F36; }
        .logout-text { color: #EF4444; }
      }

      .menu-right {
        display: flex;
        align-items: center;
        gap: 8px;

        .badge {
          background: #EF4444;
          color: #fff;
          font-size: 10px;
          padding: 2px 6px;
          border-radius: 10px;
        }
      }

      .menu-arrow {
        font-size: 20px;
        color: #D1D5DB;
      }
    }
  }
}
</style>
