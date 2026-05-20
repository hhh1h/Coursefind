<template>
  <div class="publish-page">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="cancel" @click="$router.back()">取消</span>
      <span class="title">发布帖子</span>
      <span class="publish" :class="{ active: canPublish }" @click="submitPost">发布</span>
    </div>

    <!-- 分类选择 -->
    <div class="category-select">
      <span class="label">选择分类:</span>
      <div class="categories">
        <div 
          v-for="cat in categories" 
          :key="cat.id"
          :class="['category-btn', cat.type, { active: selectedCategory === cat.id }]"
          @click="selectedCategory = cat.id"
        >
          <span class="emoji">{{ cat.icon }}</span>
          <span class="name">{{ cat.name }}</span>
        </div>
      </div>
    </div>

    <!-- 内容输入 -->
    <div class="content-input">
      <textarea 
        v-model="title" 
        placeholder="标题:简要描述你的问题或分享内容"
        class="title-input"
        maxlength="50"
      ></textarea>
      <textarea 
        v-model="content" 
        placeholder="详细描述你的问题或分享内容..."
        class="body-input"
        rows="8"
      ></textarea>
    </div>

    <!-- 关联课程 -->
    <div class="course-select">
      <span class="label">关联课程(可选):</span>
      <div class="course-input" @click="showCoursePicker = true">
        <span v-if="selectedCourse">{{ selectedCourse }}</span>
        <span v-else class="placeholder">选择关联课程</span>
        <span class="arrow">›</span>
      </div>
    </div>

    <!-- 图片上传 -->
    <div class="image-upload">
      <span class="label">添加图片:</span>
      <div class="upload-area">
        <div class="upload-btn">
          <span class="icon">+</span>
          <span class="text">添加图片</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePostStore } from '@/composables/usePostStore.js'

const router = useRouter()
const { getAvailableTags, isTagBanned } = usePostStore()

// 从标签管理器获取可用标签（自动过滤黑名单）
const categories = computed(() => getAvailableTags())

// 如果没有可用标签，使用默认值
const defaultCategories = [
  { id: 1, name: '课程求助', icon: '🆘', type: 'help' },
  { id: 2, name: '经验分享', icon: '💡', type: 'share' },
  { id: 3, name: '选课咨询', icon: '🤔', type: 'consult' },
  { id: 4, name: '考试相关', icon: '📝', type: 'exam' }
]

// 显示的类别列表（优先使用管理器数据）
const displayCategories = computed(() => {
  return categories.value.length > 0 ? categories.value : defaultCategories.filter(
    cat => !isTagBanned(cat.type)
  )
})

const selectedCategory = ref(displayCategories.value[0]?.id || 1)
const title = ref('')
const content = ref('')
const selectedCourse = ref('')
const showCoursePicker = ref(false)

const canPublish = computed(() => {
  return title.value.trim() && content.value.trim()
})

const submitPost = () => {
  if (!canPublish.value) return
  
  // 获取选中的标签类型
  const selectedTag = displayCategories.value.find(c => c.id === selectedCategory.value)
  
  if (selectedTag && isTagBanned(selectedTag.type)) {
    alert('该标签已被禁用，请选择其他分类')
    return
  }

  // TODO: 调用API发布帖子
  console.log({
    category: selectedTag?.type,
    categoryName: selectedTag?.name,
    title: title.value,
    content: content.value,
    course: selectedCourse.value
  })
  router.back()
}
</script>

<style lang="scss" scoped>
.publish-page {
  min-height: 100vh;
  background: #fff;
  // 顶部安全区域
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #F3F4F6;
  
  .cancel { font-size: 15px; color: #6B7280; cursor: pointer; }
  .title { font-size: 16px; font-weight: 600; color: #1A1F36; }
  .publish { font-size: 15px; color: #D1D5DB; font-weight: 600; cursor: pointer;
    &.active { color: #6366F1; }
  }
}

.category-select {
  padding: 16px;
  border-bottom: 8px solid #F7F8FC;
  
  .label { font-size: 13px; color: #6B7280; margin-bottom: 12px; display: block; }
  
  .categories {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    
    .category-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 20px;
      border: 1px solid #E5E7EB;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.2s;
      
      &.active {
        border-color: transparent;
        color: #fff;
        
        &.help { background: #E11D48; }
        &.share { background: #2563EB; }
        &.consult { background: #D97706; }
        &.exam { background: #059669; }
      }
      
      .emoji { font-size: 14px; }
    }
  }
}

.content-input {
  padding: 16px;
  border-bottom: 8px solid #F7F8FC;
  
  .title-input {
    width: 100%;
    padding: 12px;
    border: 1px solid #E5E7EB;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 600;
    resize: none;
    outline: none;
    
    &:focus { border-color: #6366F1; }
    &::placeholder { font-weight: 400; color: #9CA3AF; }
  }
  
  .body-input {
    width: 100%;
    margin-top: 12px;
    padding: 12px;
    border: 1px solid #E5E7EB;
    border-radius: 12px;
    font-size: 14px;
    line-height: 1.6;
    resize: none;
    outline: none;
    
    &:focus { border-color: #6366F1; }
    &::placeholder { color: #9CA3AF; }
  }
}

.course-select {
  padding: 16px;
  border-bottom: 8px solid #F7F8FC;
  
  .label { font-size: 13px; color: #6B7280; margin-bottom: 12px; display: block; }
  
  .course-input {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    background: #F9FAFB;
    border-radius: 12px;
    cursor: pointer;
    
    .placeholder { color: #9CA3AF; }
    .arrow { font-size: 20px; color: #D1D5DB; }
  }
}

.image-upload {
  padding: 16px;
  
  .label { font-size: 13px; color: #6B7280; margin-bottom: 12px; display: block; }
  
  .upload-area {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    
    .upload-btn {
      width: 80px;
      height: 80px;
      border: 2px dashed #D1D5DB;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      
      .icon { font-size: 28px; color: #9CA3AF; }
      .text { font-size: 11px; color: #9CA3AF; margin-top: 4px; }
    }
  }
}
</style>
