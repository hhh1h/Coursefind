<template>
  <div class="auth-page">
    <!-- 顶部标题 -->
    <div class="auth-header">
      <h2 class="page-title">创建账号</h2>
      <p class="page-desc">加入觅课，畅享课程评价社区</p>
    </div>

    <!-- 表单卡片 -->
    <div class="form-card">
      <!-- 错误提示 -->
      <div v-if="error" class="error-msg">
        <span class="error-icon">⚠️</span>
        {{ error }}
      </div>

      <!-- 学号/手机号 -->
      <div class="input-group">
        <label class="input-label">学号 / 手机号 <span class="required">*</span></label>
        <input
          v-model="form.username"
          class="input-field"
          type="text"
          placeholder="登录凭证，支持学号或手机号"
          maxlength="50"
        />
      </div>

      <!-- 昵称 -->
      <div class="input-group">
        <label class="input-label">昵称 <span class="required">*</span></label>
        <input
          v-model="form.nickname"
          class="input-field"
          type="text"
          placeholder="给自己取一个名字吧"
          maxlength="20"
        />
      </div>

      <!-- 密码 -->
      <div class="input-group">
        <label class="input-label">密码 <span class="required">*</span></label>
        <div class="password-wrap">
          <input
            v-model="form.password"
            class="input-field"
            :type="showPwd ? 'text' : 'password'"
            placeholder="至少6位密码"
            maxlength="30"
          />
          <span class="pwd-toggle" @click="showPwd = !showPwd">
            {{ showPwd ? '🙈' : '👁️' }}
          </span>
        </div>
      </div>

      <!-- 确认密码 -->
      <div class="input-group">
        <label class="input-label">确认密码 <span class="required">*</span></label>
        <input
          v-model="form.confirmPwd"
          class="input-field"
          type="password"
          placeholder="请再次输入密码"
          maxlength="30"
        />
      </div>

      <!-- 学院（选填） -->
      <div class="input-group">
        <label class="input-label">学院</label>
        <input
          v-model="form.college"
          class="input-field"
          type="text"
          placeholder="如：计算机学院（选填）"
          maxlength="30"
        />
      </div>

      <!-- 专业（选填） -->
      <div class="input-group">
        <label class="input-label">专业</label>
        <input
          v-model="form.major"
          class="input-field"
          type="text"
          placeholder="如：软件工程（选填）"
          maxlength="30"
        />
      </div>

      <!-- 年级（选填） -->
      <div class="input-group">
        <label class="input-label">年级</label>
        <input
          v-model="form.grade"
          class="input-field"
          type="text"
          placeholder="如：2024级（选填）"
          maxlength="10"
        />
      </div>

      <!-- 注册按钮 -->
      <button
        class="submit-btn"
        :disabled="loading || !canSubmit"
        @click="handleRegister"
      >
        <span v-if="loading" class="btn-loading">注册中...</span>
        <span v-else>注 册</span>
      </button>

      <!-- 切换登录 -->
      <p class="switch-text">
        已有账号？
        <span class="switch-link" @click="$router.push('/login')">立即登录</span>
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
const { register } = useAuthStore()

const form = reactive({
  username: '',
  nickname: '',
  password: '',
  confirmPwd: '',
  college: '',
  major: '',
  grade: ''
})
const showPwd = ref(false)
const loading = ref(false)
const error = ref('')

const canSubmit = computed(() => {
  return (
    form.username.trim() &&
    form.nickname.trim() &&
    form.password.length >= 6 &&
    form.confirmPwd === form.password
  )
})

async function handleRegister() {
  if (!canSubmit.value || loading.value) return

  // 二次校验密码
  if (form.password !== form.confirmPwd) {
    error.value = '两次输入的密码不一致'
    return
  }

  loading.value = true
  error.value = ''

  const result = await register({
    username: form.username,
    password: form.password,
    nickname: form.nickname,
    college: form.college,
    major: form.major,
    grade: form.grade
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
  padding-top: 40px;
  padding-bottom: 40px;
}

.auth-header {
  text-align: center;
  margin-bottom: 24px;

  .page-title {
    font-size: 26px;
    font-weight: 700;
    color: #1A1F36;
    margin: 0;
  }

  .page-desc {
    font-size: 13px;
    color: #9CA3AF;
    margin: 6px 0 0;
  }
}

.form-card {
  width: 100%;
  max-width: 375px;
  background: #fff;
  border-radius: 20px;
  padding: 28px 24px;
  box-shadow: 0 2px 12px rgba(99, 102, 241, 0.08);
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
  margin-bottom: 16px;

  .input-label {
    display: block;
    font-size: 14px;
    font-weight: 500;
    color: #374151;
    margin-bottom: 6px;

    .required {
      color: #EF4444;
      margin-left: 2px;
    }
  }

  .input-field {
    width: 100%;
    height: 44px;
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
  margin-top: 12px;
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
  margin-top: 20px;
  color: #6B7280;
  font-size: 14px;
  cursor: pointer;

  &:hover {
    color: #6366F1;
  }
}
</style>
