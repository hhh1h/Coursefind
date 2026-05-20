/**
 * useScrollMemory — 全新滚动位置记忆方案
 *
 * 设计原则：
 *   1. 纯 JS 内存存储（Map）— 零序列化，无 sessionStorage 竞争
 *   2. 组件自治 — 保存和恢复都发生在组件生命周期内，Router 不参与
 *   3. requestAnimationFrame 轮询 — 精确等待 DOM 渲染就绪后再定位
 *   4. 超时保护 — 最多 30 帧（~500ms），避免无限等待
 *
 * 用法：
 *   import { useScrollMemory } from '@/composables/useScrollMemory.js'
 *   useScrollMemory('/path', dataRef)  // dataRef 是 computed/ref，数据就绪信号
 */

import { watch, onMounted, onBeforeUnmount, nextTick } from 'vue'

// ============================================================
// 全局内存级滚动位置存储
// key: 路由路径, value: scrollY 像素值
// ============================================================
const _store = new Map()

// ============================================================
// 列表页使用的 composable
// ============================================================
export function useScrollMemory(pagePath, dataReadyRef) {
  let _raf = null
  let _done = false  // 防止重复恢复

  // ---------- 离开时保存 ----------
  onBeforeUnmount(() => {
    _cancelRaf()
    const y = window.scrollY || document.documentElement.scrollTop || 0
    if (y > 10) _store.set(pagePath, y)
  })

  // ---------- 进入时恢复 ----------
  onMounted(() => {
    const targetY = _store.get(pagePath)
    if (!targetY || targetY <= 10) return

    // 有保存位置，等待数据渲染完毕
    if (dataReadyRef) {
      const stopWatch = watch(
        dataReadyRef,
        (val) => {
          const ready = Array.isArray(val) ? val.length > 0 : !!val
          if (!ready || _done) return
          stopWatch()  // 只触发一次
          _schedule(targetY)
        },
        { immediate: true, flush: 'post' }
      )
    } else {
      _schedule(targetY)
    }
  })

  // ---------- 内部函数 ----------

  /**
   * 调度恢复：等 Vue 完成本轮 DOM patch 后开始轮询
   */
  function _schedule(targetY) {
    nextTick(() => _poll(targetY))
  }

  /**
   * rAF 轮询：每帧检查 DOM 高度是否足以容纳目标滚动位置
   */
  function _poll(targetY) {
    let tries = 0
    const MAX = 30

    function tick() {
      const doc = document.documentElement
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight)
      const tolerance = Math.max(50, targetY * 0.1) // 10% 容差或至少 50px

      if (maxScroll >= targetY - tolerance || tries >= MAX) {
        // DOM 高度足够 或 已超时 → 执行滚动
        const finalY = Math.min(targetY, maxScroll)
        window.scrollTo({ top: finalY, behavior: 'instant' })

        // 二次确认：某些场景下浏览器可能在之后重置滚动
        _raf = requestAnimationFrame(() => {
          if (Math.abs(window.scrollY - finalY) > 5) {
            window.scrollTo({ top: finalY, behavior: 'instant' })
          }
        })

        _done = true
        _store.delete(pagePath)  // 消费后清除
      } else {
        tries++
        _raf = requestAnimationFrame(tick)
      }
    }

    _raf = requestAnimationFrame(tick)
  }

  function _cancelRaf() {
    if (_raf) {
      cancelAnimationFrame(_raf)
      _raf = null
    }
  }
}
