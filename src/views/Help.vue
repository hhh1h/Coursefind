<template>
  <div class="help-page">
    <!-- 导航栏 -->
    <div class="nav-bar">
      <span class="back" @click="$router.back()">‹</span>
      <span class="title">帮助与反馈</span>
      <span class="placeholder"></span>
    </div>

    <div class="content">
      <!-- 常见问题 -->
      <h3 class="section-title">常见问题</h3>
      <div class="faq-list">
        <div 
          v-for="(item, index) in faqList" 
          :key="index"
          class="faq-item"
          @click="toggleFaq(index)"
        >
          <div class="question">
            <span>{{ item.q }}</span>
            <span :class="['arrow', { open: item.open }]">‹</span>
          </div>
          <div class="answer" v-if="item.open">{{ item.a }}</div>
        </div>
      </div>

      <!-- 联系我们 -->
      <h3 class="section-title">联系我们</h3>
      <div class="contact-list">
        <div class="contact-item">
          <span class="icon">📧</span>
          <div>
            <strong>邮箱支持</strong>
            <p>support@coursefind.edu.cn</p>
          </div>
        </div>
        <div class="contact-item">
          <span class="icon">💬</span>
          <div>
            <strong>在线客服</strong>
            <p>工作日 9:00-18:00</p>
          </div>
        </div>
      </div>

      <!-- 意见反馈 -->
      <h3 class="section-title">意见反馈</h3>
      <div class="feedback-form">
        <textarea placeholder="请描述您遇到的问题或建议..." rows="4"></textarea>
        <button @click="submitFeedback">提交反馈</button>
      </div>
    </div>

    <TabBar current="profile" />
  </div>
</template>

<script setup>
import { ref } from 'vue'

const faqList = ref([
  { q: '如何发布帖子？', a: '点击首页右下角的"发布帖子"按钮，选择分类并填写内容即可发布。', open: false },
  { q: '如何收藏课程或帖子？', a: '在帖子详情页或课程详情页点击收藏按钮即可添加到我的收藏。', open: false },
  { q: '点赞后可以取消吗？', a: '可以的，再次点击点赞图标即可取消点赞，数量会相应减少。', open: false },
  { q: '消息通知怎么关闭？', a: '进入"我的" → "设置" → "消息通知"开关即可控制。', open: false },
])

const toggleFaq = (index) => {
  faqList.value[index].open = !faqList.value[index].open
}

const submitFeedback = () => {
  alert('感谢您的反馈！（演示模式）')
}
</script>

<style lang="scss" scoped>
.help-page {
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
    font-size: 16px;
    font-weight: 700;
    color: #1A1F36;
    margin: 20px 0 12px;
  }

  .faq-list {
    background: #fff;
    border-radius: 12px;
    overflow: hidden;

    .faq-item {
      border-bottom: 1px solid #F3F4F6;

      &:last-child { border-bottom: none; }

      .question {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 14px 16px;
        cursor: pointer;
        font-size: 14px;
        color: #1A1F36;

        .arrow {
          transition: transform 0.3s;
          &.open { transform: rotate(180deg); color: #6366F1; }
        }
      }

      .answer {
        padding: 0 16px 14px;
        font-size: 13px;
        color: #6B7280;
        line-height: 1.6;
        border-top: 1px solid #F9FAFB;
        padding-top: 12px;
      }
    }
  }

  .contact-list {
    background: #fff;
    border-radius: 12px;

    .contact-item {
      display: flex;
      gap: 12px;
      padding: 14px 16px;
      align-items: center;

      &:not(:last-child) { border-bottom: 1px solid #F3F4F6; }

      .icon { font-size: 24px; }
      
      strong { font-size: 14px; color: #1A1F36; display: block; }
      p { font-size: 12px; color: #9CA3AF; margin-top: 2px; }
    }
  }

  .feedback-form {
    background: #fff;
    border-radius: 12px;
    padding: 16px;

    textarea {
      width: 100%;
      border: 1px solid #E5E7EB;
      border-radius: 8px;
      padding: 12px;
      font-size: 14px;
      resize: none;
      outline: none;
      
      &:focus { border-color: #6366F1; }
    }

    button {
      width: 100%;
      margin-top: 12px;
      padding: 12px;
      background: linear-gradient(135deg, #6366F1, #8B5CF6);
      color: #fff;
      border: none;
      border-radius: 10px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
    }
  }
}
</style>
