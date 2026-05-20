<template>
  <div class="profile-edit-page">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="$router.back()">‹</span>
      <span class="title">编辑资料</span>
      <span class="save" :class="{ disabled: saving }" @click="handleSave">保存</span>
    </div>

    <div class="content">
      <!-- 头像 -->
      <div class="section avatar-section">
        <div class="avatar-preview" :style="avatarPreviewStyle">
          {{ avatarPreviewChar }}
        </div>
        <div class="avatar-actions">
          <label class="btn-avatar">
            <input type="file" accept="image/*" @change="onAvatarChange" hidden>
            更换头像
          </label>
          <button v-if="form.avatar" class="btn-clear" @click="form.avatar = ''">清除</button>
        </div>
      </div>

      <!-- 基本信息 -->
      <div class="form-group">
        <div class="form-item">
          <label>昵称</label>
          <input v-model="form.nickname" type="text" placeholder="请输入昵称" maxlength="20">
        </div>
        <div class="form-item">
          <label>手机号</label>
          <input v-model="form.phone" type="tel" placeholder="请输入手机号" maxlength="11">
          <span v-if="phoneError" class="error-msg">{{ phoneError }}</span>
        </div>
        <div class="form-item textarea-item">
          <label>个人简介</label>
          <textarea v-model="form.bio" placeholder="介绍一下自己..." maxlength="100" rows="3"></textarea>
          <span class="char-count">{{ form.bio?.length || 0 }}/100</span>
        </div>
      </div>

      <!-- 普通用户专属字段 -->
      <template v-if="!isAdmin">
        <div class="section-title">学籍信息</div>
        <div class="form-group">
          <div class="form-item">
            <label>学院</label>
            <input v-model="form.college" type="text" placeholder="请输入学院" maxlength="30">
          </div>
          <div class="form-item">
            <label>专业</label>
            <input v-model="form.major" type="text" placeholder="请输入专业" maxlength="30">
          </div>
          <div class="form-item">
            <label>年级</label>
            <input v-model="form.grade" type="text" placeholder="如：2023级" maxlength="20">
          </div>
        </div>
      </template>
    </div>

    <!-- 底部提示 -->
    <div class="safe-tip">
      <svg viewBox="0 0 24 24" class="safe-icon"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
      您的个人信息将加密存储，仅用于展示
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/composables/useAuthStore'

const router = useRouter()
const { state, isAdmin, updateProfile } = useAuthStore()

const user = computed(() => state.user || {})
const saving = ref(false)
const phoneError = ref('')

const form = ref({
  nickname: '',
  phone: '',
  bio: '',
  avatar: '',
  college: '',
  major: '',
  grade: ''
})

// 头像预览字符
const avatarPreviewChar = computed(() => {
  const name = form.value.nickname || user.value.nickname || '用'
  return name.charAt(0)
})

// 头像预览样式
const avatarPreviewStyle = computed(() => {
  if (form.value.avatar) {
    return { backgroundImage: `url(${form.value.avatar})`, backgroundSize: 'cover', color: 'transparent' }
  }
  return { background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }
})

// 初始化表单
onMounted(() => {
  const u = user.value
  form.value = {
    nickname: u.nickname || '',
    phone: u.phone || '',
    bio: u.bio || '',
    avatar: u.avatar || '',
    college: u.college || '',
    major: u.major || '',
    grade: u.grade || ''
  }
})

// 手机号校验
function validatePhone(phone) {
  if (!phone) return true
  const reg = /^1[3-9]\d{9}$/
  return reg.test(phone)
}

// 头像文件转 Base64
function onAvatarChange(e) {
  const file = e.target.files[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    alert('请选择图片文件')
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    alert('图片大小不能超过2MB')
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    form.value.avatar = reader.result
  }
  reader.readAsDataURL(file)
}

// 保存
async function handleSave() {
  if (saving.value) return

  // 校验手机号
  if (form.value.phone && !validatePhone(form.value.phone)) {
    phoneError.value = '手机号格式不正确'
    return
  }
  phoneError.value = ''

  saving.value = true
  const payload = {
    nickname: form.value.nickname,
    phone: form.value.phone,
    bio: form.value.bio,
    avatar: form.value.avatar
  }
  // 普通用户才提交学籍信息
  if (!isAdmin.value) {
    payload.college = form.value.college
    payload.major = form.value.major
    payload.grade = form.value.grade
  }

  const result = await updateProfile(payload)
  saving.value = false

  if (result.success) {
    // 有警告信息时显示警告（本地保存成功但网络异常）
    if (result.warning) {
      alert('保存成功！' + result.warning)
    } else {
      alert('保存成功')
    }
    router.back()
  } else {
    alert(result.error || '保存失败')
  }
}
</script>

<style lang="scss" scoped>
.profile-edit-page {
  min-height: 100vh;
  background: #F7F8FC;
  padding-bottom: 40px;
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #F3F4F6;
  position: sticky;
  top: 0;
  z-index: 10;

  .back {
    font-size: 28px;
    color: #1A1F36;
    cursor: pointer;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;
    border-radius: 50%;

    &:hover {
      background: rgba(99, 102, 241, 0.08);
    }
  }

  .title {
    font-size: 16px;
    font-weight: 600;
    color: #1A1F36;
  }

  .save {
    font-size: 14px;
    font-weight: 600;
    color: #6366F1;
    cursor: pointer;
    padding: 6px 12px;
    border-radius: 8px;
    transition: background 0.2s;

    &:hover {
      background: rgba(99, 102, 241, 0.08);
    }

    &.disabled {
      color: #9CA3AF;
      cursor: not-allowed;
    }
  }
}

.content {
  padding: 16px;
}

.section-title {
  font-size: 13px;
  font-weight: 600;
  color: #9CA3AF;
  padding: 16px 4px 8px;
}

.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 0;

  .avatar-preview {
    width: 80px;
    height: 80px;
    border-radius: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28px;
    font-weight: 700;
    color: #fff;
    border: 2px solid #E0E7FF;
  }

  .avatar-actions {
    display: flex;
    gap: 12px;
    margin-top: 12px;

    .btn-avatar {
      padding: 6px 16px;
      background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
      color: #fff;
      border-radius: 14px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.9;
      }
    }

    .btn-clear {
      padding: 6px 16px;
      background: #fff;
      border: 1px solid #E5E7EB;
      color: #6B7280;
      border-radius: 14px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.2s;

      &:hover {
        background: #F3F4F6;
      }
    }
  }
}

.form-group {
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 12px;

  .form-item {
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;

    &:not(:last-child) {
      border-bottom: 1px solid #F3F4F6;
    }

    label {
      font-size: 13px;
      font-weight: 600;
      color: #6B7280;
    }

    input, textarea {
      border: none;
      outline: none;
      font-size: 15px;
      color: #1A1F36;
      background: transparent;
      padding: 0;
      font-family: inherit;

      &::placeholder {
        color: #D1D5DB;
      }
    }

    textarea {
      resize: none;
      line-height: 1.5;
    }

    .char-count {
      font-size: 11px;
      color: #9CA3AF;
      text-align: right;
    }

    .error-msg {
      font-size: 12px;
      color: #EF4444;
    }
  }

  .textarea-item {
    position: relative;

    .char-count {
      position: absolute;
      right: 16px;
      bottom: 14px;
    }
  }
}

.safe-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 16px;
  font-size: 12px;
  color: #9CA3AF;

  .safe-icon {
    width: 14px;
    height: 14px;
    fill: #9CA3AF;
  }
}
</style>
