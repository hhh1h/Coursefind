<template>
  <div class="schedule-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1>我的课表</h1>
      <div class="header-actions">
        <button class="btn-week">{{ currentWeek }}周</button>
      </div>
    </div>

    <!-- 星期选择 -->
    <div class="weekday-tabs">
      <div 
        v-for="(day, index) in weekdays" 
        :key="index"
        :class="['weekday-item', { active: selectedDay === index, today: day.isToday }]"
        @click="selectedDay = index"
      >
        <span class="day-name">{{ day.name }}</span>
        <span class="day-date">{{ day.date }}</span>
      </div>
    </div>

    <!-- 课程列表 -->
    <div class="course-list">
      <div 
        v-for="course in todayCourses" 
        :key="course.id"
        class="course-card"
        :style="{ borderLeftColor: course.color }"
      >
        <div class="course-time">{{ course.time }}</div>
        <div class="course-info">
          <h4 class="course-name">{{ course.name }}</h4>
          <div class="course-detail">
            <span class="location">{{ course.location }}</span>
            <span class="teacher">{{ course.teacher }}</span>
          </div>
        </div>
      </div>
      
      <div v-if="todayCourses.length === 0" class="empty-state">
        <div class="empty-icon">📚</div>
        <p>今日无课程安排</p>
      </div>
    </div>

    <!-- 底部导航 -->
    <TabBar current="schedule" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import TabBar from '@/components/TabBar.vue'

const currentWeek = ref(12)
const selectedDay = ref(new Date().getDay() || 0)

// 模拟数据
const weekdays = ref([
  { name: '周一', date: '05/12', isToday: false },
  { name: '周二', date: '05/13', isToday: true },
  { name: '周三', date: '05/14', isToday: false },
  { name: '周四', date: '05/15', isToday: false },
  { name: '周五', date: '05/16', isToday: false },
  { name: '周六', date: '05/17', isToday: false },
  { name: '周日', date: '05/18', isToday: false }
])

const courses = ref([
  {
    id: 1,
    name: '计算机网络',
    location: '教学楼A301',
    teacher: '王教授',
    time: '08:00-09:40',
    day: 1,
    color: '#6366F1'
  },
  {
    id: 2,
    name: '数据结构',
    location: '实验楼B205',
    teacher: '李副教授',
    time: '10:00-11:40',
    day: 1,
    color: '#10B981'
  },
  {
    id: 3,
    name: '高等数学',
    location: '教学楼A102',
    teacher: '张教授',
    time: '14:00-15:40',
    day: 2,
    color: '#F59E0B'
  },
  {
    id: 4,
    name: '大学英语',
    location: '外语楼301',
    teacher: 'Mary老师',
    time: '16:00-17:40',
    day: 2,
    color: '#EC4899'
  }
])

const todayCourses = computed(() => {
  const dayIndex = selectedDay.value + 1 // 转为1-7
  return courses.value.filter(c => c.day === dayIndex)
})
</script>

<style lang="scss" scoped>
.schedule-page {
  min-height: 100vh;
  background: #F7F8FC;
  padding-bottom: 84px;
  // 顶部安全区域
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: #fff;
  
  h1 { font-size: 24px; font-weight: 700; color: #1A1F36; }
  
  .btn-week {
    padding: 6px 16px;
    background: #F3F4F6;
    border: none;
    border-radius: 16px;
    font-size: 13px;
    color: #6B7280;
  }
}

.weekday-tabs {
  display: flex;
  padding: 12px 16px;
  gap: 8px;
  background: #fff;
  overflow-x: auto;
  
  .weekday-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 10px 12px;
    border-radius: 12px;
    cursor: pointer;
    min-width: 50px;
    
    .day-name { font-size: 13px; color: #6B7280; font-weight: 500; }
    .day-date { font-size: 11px; color: #9CA3AF; margin-top: 2px; }
    
    &.active {
      background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
      .day-name, .day-date { color: #fff; }
    }
    
    &.today:not(.active) {
      .day-name { color: #6366F1; font-weight: 600; }
    }
  }
}

.course-list {
  padding: 16px;
  
  .course-card {
    display: flex;
    gap: 12px;
    padding: 16px;
    background: #fff;
    border-radius: 12px;
    margin-bottom: 12px;
    border-left: 4px solid;
    
    .course-time {
      font-size: 12px;
      color: #6B7280;
      min-width: 70px;
    }
    
    .course-info {
      flex: 1;
      
      .course-name {
        font-size: 15px;
        font-weight: 600;
        color: #1A1F36;
      }
      
      .course-detail {
        display: flex;
        gap: 12px;
        margin-top: 6px;
        font-size: 12px;
        color: #9CA3AF;
      }
    }
  }
  
  .empty-state {
    text-align: center;
    padding: 60px 20px;
    
    .empty-icon { font-size: 48px; }
    p { margin-top: 12px; color: #9CA3AF; }
  }
}
</style>
