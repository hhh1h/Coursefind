<template>
  <div class="courses-page">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="$router.back()">‹</span>
      <span class="title">我的课程</span>
      <span class="add" @click="$router.push('/course/101')">+</span>
    </div>

    <!-- 课程列表 -->
    <div class="content">
      <div class="semester-header">
        <span>2024-2025学年 第二学期</span>
        <span class="credit">已选 18 学分</span>
      </div>
      
      <div class="course-card" v-for="course in courses" :key="course.id" @click="goToCourse(course.id)">
        <div class="course-info">
          <h3>{{ course.name }}</h3>
          <p class="teacher">{{ course.teacher }} · {{ course.college }}</p>
          <div class="schedule">
            <span class="time">{{ course.time }}</span>
            <span class="location">{{ course.location }}</span>
          </div>
        </div>
        <div class="credit-badge">{{ course.credit }}学分</div>
      </div>
    </div>

    <TabBar current="profile" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import TabBar from '@/components/TabBar.vue'
import { useScrollMemory } from '@/composables/useScrollMemory.js'

const router = useRouter()

const courses = ref([
  { id: 101, name: '计算机网络', teacher: '王教授', college: '计算机学院', time: '周一 3-4节', location: '教A201', credit: 3 },
  { id: 102, name: '软件工程', teacher: '李教授', college: '计算机学院', time: '周二 1-2节', location: '教B302', credit: 4 },
  { id: 103, name: '高等数学', teacher: '张教授', college: '数学学院', time: '周三 5-6节', location: '教C105', credit: 4 },
  { id: 104, name: '数据结构', teacher: '赵教授', college: '计算机学院', time: '周四 7-8节', location: '教A301', credit: 3 },
  { id: 105, name: '大学物理', teacher: '刘教授', college: '理学院', time: '周五 3-4节', location: '教B201', credit: 4 },
])

// 滚动位置记忆
useScrollMemory('/courses', courses)

const goToCourse = (id) => router.push(`/course/${id}`)
</script>

<style lang="scss" scoped>
.courses-page {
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
  .add { font-size: 24px; color: #6366F1; font-weight: bold; cursor: pointer; }
}

.content {
  padding: 16px;
  
  .semester-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 4px;
    font-size: 13px;
    color: #6B7280;
    
    .credit { color: #6366F1; font-weight: 600; }
  }

  .course-card {
    display: flex;
    justify-content: space-between;
    background: #fff;
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 12px;
    cursor: pointer;
    
    &:hover { transform: translateY(-1px); transition: transform 0.2s; }
    
    .course-info {
      flex: 1;
      
      h3 { font-size: 15px; font-weight: 600; color: #1A1F36; }
      .teacher { font-size: 12px; color: #6B7280; margin-top: 4px; }
      
      .schedule {
        display: flex;
        gap: 12px;
        margin-top: 8px;
        
        span { font-size: 11px; color: #9CA3AF; }
      }
    }
    
    .credit-badge {
      background: #EEF2FF;
      color: #6366F1;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 8px;
      border-radius: 8px;
      height: fit-content;
    }
  }
}
</style>
