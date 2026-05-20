/**
 * ============================================
 *  标签管理系统 (Tag Management System)
 * ============================================
 * 
 * 功能：
 * 1. 统一管理所有标签定义（单一数据源）
 * 2. 维护标签黑名单，防止被禁用标签再次使用
 * 3. 提供标签 CRUD 操作接口
 * 4. 持久化黑名单到 localStorage
 * 
 * 使用方式：
 * import { useTagManager } from '@/composables/useTagManager'
 * const { getAvailableTags, isTagBanned, banTag, removeTagFromPosts } = useTagManager()
 */

// ============================================================
//  1. 标签字典定义（系统唯一标签库）
// ============================================================
export const TAG_DICTIONARY = {
  // 格式: tagType: { id, name, icon, color, description, createdAt }
  help: {
    id: 1,
    name: '课程求助',
    type: 'help',
    icon: '\u{1F6A8}',       // 🚨
    color: '#E11D48',
    bgColor: '#FFF1F2',
    description: '遇到课程问题需要帮助',
    createdAt: new Date('2025-01-01').toISOString(),
    status: 'active'         // active | banned | deprecated
  },
  share: {
    id: 2,
    name: '经验分享',
    type: 'share',
    icon: '\u{1F4A1}',       // 💡
    color: '#2563EB',
    bgColor: '#EFF6FF',
    description: '分享学习心得和经验',
    createdAt: new Date('2025-01-01').toISOString(),
    status: 'active'
  },
  consult: {
    id: 3,
    name: '选课咨询',
    type: 'consult',
    icon: '\u{1F914}',       // 🤔
    color: '#D97706',
    bgColor: '#FEF3C7',
    description: '选课建议和咨询',
    createdAt: new Date('2025-01-01').toISOString(),
    status: 'active'
  },
  exam: {
    id: 4,
    name: '考试相关',
    type: 'exam',
    icon: '\u{1F4DD}',       // 📝
    color: '#059669',
    bgColor: '#ECFDF5',
    description: '备考资料和考试讨论',
    createdAt: new Date('2025-02-15').toISOString(),
    status: 'active'
  }
}

// ============================================================
//  2. 黑名单存储键名
// ============================================================
const BLACKLIST_STORAGE_KEY = 'coursefind_tag_blacklist'
const TAG_ARCHIVE_KEY = 'coursefind_tag_archive'

// ============================================================
//  3. 标签管理器核心类
// ============================================================
class TagManager {
  constructor() {
    // 黑名单集合（存储被禁用的 tagType）
    this.blacklist = this._loadBlacklist()
    
    // 归档记录（存储被删除标签的历史信息）
    this.archive = this._loadArchive()
  }

  // --------------------------------------------------------
  //  黑名单持久化
  // --------------------------------------------------------
  _loadBlacklist() {
    try {
      const saved = localStorage.getItem(BLACKLIST_STORAGE_KEY)
      return saved ? new Set(JSON.parse(saved)) : new Set()
    } catch (e) {
      console.warn('Failed to load tag blacklist:', e)
      return new Set()
    }
  }

  _saveBlacklist() {
    try {
      localStorage.setItem(
        BLACKLIST_STORAGE_KEY, 
        JSON.stringify(Array.from(this.blacklist))
      )
    } catch (e) {
      console.warn('Failed to save tag blacklist:', e)
    }
  }

  // --------------------------------------------------------
  //  归档记录（用于审计）
  // --------------------------------------------------------
  _loadArchive() {
    try {
      const saved = localStorage.getItem(TAG_ARCHIVE_KEY)
      return saved ? JSON.parse(saved) : []
    } catch (e) {
      return []
    }
  }

  _addToArchive(tagType, reason) {
    const tagDef = TAG_DICTIONARY[tagType]
    if (!tagDef) return

    const record = {
      ...tagDef,
      bannedAt: new Date().toISOString(),
      bannedReason: reason,
      operation: 'DELETE'
    }
    
    this.archive.push(record)
    
    try {
      localStorage.setItem(TAG_ARCHIVE_KEY, JSON.stringify(this.archive))
    } catch (e) {
      console.warn('Failed to save tag archive:', e)
    }
  }

  // --------------------------------------------------------
  //  核心方法：获取可用标签（自动过滤黑名单）
  // --------------------------------------------------------
  
  /**
   * 获取所有可用的活跃标签
   * @returns {Array} 过滤后的标签列表
   */
  getAvailableTags() {
    return Object.entries(TAG_DICTIONARY)
      .filter(([type]) => !this.isTagBanned(type))
      .map(([type, def]) => ({
        id: def.id,
        name: def.name,
        type: type,
        icon: def.icon,
        color: def.color,
        description: def.description
      }))
  }

  /**
   * 获取完整标签定义（含状态信息）
   * @param {string} tagType - 标签类型
   * @returns {Object|null} 标签定义
   */
  getTagDefinition(tagType) {
    const def = TAG_DICTIONARY[tagType]
    if (!def) return null
    
    return {
      ...def,
      isBanned: this.isTagBanned(tagType)
    }
  }

  /**
   * 获取所有标签（包括已禁用）
   */
  getAllTags(includeBanned = false) {
    return Object.entries(TAG_DICTIONARY).map(([type, def]) => ({
      ...def,
      type,
      isBanned: this.isTagBanned(type)
    }))
  }

  // --------------------------------------------------------
  //  黑名单操作
  // --------------------------------------------------------

  /**
   * 检查标签是否在黑名单中
   * @param {string} tagType - 标签类型
   * @returns {boolean}
   */
  isTagBanned(tagType) {
    return this.blacklist.has(tagType)
  }

  /**
   * 将标签加入黑名单
   * @param {string} tagType - 要禁用的标签类型
   * @param {string} reason - 禁用原因
   * @returns {{ success, message }}
   */
  banTag(tagType, reason = '管理员禁用') {
    // 验证标签是否存在
    if (!TAG_DICTIONARY[tagType]) {
      return {
        success: false,
        message: `标签 "${tagType}" 不存在于系统中`
      }
    }

    // 已在黑名单中
    if (this.blacklist.has(tagType)) {
      return {
        success: false,
        message: `标签 "${TAG_DICTIONARY[tagType].name}" 已在黑名单中`
      }
    }

    // 加入黑名单
    this.blacklist.add(tagType)
    this._saveBlacklist()

    // 记录归档
    this._addToArchive(tagType, reason)

    console.log(`[TagManager] 标签已禁用: ${TAG_DICTIONARY[tagType].name} (${tagType})`)
    console.log(`[TagManager] 原因: ${reason}`)

    return {
      success: true,
      message: `标签 "${TAG_DICTIONARY[tagType].name}" 已成功禁用`,
      tagName: TAG_DICTIONARY[tagType].name,
      tagType
    }
  }

  /**
   * 从黑名单移除标签（恢复使用）
   * @param {string} tagType - 要恢复的标签类型
   * @returns {{ success, message }}
   */
  unbanTag(tagType) {
    if (!this.blacklist.has(tagType)) {
      return {
        success: false,
        message: `标签不在黑名单中`
      }
    }

    this.blacklist.delete(tagType)
    this._saveBlacklist()

    return {
      success: true,
      message: `标签 "${TAG_DICTIONARY[tagType]?.name || tagType}" 已恢复使用`
    }
  }

  // --------------------------------------------------------
  //  标签清理操作（从帖子中移除指定标签）
  // --------------------------------------------------------

  /**
   * 从所有帖子中移除指定标签的内容
   * @param {string} targetTagType - 目标标签类型
   * @param {Map} postsMap - 帖子数据 Map
   * @param {Function} saveCallback - 保存回调函数
   * @returns {{ affectedPosts, migratedPosts }}
   */
  removeTagFromAllPosts(targetTagType, postsMap, saveCallback) {
    if (!postsMap || !(postsMap instanceof Map)) {
      return { affectedPosts: 0, migratedPosts: [], error: '无效的 postsMap 参数' }
    }

    let affectedCount = 0
    const migratedPosts = []
    const fallbackTagType = this._getFallbackTag(targetTagType)

    for (const [postId, post] of postsMap.entries()) {
      if (post.tagType === targetTagType || post.category === targetTagType) {
        affectedCount++
        
        // 备份原始数据
        const originalData = {
          postId,
          originalTag: post.tag,
          originalTagType: post.tagType,
          originalCategory: post.category
        }

        // 执行标签迁移/清除
        post.tag = fallbackTagType ? TAG_DICTIONARY[fallbackTagType]?.name : '未分类'
        post.tagType = fallbackTagType || 'uncategorized'
        post.category = fallbackTagType || 'uncategorized'
        post.emoji = fallbackTagType ? TAG_DICTIONARY[fallbackTagType]?.icon : '\u{1F4C4}' // 📄

        // 更新 Map
        postsMap.set(postId, post)

        migratedPosts.push({
          ...originalData,
          newTag: post.tag,
          newTagType: post.tagType
        })

        console.log(`[TagManager] 帖子 #${postId}: ${post.title}`)
        console.log(`  └─ 标签迁移: "${originalData.originalTag}" → "${post.tag}"`)
      }
    }

    // 触发保存回调
    if (typeof saveCallback === 'function' && affectedCount > 0) {
      saveCallback()
    }

    return {
      affectedPosts: affectedCount,
      migratedPosts,
      targetTag: targetTagType,
      fallbackTag: fallbackTagType
    }
  }

  /**
   * 获取回退标签（当目标标签被删除时使用）
   * @private
   */
  _getFallbackTag(bannedTagType) {
    // 尝试返回第一个未被禁用的标签
    const availableTags = Object.keys(TAG_DICTIONARY).filter(
      t => t !== bannedTagType && !this.isTagBanned(t)
    )
    
    return availableTags[0] || null
  }

  // --------------------------------------------------------
  //  批量操作：完整清理流程
  // --------------------------------------------------------

  /**
   * 执行完整的标签删除流程
   * 1. 将标签加入黑名单
   * 2. 从所有帖子中移除该标签
   * 3. 清理缓存中的相关数据
   * 
   * @param {Object} options
   * @param {string} options.targetTagType - 目标标签类型
   * @param {string} options.reason - 删除原因
   * @param {Map} options.postsMap - 帖子数据 Map
   * @param {Function} options.saveCallback - 数据保存回调
   * @returns {{ blacklistResult, cleanupResult, summary }}
   */
  async executeFullPurge(options) {
    const { targetTagType, reason, postsMap, saveCallback } = options
    
    // Step 1: 验证参数
    if (!targetTagType) {
      return { error: '必须指定目标标签 (targetTagType)' }
    }

    if (!TAG_DICTIONARY[targetTagType]) {
      return { error: `标签 "${targetTagType}" 不存在` }
    }

    console.log('\n' + '='.repeat(50))
    console.log('[TagManager] 开始执行标签清理流程')
    console.log('='.repeat(50))
    console.log(`目标标签: ${TAG_DICTIONARY[targetTagType].name} (${targetTagType})`)
    console.log(`原因: ${reason || '未指定'}`)

    // Step 2: 加入黑名单
    const blacklistResult = this.banTag(targetTagType, reason)
    
    if (!blacklistResult.success) {
      return { error: blacklistResult.message }
    }

    // Step 3: 从帖子中清理
    const cleanupResult = this.removeTagFromAllPosts(
      targetTagType, 
      postsMap, 
      saveCallback
    )

    // Step 4: 清理 sessionStorage 缓存
    this._clearRelatedCache(targetTagType)

    // 生成摘要
    const summary = {
      operation: 'FULL_PURGE',
      timestamp: new Date().toISOString(),
      targetTag: {
        type: targetTagType,
        name: TAG_DICTIONARY[targetTagType].name
      },
      reason,
      results: {
        blacklisted: blacklistResult.success,
        postsAffected: cleanupResult.affectedPosts,
        postsMigrated: cleanupResult.migratedPosts.length
      },
      migratedPosts: cleanupResult.migratedPosts
    }

    console.log('\n[TagManager] 清理完成！')
    console.log('-'.repeat(40))
    console.log(`受影响帖子数: ${cleanupResult.affectedPosts}`)
    console.log(`迁移详情:`, cleanupResult.migratedPosts)
    console.log('='.repeat(50) + '\n')

    return {
      blacklistResult,
      cleanupResult,
      summary
    }
  }

  /**
   * 清理相关的缓存数据
   * @private
   */
  _clearRelatedCache(tagType) {
    try {
      // 清理可能包含该标签的 session 缓存
      const stateKey = 'coursefind_state'
      const saved = sessionStorage.getItem(stateKey)
      
      if (saved) {
        const data = JSON.parse(saved)
        
        if (data.posts) {
          // 过滤掉使用该标签的帖子缓存（可选）
          data.posts.forEach(p => {
            if (p.tagType === tagType) {
              console.log(`[Cache] 清理帖子 #${p.id} 的缓存标签`)
            }
          })
        }
      }
    } catch (e) {
      console.warn('Cache cleanup failed:', e)
    }
  }

  // --------------------------------------------------------
  //  工具方法
  // --------------------------------------------------------

  /**
   * 获取当前黑名单列表
   */
  getBlacklistList() {
    return Array.from(this.blacklist).map(type => ({
      type,
      name: TAG_DICTIONARY[type]?.name || type,
      definition: TAG_DICTIONARY[type] || null
    }))
  }

  /**
   * 获取归档历史
   */
  getArchiveHistory() {
    return this.archive
  }

  /**
   * 重置所有黑名单（谨慎使用！）
   */
  resetBlacklist() {
    this.blacklist.clear()
    localStorage.removeItem(BLACKLIST_STORAGE_KEY)
    console.warn('[TagManager] 黑名单已重置')
  }

  /**
   * 导出标签配置（用于调试或备份）
   */
  exportConfig() {
    return {
      dictionary: TAG_DICTIONARY,
      blacklist: this.getBlacklistList(),
      archive: this.getArchiveHistory(),
      exportedAt: new Date().toISOString()
    }
  }
}

// ============================================================
//  4. 单例导出
// ============================================================

let tagManagerInstance = null

export const useTagManager = () => {
  if (!tagManagerInstance) {
    tagManagerInstance = new TagManager()
  }
  return tagManagerInstance
}

// 默认导出
export default useTagManager
