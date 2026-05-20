/**
 * ============================================
 *  标签删除脚本 - Tag Removal Script
 * ============================================
 * 
 * 使用方法：
 *   1. 在浏览器控制台中运行此脚本
 *   2. 或通过 Node.js 运行（需修改为服务端版本）
 * 
 * 功能：
 *   - 遍历所有帖子，移除指定标签
 *   - 将标签加入黑名单，永久禁用
 *   - 自动迁移受影响帖子到默认标签
 *   - 生成完整的操作报告
 * 
 * @author CourseFind Team
 * @version 1.0.0
 */

// ============================================================
//  配置区域：在此处指定要删除的标签
// ============================================================

/**
 * ⚠️ 重要：修改此处配置目标标签
 * 
 * 支持的 tagType 值：
 * - 'help'     → 课程求助 (🚨)
 * - 'share'    → 经验分享 (💡)  
 * - 'consult'  → 选课咨询 (🤔)
 * - 'exam'     → 考试相关 (📝)
 */
const CONFIG = {
  // 目标标签类型（必须与 usePostStore.js 中定义的一致）
  targetTagType: 'help',           // ← 要删除的标签
  
  // 删除原因（记录到审计日志）
  reason: '系统优化调整，合并到经验分享分类',
  
  // 是否自动确认（false 时需要手动确认）
  autoConfirm: false,
  
  // 回退标签（被删除标签的帖子将迁移到此标签）
  // 设为 null 则自动选择第一个可用标签
  fallbackTag: null,
  
  // 是否生成详细报告
  verbose: true,
  
  // 操作完成后是否刷新页面
  autoRefresh: true
}

// ============================================================
//  主程序入口
// ============================================================

async function main() {
  console.clear()
  printBanner()
  printConfig()

  // 确认操作
  if (!CONFIG.autoConfirm) {
    const confirmed = await confirmAction()
    if (!confirmed) {
      console.log('\n❌ 操作已取消')
      return null
    }
  }

  console.log('\n🚀 开始执行...\n')

  try {
    const result = await executeRemoval()
    printReport(result)
    
    if (CONFIG.autoRefresh && result?.success) {
      await delay(1000)
      window.location.reload()
    }
    
    return result
    
  } catch (error) {
    console.error('❌ 执行失败:', error)
    return { success: false, error: error.message }
  }
}

// ============================================================
//  核心执行逻辑
// ============================================================

async function executeRemoval() {
  // Step 1: 获取标签管理器实例
  let tagManager
  
  try {
    // 尝试从 Vue 应用获取（如果已加载）
    const { useTagManager } = await import('/src/composables/useTagManager.js')
    tagManager = useTagManager()
  } catch (e) {
    // 如果无法导入，使用内联实现
    console.warn('⚠️ 无法加载 TagManager，使用内联模式')
    tagManager = createInlineManager()
  }

  // Step 2: 检查目标标签是否存在
  const tagDef = tagManager.getTagDefinition(CONFIG.targetTagType)
  
  if (!tagDef) {
    throw new Error(`目标标签 "${CONFIG.targetTagType}" 不存在于系统中`)
  }
  
  if (tagManager.isTagBanned(CONFIG.targetTagType)) {
    throw new Error(
      `目标标签 "${tagDef.name}" 已在黑名单中，无需重复操作`
    )
  }

  // Step 3: 获取帖子数据
  const postsMap = getPostsMap()
  
  if (!postsMap || postsMap.size === 0) {
    console.warn('⚠️ 未找到帖子数据，仅执行黑名单操作')
  }

  // Step 4: 执行完整清理流程
  const result = await tagManager.executeFullPurge({
    targetTagType: CONFIG.targetTagType,
    reason: CONFIG.reason,
    postsMap: postsMap,
    saveCallback: () => saveState(postsMap)
  })

  if (result.error) {
    throw new Error(result.error)
  }

  return {
    success: true,
    ...result.summary
  }
}

// ============================================================
//  内联模式（当模块不可用时的备用方案）
// ============================================================

function createInlineManager() {
  const BLACKLIST_KEY = 'coursefind_tag_blacklist'
  let blacklist = new Set(JSON.parse(localStorage.getItem(BLACKLIST_KEY) || '[]'))

  return {
    isTagBanned(type) { return blacklist.has(type) },
    
    banTag(type, reason) {
      blacklist.add(type)
      localStorage.setItem(BLACKLIST_KEY, JSON.stringify([...blacklist]))
      return { success: true }
    },

    getTagDefinition(type) {
      const dict = {
        help: { name: '课程求助', type: 'help' },
        share: { name: '经验分享', type: 'share' },
        consult: { name: '选课咨询', type: 'consult' },
        exam: { name: '考试相关', type: 'exam' }
      }
      return dict[type] ? { ...dict[type], isBanned: blacklist.has(type) } : null
    },

    removeTagFromAllPosts(targetTag, postsMap, callback) {
      if (!postsMap) return { affectedPosts: 0, migratedPosts: [] }
      
      let count = 0
      const migrated = []
      
      for (const [id, post] of postsMap) {
        if (post.tagType === targetTag || post.category === targetTag) {
          count++
          migrated.push({ postId: id, original: post.tag })
          
          post.tag = '经验分享'
          post.tagType = 'share'
          post.category = 'share'
          post.emoji = '💡'
          postsMap.set(id, post)
        }
      }
      
      if (callback && count > 0) callback()
      return { affectedPosts: count, migratedPosts: migrated }
    },

    async executeFullPurge(options) {
      const { targetTagType, reason, postsMap, saveCallback } = options
      
      this.banTag(targetTagType, reason)
      const cleanup = this.removeTagFromAllPosts(targetTagType, postsMap, saveCallback)
      
      return {
        blacklistResult: { success: true },
        cleanupResult: cleanup,
        summary: {
          operation: 'FULL_PURGE',
          timestamp: new Date().toISOString(),
          results: {
            blacklisted: true,
            postsAffected: cleanup.affectedPosts
          },
          migratedPosts: cleanup.migratedPosts
        }
      }
    }
  }
}

// ============================================================
//  数据访问辅助函数
// ============================================================

function getPostsMap() {
  try {
    // 从 sessionStorage 读取当前状态
    const saved = sessionStorage.getItem('coursefind_state')
    if (!saved) return null

    const data = JSON.parse(saved)
    if (!data.posts) return null

    // 转换为 Map 格式
    const map = new Map()
    data.posts.forEach(p => map.set(p.id, p))
    
    return map
  } catch (e) {
    console.warn('读取帖子数据失败:', e)
    return null
  }
}

function saveState(postsMap) {
  try {
    if (!postsMap) return

    const data = {
      posts: Array.from(postsMap.entries()).map(([id, p]) => ({ ...p })),
      comments: {}
    }
    
    sessionStorage.setItem('coursefind_state', JSON.stringify(data))
    console.log('✅ 数据已保存到缓存')
  } catch (e) {
    console.error('保存状态失败:', e)
  }
}

// ============================================================
//  UI 辅助函数
// ============================================================

function printBanner() {
  console.log('%c' + '='.repeat(55), 'color: #6366F1; font-weight: bold;')
  console.log('%c  🗑️  CourseFind 标签删除工具 v1.0', 'color: #6366F1; font-weight: bold; font-size: 14px;')
  console.log('%c  安全地删除标签并清理关联数据', 'color: #9CA3AF;')
  console.log('%c' + '='.repeat(55), 'color: #6366F1; font-weight: bold;')
}

function printConfig() {
  const tagNames = {
    help: '课程求助 🚨',
    share: '经验分享 💡',
    consult: '选课咨询 🤔',
    exam: '考试相关 📝'
  }

  console.log('\n📋 当前配置:')
  console.log('  ┌──────────────────────────────┐')
  console.log(`  │ 目标标签: ${tagNames[CONFIG.targetTagType] || CONFIG.targetTagType}`.padEnd(31) + '│')
  console.log(`  │ 删除原因: ${CONFIG.reason}`.padEnd(31) + '│')
  console.log(`  │ 自动确认: ${CONFIG.autoConfirm ? '是' : '否（需手动）'}`.padEnd(31) + '│')
  console.log('  └──────────────────────────────┘')
}

async function confirmAction() {
  return new Promise((resolve) => {
    console.log('\n⚠️  此操作将:')
    console.log('    1. 禁用目标标签，使其不再可选')
    console.log('    2. 迁移所有使用该标签的帖子')
    console.log('    3. 记录操作到审计日志\n')
    
    const input = prompt(
      '请输入 "CONFIRM" 确认删除此标签，或按取消中止操作:',
      ''
    )
    
    resolve(input?.toUpperCase() === 'CONFIRM')
  })
}

function printReport(result) {
  if (!result) return

  console.log('\n' + '='.repeat(55))
  console.log('%c  ✅ 操作完成！', 'color: #059669; font-weight: bold; font-size: 14px;')
  console.log('='.repeat(55))

  console.log('\n📊 操作摘要:')
  console.log('  ┌──────────────────────────────┐')
  console.log(`  │ 操作时间: ${new Date().toLocaleString()}`.padEnd(31) + '│')
  console.log(`  │ 目标标签: ${result.targetTag?.name || CONFIG.targetTagType}`.padEnd(31) + '│')
  console.log(`  │ 黑名单添加: ${result.results?.blacklisted ? '成功 ✓' : '失败 ✗'}`.padEnd(31) + '│')
  console.log(`  │ 受影响帖子: ${result.results?.postsAffected || 0} 个`.padEnd(31) + '│')
  console.log('  └──────────────────────────────┘')

  if (result.migratedPosts?.length > 0) {
    console.log('\n📝 帖子迁移详情:')
    result.migratedPosts.forEach((p, i) => {
      console.log(`  ${i + 1}. 帖子 #${p.postId}: "${p.originalTag}" → "${p.newTag}"`)
    })
  }

  console.log('\n💡 提示:')
  console.log('  • 标签已加入 localStorage 黑名单')
  console.log('  • 受影响帖子的缓存已更新')
  console.log('  • 页面将在几秒后自动刷新以显示更改')
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// ============================================================
//  导出供外部调用
// ============================================================

// 全局挂载（方便在浏览器控制台直接调用）
window.__courseFind_tagRemover = {
  run: main,
  config: CONFIG,
  version: '1.0.0'
}

// 如果直接运行此脚本
if (typeof window !== 'undefined') {
  console.log('%c🗑️ 标签删除工具已加载！', 'color: #6366F1; font-size: 12px;')
  console.log('运行 __courseFind_tagRemover.run() 开始执行')
  console.log('配置: __courseFind_tagRemover.config')
}

export default main
export { CONFIG }
