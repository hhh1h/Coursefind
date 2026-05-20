import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/composables/useAuthStore'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue'),
    meta: { title: '首页' }
  },
  {
    path: '/schedule',
    name: 'Schedule',
    component: () => import('../views/Schedule.vue'),
    meta: { title: '课表' }
  },
  {
    path: '/forum',
    name: 'Forum',
    component: () => import('../views/Forum.vue'),
    meta: { title: '讨论区' }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('../views/Profile.vue'),
    meta: { title: '我的' }
  },
  {
    path: '/post/:id',
    name: 'PostDetail',
    component: () => import('../views/PostDetail.vue'),
    meta: { title: '帖子详情' }
  },
  {
    path: '/publish',
    name: 'Publish',
    component: () => import('../views/Publish.vue'),
    meta: { title: '发布帖子' }
  },
  {
    path: '/course/:id',
    name: 'CourseDetail',
    component: () => import('../views/CourseDetail.vue'),
    meta: { title: '课程详情' }
  },
  // ========== 我的页面子路由 ==========
  {
    path: '/favorites',
    name: 'Favorites',
    component: () => import('../views/Favorites.vue'),
    meta: { title: '我的收藏' }
  },
  {
    path: '/history',
    name: 'History',
    component: () => import('../views/History.vue'),
    meta: { title: '浏览历史' }
  },
  {
    path: '/courses',
    name: 'MyCourses',
    component: () => import('../views/MyCourses.vue'),
    meta: { title: '我的课程' }
  },
  {
    path: '/messages',
    name: 'Messages',
    component: () => import('../views/Messages.vue'),
    meta: { title: '消息通知' }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('../views/Settings.vue'),
    meta: { title: '设置' }
  },
  {
    path: '/help',
    name: 'Help',
    component: () => import('../views/Help.vue'),
    meta: { title: '帮助与反馈' }
  },
  // ========== 认证页面 ==========
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/Register.vue'),
    meta: { title: '注册' }
  },
  {
    path: '/profile/edit',
    name: 'ProfileEdit',
    component: () => import('../views/ProfileEdit.vue'),
    meta: { title: '编辑资料', requiresAuth: true }
  },
  // 404 兜底
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/Home.vue')
  }
]

// 详情页路径模式（从此类页面返回列表页时不强制滚顶）
const DETAIL_PATTERNS = [/^\/post\/\d+$/, /^\/course\/\d+$/]
function isDetailPath(path) {
  return path && DETAIL_PATTERNS.some(p => p.test(path))
}

// 管理员禁止访问的路由
const ADMIN_FORBIDDEN = ['/schedule', '/courses']

const router = createRouter({
  history: createWebHistory(),
  routes,
  /**
   * scrollBehavior 三层优先级：
   *   1. savedPosition — 浏览器前进/后退原生记录（仅 popstate 可用）
   *   2. return false  — 从详情页返回时，禁止 router 干预，由组件 useScrollMemory 恢复
   *   3. { top: 0 }   — 全新导航（如 tab 切换），从顶部开始
   */
  scrollBehavior(to, from, savedPosition) {
    // 1. 浏览器前进/后退：直接使用原生保存的位置
    if (savedPosition) {
      return savedPosition
    }

    // 2. 锚点导航
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }

    // 3. 从详情页返回列表页 → return false，完全禁止 router 滚顶
    //    组件内的 useScrollMemory 会在数据渲染完毕后精确恢复
    if (from.path && isDetailPath(from.path) && to.path !== from.path) {
      return false
    }

    // 4. 全新导航（tab 切换等）→ 从顶部开始
    return { top: 0 }
  }
})

// 全局路由守卫：权限控制
router.beforeEach((to, _from, next) => {
  const { isLoggedIn, isAdmin } = useAuthStore()

  // 需要登录的页面
  if (to.meta.requiresAuth && !isLoggedIn.value) {
    next('/login')
    return
  }

  // 管理员禁止访问的页面
  if (isAdmin.value && ADMIN_FORBIDDEN.includes(to.path)) {
    next('/')
    return
  }

  next()
})

export default router
