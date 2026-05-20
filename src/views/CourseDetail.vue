<template>
  <div class="course-detail">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="$router.back()">‹</span>
      <span class="title">课程详情</span>
      <span class="share">分享</span>
    </div>

    <!-- 课程信息 -->
    <div class="course-header">
      <div class="course-cover" :style="{ background: course.gradient }">
        <h1 class="course-name">{{ course.name }}</h1>
        <p class="course-code">{{ course.code }}</p>
      </div>
      
      <div class="course-stats">
        <div class="stat-item">
          <span class="number">{{ course.rating }}</span>
          <span class="label">评分</span>
        </div>
        <div class="stat-item">
          <span class="number">{{ course.students }}</span>
          <span class="label">学生</span>
        </div>
        <div class="stat-item">
          <span class="number">{{ course.reviews }}</span>
          <span class="label">评价</span>
        </div>
      </div>
    </div>

    <!-- 教师信息 -->
    <div class="teacher-section">
      <h3 class="section-title">授课教师</h3>
      <div class="teacher-card">
        <div class="avatar">{{ course.teacher[0] }}</div>
        <div class="teacher-info">
          <span class="name">{{ course.teacher }}</span>
          <span class="title">{{ course.teacherTitle }}</span>
        </div>
        <button class="follow-btn">+ 关注</button>
      </div>
    </div>

    <!-- 课程简介 -->
    <div class="intro-section">
      <h3 class="section-title">课程简介</h3>
      <p class="intro-text">{{ course.intro }}</p>
    </div>

    <!-- 课程安排 -->
    <div class="schedule-section">
      <h3 class="section-title">课程安排</h3>
      <div class="schedule-item">
        <span class="icon">📅</span>
        <span>{{ course.schedule }}</span>
      </div>
      <div class="schedule-item">
        <span class="icon">📍</span>
        <span>{{ course.location }}</span>
      </div>
      <div class="schedule-item">
        <span class="icon">🎓</span>
        <span>{{ course.college }}</span>
      </div>
    </div>

    <!-- 评分分布 -->
    <div class="rating-section">
      <h3 class="section-title">评分分布</h3>
      <div class="rating-overview">
        <div class="rating-score">
          <span class="big-score">{{ course.rating }}</span>
          <div class="stars">★★★★★</div>
        </div>
        <div class="rating-bars">
          <div v-for="(item, index) in ratingDistribution" :key="index" class="rating-row">
            <span class="star-label">{{ 5 - index }}星</span>
            <div class="bar-bg">
              <div class="bar-fill" :style="{ width: item + '%' }"></div>
            </div>
            <span class="percentage">{{ item }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 评价列表 -->
    <div class="reviews-section">
      <h3 class="section-title">学生评价</h3>
      <div v-for="review in reviews" :key="review.id" class="review-item">
        <div class="review-header">
          <div :class="['avatar', review.avatarColor]">{{ review.author[0] }}</div>
          <div class="review-meta">
            <span class="author">{{ review.author }}</span>
            <span class="stars">★★★★★</span>
          </div>
          <span class="time">{{ review.time }}</span>
        </div>
        <p class="review-text">{{ review.content }}</p>
      </div>
    </div>

    <!-- 底部操作 -->
    <div class="bottom-bar">
      <button class="collect-btn" @click="isCollected = !isCollected">
        <span>{{ isCollected ? '❤️' : '🤍' }}</span>
        <span>{{ isCollected ? '已收藏' : '收藏' }}</span>
      </button>
      <button class="join-btn">加入课表</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const isCollected = ref(false)

const course = ref({
  id: 1,
  name: '计算机网络',
  code: 'CS301',
  rating: 4.8,
  students: 328,
  reviews: 156,
  teacher: '王教授',
  teacherTitle: '计算机学院 · 硕士生导师',
  intro: '本课程系统地介绍计算机网络的基本概念、原理和技术。内容包括：网络体系结构、物理层、数据链路层、网络层、运输层、应用层等。通过本课程的学习，学生将掌握计算机网络的基本原理和实际应用技能。',
  schedule: '周二 3-4节, 周四 5-6节',
  location: '教学楼A301',
  college: '计算机学院',
  gradient: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)'
})

const ratingDistribution = ref([75, 15, 6, 3, 1])

const reviews = ref([
  {
    id: 1,
    author: '李明',
    avatarColor: 'purple',
    content: '王老师讲课非常清晰,课后答疑也很耐心。课程内容充实,实验很有挑战性。',
    time: '2周前'
  },
  {
    id: 2,
    author: '小红',
    avatarColor: 'orange',
    content: '课程难度适中,给分很公平。推荐给想入门计算机网络的同学!',
    time: '1月前'
  }
])
</script>

<style lang="scss" scoped>
.course-detail {
  min-height: 100vh;
  background: #F7F8FC;
  padding-bottom: 80px;
  // 顶部安全区域
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
}

.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  
  .back { font-size: 28px; color: #1A1F36; cursor: pointer; }
  .title { font-size: 16px; font-weight: 600; color: #1A1F36; }
  .share { font-size: 14px; color: #6366F1; }
}

.course-header {
  background: #fff;
  padding-bottom: 16px;
  
  .course-cover {
    padding: 24px 20px;
    color: #fff;
    
    .course-name { font-size: 24px; font-weight: 700; }
    .course-code { font-size: 14px; opacity: 0.8; margin-top: 4px; }
  }
  
  .course-stats {
    display: flex;
    justify-content: space-around;
    padding: 16px;
    
    .stat-item {
      text-align: center;
      
      .number { font-size: 20px; font-weight: 700; color: #1A1F36; }
      .label { font-size: 12px; color: #6B7280; display: block; margin-top: 2px; }
    }
  }
}

.teacher-section,
.intro-section,
.schedule-section,
.rating-section,
.reviews-section {
  background: #fff;
  padding: 16px;
  margin-top: 12px;
  
  .section-title {
    font-size: 16px;
    font-weight: 600;
    color: #1A1F36;
    margin-bottom: 12px;
  }
}

.teacher-card {
  display: flex;
  align-items: center;
  gap: 12px;
  
  .avatar {
    width: 48px;
    height: 48px;
    border-radius: 24px;
    background: linear-gradient(135deg, #A78BFA 0%, #6366F1 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 700;
    color: #fff;
  }
  
  .teacher-info {
    flex: 1;
    
    .name { font-size: 15px; font-weight: 600; color: #1A1F36; display: block; }
    .title { font-size: 12px; color: #6B7280; }
  }
  
  .follow-btn {
    padding: 6px 14px;
    background: #F3F4F6;
    border: none;
    border-radius: 16px;
    font-size: 13px;
    color: #6366F1;
    cursor: pointer;
  }
}

.intro-text {
  font-size: 14px;
  line-height: 1.8;
  color: #4B5563;
}

.schedule-section {
  .schedule-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 0;
    border-bottom: 1px solid #F3F4F6;
    font-size: 14px;
    color: #374151;
    
    &:last-child { border-bottom: none; }
    .icon { font-size: 16px; }
  }
}

.rating-overview {
  display: flex;
  gap: 20px;
  
  .rating-score {
    text-align: center;
    padding-right: 20px;
    border-right: 1px solid #F3F4F6;
    
    .big-score { font-size: 36px; font-weight: 700; color: #F59E0B; }
    .stars { font-size: 12px; color: #F59E0B; margin-top: 4px; }
  }
  
  .rating-bars {
    flex: 1;
    
    .rating-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
      
      .star-label { font-size: 11px; color: #6B7280; width: 24px; }
      .bar-bg {
        flex: 1;
        height: 8px;
        background: #F3F4F6;
        border-radius: 4px;
        
        .bar-fill {
          height: 100%;
          background: #F59E0B;
          border-radius: 4px;
        }
      }
      .percentage { font-size: 11px; color: #6B7280; width: 30px; text-align: right; }
    }
  }
}

.reviews-section {
  .review-item {
    padding: 12px 0;
    border-bottom: 1px solid #F3F4F6;
    
    &:last-child { border-bottom: none; }
    
    .review-header {
      display: flex;
      align-items: center;
      gap: 10px;
      
      .avatar {
        width: 32px;
        height: 32px;
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 700;
        color: #fff;
        
        &.purple { background: linear-gradient(135deg, #A78BFA 0%, #6366F1 100%); }
        &.orange { background: linear-gradient(135deg, #FB923C 0%, #F97316 100%); }
      }
      
      .review-meta {
        flex: 1;
        
        .author { font-size: 14px; font-weight: 600; color: #1A1F36; display: block; }
        .stars { font-size: 10px; color: #F59E0B; }
      }
      
      .time { font-size: 11px; color: #9CA3AF; }
    }
    
    .review-text {
      margin-top: 10px;
      font-size: 13px;
      line-height: 1.6;
      color: #4B5563;
    }
  }
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 375px;
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid #F3F4F6;
  
  .collect-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 12px 20px;
    background: #F3F4F6;
    border: none;
    border-radius: 22px;
    font-size: 14px;
    color: #374151;
    cursor: pointer;
  }
  
  .join-btn {
    flex: 1;
    padding: 12px;
    background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
    color: #fff;
    border: none;
    border-radius: 22px;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
  }
}
</style>
