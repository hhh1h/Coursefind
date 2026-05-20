<template>
  <div 
    class="like-button" 
    :class="{ 'liked': effectiveLiked, 'animating': isAnimating }"
    @click="handleClick"
  >
    <!-- 粒子效果容器 -->
    <div v-if="showParticles" class="particles">
      <span 
        v-for="(particle, index) in particles" 
        :key="index"
        class="particle"
        :style="getParticleStyle(index)"
      >{{ particle.emoji }}</span>
    </div>
    
    <!-- 点赞图标 -->
    <div class="like-icon-wrapper" :class="{ 'bounce': showBounce }">
      <!-- 心形 SVG 图标 -->
      <svg 
        class="like-icon" 
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path 
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          :fill="effectiveLiked ? '#EF4444' : 'none'"
          :stroke="effectiveLiked ? '#EF4444' : '#6B7280'"
          stroke-width="2"
          class="heart-path"
          :class="{ 'heart-fill': effectiveLiked }"
        />
      </svg>
      
      <!-- 点赞数字 -->
      <span 
        v-if="showCountDisplay" 
        class="like-count" 
        :class="{ 'count-change': showCountChange, 'liked-count': effectiveLiked }"
      >{{ safeCount }}</span>
    </div>
    
    <!-- 点击涟漪效果 -->
    <div v-if="showRipple" class="ripple"></div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'

/**
 * ============================================================
 *  LikeButton v7.0 - 最终稳定版
 * ============================================================
 * 
 * 设计原则：
 * - 不维护内部点赞状态（纯展示 + 事件发射）
 * - pendingLiked 解决 Vue 异步更新时序问题
 * - 动画生命周期完整管理
 */

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  initialCount: { type: Number, default: 0 },
  size: { type: String, default: 'medium' },
  showCount: { type: Boolean, default: true }
})

const emit = defineEmits(['update:modelValue', 'change'])

// ============================================================
//  状态计算（全部基于 props，无内部状态）
// ============================================================

/** props 传入的真实值 */
const propIsLiked = computed(() => !!props.modelValue)

/** 安全的点赞数（fallback to 0） */
const safeCount = computed(() => {
  const c = props.initialCount
  if (c === null || c === undefined || Number.isNaN(c)) return 0
  return Math.max(0, Math.round(Number(c)))
})

/** 是否显示数字 */
const showCountDisplay = computed(() => props.showCount && safeCount.value >= 0)

/**
 * 🔑 待定状态（解决 Vue 异步更新 UI 不同步）
 * 用户点击 → 立即设置此值 → UI 同一 tick 内响应
 * Vue 处理完 v-model 后 → 清除此值 → 回到 prop 驱动
 */
const pendingLiked = ref(null)

/** 有效点赞状态：优先 pending（点击瞬间），否则用 prop */
const effectiveLiked = computed(() => {
  if (pendingLiked.value !== null) return pendingLiked.value
  return propIsLiked.value
})

// 监听 prop 变化，清除 pending（与外部同步）
watch(propIsLiked, (val) => {
  if (pendingLiked.value === val || pendingLiked.value === !val) {
    setTimeout(() => {
      if (pendingLiked.value !== null) pendingLiked.value = null
    }, 100)
  }
}, { flush: 'post' })

// ============================================================
//  动画状态（仅视觉效果，不影响数据）
// ============================================================
const isAnimating = ref(false)
const showParticles = ref(false)
const showBounce = ref(false)
const showCountChange = ref(false)
const showRipple = ref(false)
const isLocked = ref(false)
let lockTimer = null

// 粒子数据
const particles = [
  { emoji: '\u2764\uFE0F' }, 
  { emoji: '\u{1F496}' }, 
  { emoji: '\u{1F495}' }, 
  { emoji: '\u2728' }, 
  { emoji: '\u{1F497}' }, 
  { emoji: '\uD83D\uDD25' }
]

const getParticleStyle = (index) => {
  const angle = (index * 60) + Math.random() * 30 - 15
  const distance = 30 + Math.random() * 20
  return {
    '--x': `${Math.cos(angle * Math.PI / 180) * distance}px`,
    '--y': `${Math.sin(angle * Math.PI / 180) * distance}px`,
    '--delay': `${index * 30}ms`
  }
}

// ============================================================
//  🔑 核心交互：点击 → 立即更新 UI + 通知父组件
// ============================================================
const handleClick = () => {
  if (isLocked.value) return
  isLocked.value = true
  
  if (lockTimer) clearTimeout(lockTimer)
  lockTimer = setTimeout(() => { isLocked.value = false }, 300)

  const newLiked = !effectiveLiked.value
  const newCount = safeCount.value + (newLiked ? 1 : -1)

  // 🔑 立即设置 pending（同一 tick 内 UI 立即响应）
  pendingLiked.value = newLiked

  triggerAnimations(newLiked)

  emit('update:modelValue', newLiked)
  emit('change', { liked: newLiked, count: newCount })
}

// 触发动画序列
const triggerAnimations = (isLiking) => {
  isAnimating.value = true
  showRipple.value = true
  setTimeout(() => { showRipple.value = false }, 600)
  
  if (isLiking) {
    showBounce.value = true
    setTimeout(() => { showBounce.value = false }, 500)
    showParticles.value = true
    setTimeout(() => { showParticles.value = false }, 800)
  } else {
    showBounce.value = true
    setTimeout(() => { showBounce.value = false }, 300)
  }
  
  showCountChange.value = true
  setTimeout(() => { showCountChange.value = false }, 400)
  
  setTimeout(() => { isAnimating.value = false }, 600)
}

// ============================================================
//  🔑 动画重置（供父组件在进入页面时调用）
// ============================================================
function reset() {
  pendingLiked.value = null          // 清除待定状态
  isAnimating.value = false
  showParticles.value = false
  showBounce.value = false
  showCountChange.value = false
  showRipple.value = false
  isLocked.value = false
  if (lockTimer) clearTimeout(lockTimer)
}

// 组件卸载时自动清理
onBeforeUnmount(reset)

// 暴露给父组件（必须在所有函数定义之后！）
defineExpose({ toggle: handleClick, reset })
</script>

<style lang="scss" scoped>
.like-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 20px;
  cursor: pointer;
  user-select: none;
  transition: all 0.25s ease;
  
  &:hover:not(.animating) {
    background: rgba(239, 68, 68, 0.08);
  }
  
  &:active:not(.animating) {
    transform: scale(0.92);
  }
  
  &.liked {
    .like-icon .heart-path {
      animation: heartBeat 0.4s ease;
    }
  }
}

.like-icon-wrapper {
  display: flex;
  align-items: center;
  gap: 4px;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  
  &.bounce {
    animation: likeBounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
}

.like-icon {
  width: var(--icon-size, 20px);
  height: var(--icon-size, 20px);
  
  .heart-path {
    transition: fill 0.15s ease, stroke 0.15s ease;
    
    &.heart-fill {
      filter: drop-shadow(0 0 6px rgba(239, 68, 68, 0.5));
    }
  }
}

.like-count {
  font-size: 12px;
  font-weight: 500;
  color: #6b7280;
  min-width: 18px;
  text-align: center;
  line-height: 1;
  transition: color 0.15s ease, transform 0.15s ease;
  
  &.liked-count {
    color: #ef4444;
    font-weight: 600;
  }
  
  &.count-change {
    animation: countPulse 0.4s ease;
  }
}

.particles {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
  z-index: 10;
  
  .particle {
    position: absolute;
    left: 0; top: 0;
    font-size: 10px;
    opacity: 0;
    transform: translate(-50%, -50%) scale(0);
    animation: particleExplode 0.8s ease-out forwards;
    animation-delay: var(--delay);
  }
}

.ripple {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(239, 68, 68, 0.3), transparent);
  transform: translate(-50%, -50%) scale(0);
  animation: rippleExpand 0.6s ease-out forwards;
  pointer-events: none;
}

.like-button.small {
  --icon-size: 16px;
  padding: 4px 8px;
  .like-count { font-size: 11px; min-width: 16px; }
}
.like-button.medium {
  --icon-size: 20px;
  padding: 6px 12px;
  .like-count { min-width: 18px; }
}
.like-button.large {
  --icon-size: 26px;
  padding: 10px 18px;
  .like-count { font-size: 14px; min-width: 22px; }
}

@keyframes likeBounce {
  0% { transform: scale(1); }   30% { transform: scale(1.35); }  50% { transform: scale(1.15); }  70% { transform: scale(1.25); }  100% { transform: scale(1); }
}
@keyframes heartBeat {
  0% { transform: scale(1); }  25% { transform: scale(1.2); }  50% { transform: scale(1); }  75% { transform: scale(1.15); }  100% { transform: scale(1); }
}
@keyframes particleExplode {
  0% { opacity: 1; transform: translate(-50%, -50%) scale(0) translate(0, 0); }
   60% { opacity: 1; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(var(--scale)); }
  100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(var(--scale)) translateY(-10px); }
}
@keyframes countPulse {
  0%, 100% { transform: scale(1); }  30% { transform: scale(1.4); }  60% { transform: scale(0.9); }
}
@keyframes rippleExpand {
  0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(2.5); opacity: 0; }
}
</style>
