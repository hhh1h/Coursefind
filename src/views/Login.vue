<template>
  <div class="auth-page">
    <!-- 顶部装饰区 -->
    <div class="auth-header">
      <div class="logo-area">
        <div class="logo-icon">🔍</div>
        <h1 class="app-name">觅课</h1>
        <p class="subtitle">课程评价 · 选课助手</p>
      </div>
    </div>

    <!-- 表单卡片 -->
    <div class="form-card">
      <h2 class="form-title">登录</h2>

      <!-- 错误提示 -->
      <div v-if="error" class="error-msg">
        <span class="error-icon">⚠️</span>
        {{ error }}
      </div>

      <!-- 学号/手机号 -->
      <div class="input-group">
        <label class="input-label">学号 / 手机号</label>
        <input
          v-model="form.username"
          class="input-field"
          type="text"
          placeholder="请输入学号或手机号"
          maxlength="50"
          @keyup.enter="handleLogin"
        />
      </div>

      <!-- 密码 -->
      <div class="input-group">
        <label class="input-label">密码</label>
        <div class="password-wrap">
          <input
            v-model="form.password"
            class="input-field"
            :type="showPwd ? 'text' : 'password'"
            placeholder="请输入密码"
            maxlength="30"
            @keyup.enter="handleLogin"
          />
          <span class="pwd-toggle" @click="showPwd = !showPwd">
            {{ showPwd ? '🙈' : '👁️' }}
          </span>
        </div>
      </div>

      <!-- 登录按钮 -->
      <button
        class="submit-btn"
        :disabled="loading || !canSubmit"
        @click="handleLogin"
      >
        <span v-if="loading" class="btn-loading">登录中...</span>
        <span v-else>登 录</span>
      </button>

      <!-- 切换注册 -->
      <p class="switch-text">
        还没有账号？
        <span class="switch-link" @click="$router.push('/register')">立即注册</span>
      </p>
    </div>

    <!-- 返回按钮 -->
    <div class="back-btn" @click="$router.back()">
      <span>← 返回</span>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/composables/useAuthStore'

const router = useRouter()
const { login, state } = useAuthStore()

const form = reactive({
  username: '',
  password: ''
})
const showPwd = ref(false)
const loading = ref(false)
const error = ref('')

const canSubmit = computed(() => {
  return form.username.trim() && form.password.length >= 1
})

async function handleLogin() {
  if (!canSubmit.value || loading.value) return
  loading.value = true
  error.value = ''

  const result = await login({
    username: form.username,
    password: form.password
  })

  loading.value = false

  if (result.success) {
    router.replace('/profile')
  } else {
    error.value = result.error
  }
}
</script>

<style lang="scss" scoped>
.auth-page {
  min-height: 100vh;
  background: #F7F8FC;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 24px;
  padding-top: 60px;
}

.auth-header {
  text-align: center;
  margin-bottom: 32px;

  .logo-area {
    .logo-icon {
      font-size: 48px;
      margin-bottom: 8px;
    }
    .app-name {
      font-size: 28px;
      font-weight: 700;
      color: #6366F1;
      margin: 0;
    }
    .subtitle {
      font-size: 13px;
      color: #9CA3AF;
      margin: 4px 0 0;
    }
  }
}

.form-card {
  width: 100%;
  max-width: 375px;
  background: #fff;
  border-radius: 20px;
  padding: 28px 24px;
  box-shadow: 0 2px 12px rgba(99, 102, 241, 0.08);

  .form-title {
    font-size: 22px;
    font-weight: 700;
    color: #1A1F36;
    margin: 0 0 20px;
    text-align: center;
  }
}

.error-msg {
  background: #FEF2F2;
  color: #DC2626;
  font-size: 13px;
  padding: 10px 14px;
  border-radius: 10px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 6px;

  .error-icon {
    font-size: 16px;
    flex-shrink: 0;
  }
}

.input-group {
  margin-bottom: 18px;

  .input-label {
    display: block;
    font-size: 14px;
    font-weight: 500;
    color: #374151;
    margin-bottom: 6px;
  }

  .input-field {
    width: 100%;
    height: 46px;
    border: 1.5px solid #E5E7EB;
    border-radius: 12px;
    padding: 0 14px;
    font-size: 15px;
    color: #1A1F36;
    background: #F9FAFB;
    outline: none;
    box-sizing: border-box;
    transition: border-color 0.2s;

    &:focus {
      border-color: #6366F1;
      background: #fff;
    }

    &::placeholder {
      color: #D1D5DB;
    }
  }

  .password-wrap {
    position: relative;

    .input-field {
      padding-right: 42px;
    }

    .pwd-toggle {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 18px;
      cursor: pointer;
      opacity: 0.6;
      user-select: none;

      &:hover {
        opacity: 1;
      }
    }
  }
}

.submit-btn {
  width: 100%;
  height: 48px;
  border: none;
  border-radius: 14px;
  background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 8px;
  transition: opacity 0.2s, transform 0.1s;

  &:hover:not(:disabled) {
    opacity: 0.9;
  }

  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .btn-loading {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
}

.switch-text {
  text-align: center;
  font-size: 13px;
  color: #9CA3AF;
  margin: 20px 0 0;

  .switch-link {
    color: #6366F1;
    font-weight: 500;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  }
}

.back-btn {
  margin-top: 24px;
  color: #6B7280;
  font-size: 14px;
  cursor: pointer;

  &:hover {
    color: #6366F1;
  }
}
</style>
