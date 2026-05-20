# 标签删除工具 - 使用指南

## 概述

此工具用于安全地删除系统中的指定标签，确保：
1. 所有现有帖子的该标签被移除或迁移
2. 标签从标签库中永久删除（加入黑名单）
3. 未来无法再次选择或自动生成该标签

## 文件结构

```
src/
├── composables/
│   ├── useTagManager.js    # 核心标签管理器
│   └── usePostStore.js     # 已集成标签黑名单
├── views/
│   ├── Publish.vue          # 发布页（已接入标签管理器）
│   └── Forum.vue            # 讨论区（已接入标签管理器）
└── scripts/
    └── removeTag.mjs        # 可执行清理脚本
```

## 快速使用

### 方法一：浏览器控制台运行（推荐）

1. 打开应用页面 `http://localhost:3000`
2. 按 `F12` 打开开发者工具
3. 切换到 Console 标签
4. 粘贴以下代码：

```javascript
// 加载脚本
import('/src/scripts/removeTag.mjs').then(module => {
  module.default()
})
```

或者直接调用已挂载的全局函数：

```javascript
// 修改配置
__courseFind_tagRemover.config.targetTagType = 'help'  // 目标标签
__courseFind_tagRemover.config.reason = '合并到经验分享分类'  // 原因

// 执行删除
await __courseFind_tagRemover.run()
```

### 方法二：在代码中调用

```javascript
import { usePostStore } from '@/composables/usePostStore'

const { removeTag } = usePostStore()

// 删除 "课程求助" 标签
const result = await removeTag('help', '系统优化调整')
console.log(result)
```

### 方法三：手动操作黑名单

```javascript
import { useTagManager } from '@/composables/useTagManager'

const manager = useTagManager()

// 将标签加入黑名单
manager.banTag('help', '管理员禁用')

// 查看当前黑名单
console.log(manager.getBlacklistList())

// 从黑名单移除（恢复）
manager.unbanTag('help')

// 获取可用标签（自动过滤黑名单）
console.log(manager.getAvailableTags())
```

## 支持的标签类型

| tagType | 名称 | 图标 | 说明 |
|---------|------|------|------|
| `help` | 课程求助 | 🚨 | 遇到课程问题 |
| `share` | 经验分享 | 💡 | 分享学习心得 |
| `consult` | 选课咨询 | 🤔 | 选课建议 |
| `exam` | 考试相关 | 📝 | 备考资料 |

## 执行流程

```
┌─────────────────┐
│  1. 参数配置     │ ← 指定目标标签 + 删除原因
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  2. 安全确认     │ ← 手动输入 CONFIRM 或设置 autoConfirm
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  3. 加入黑名单   │ → localStorage 持久化
│  4. 记录审计日志 │ → localStorage 归档
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  5. 遍历帖子     │ ← 检索所有使用该标签的帖子
│  6. 标签迁移     │ → 迁移到默认/回退标签
│  7. 更新缓存     │ → 同步到 sessionStorage
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  8. 生成报告     │ ← 显示受影响帖子数量和迁移详情
│  9. 自动刷新     │ ← 页面重载以显示更改
└─────────────────┘
```

## 配置参数说明

```javascript
const CONFIG = {
  targetTagType: 'help',      // 必填：目标标签类型
  reason: '...',               // 可选：删除原因（审计用）
  autoConfirm: false,          // 可选：跳过确认提示
  fallbackTag: null,           // 可选：回退标签（null=自动选择）
  verbose: true,               // 可选：输出详细日志
  autoRefresh: true            // 可选：完成后刷新页面
}
```

## 数据持久化位置

| 数据 | 存储位置 | 用途 |
|------|----------|------|
| 黑名单 | `localStorage.coursefind_tag_blacklist` | 存储被禁用的标签列表 |
| 审计日志 | `localStorage.coursefind_tag_archive` | 记录所有删除操作的详细信息 |
| 应用状态 | `sessionStorage.coursefind_state` | 当前帖子数据（含更新后的标签） |

## API 参考

### useTagManager()

#### 方法

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `banTag(type, reason)` | 标签类型, 原因 | `{ success, message }` | 加入黑名单 |
| `unbanTag(type)` | 标签类型 | `{ success, message }` | 移出黑名单 |
| `isTagBanned(type)` | 标签类型 | `boolean` | 检查是否被禁用 |
| `getAvailableTags()` | 无 | `Array` | 获取可用标签列表 |
| `getAllTags(includeBanned)` | 是否包含已禁用 | `Array` | 获取所有标签 |
| `removeTagFromAllPosts(type, map, callback)` | 标签类型, 帖子Map, 保存回调 | `{ affectedPosts, migratedPosts }` | 从帖子中移除标签 |
| `executeFullPurge(options)` | 配置对象 | `{ blacklistResult, cleanupResult, summary }` | 执行完整清理流程 |
| `getBlacklistList()` | 无 | `Array` | 获取黑名单详情 |
| `resetBlacklist()` | 无 | void | 重置所有黑名单（危险） |

### usePostStore() (新增)

| 方法 | 说明 |
|------|------|
| `removeTag(tagType, reason)` | 一键执行标签删除完整流程 |
| `getAvailableTags()` | 获取可用标签（代理到 TagManager） |
| `isTagBanned(tagType)` | 检查标签状态（代理到 TagManager） |
| `tagManager` | 直接访问 TagManager 实例 |

## 示例场景

### 场景1：删除"考试相关"标签，迁移到"课程求助"

```javascript
const { removeTag } = usePostStore()
const result = await removeTag(
  'exam',
  '考试相关内容合并到课程求助分类'
)

console.log(`成功！影响 ${result.results.postsAffected} 个帖子`)
```

### 场景2：批量禁用多个标签

```javascript
import { useTagManager } from '@/composables/useTagManager'
const manager = useTagManager()

const tagsToRemove = ['exam', 'consult']

for (const tag of tagsToRemove) {
  const result = manager.banTag(tag, '批量清理')
  console.log(result.message)
}
```

### 场景3：查看删除历史

```javascript
const manager = useTagManager()
const history = manager.getArchiveHistory()

history.forEach(record => {
  console.log(`${record.name} - ${record.bannedAt} - ${record.bannedReason}`)
})
```

## 注意事项

1. **不可逆操作**：删除标签会立即影响所有用户界面
2. **数据备份**：重要操作前建议导出当前状态
3. **并发控制**：脚本内置防抖机制，避免重复操作
4. **缓存一致性**：操作后会自动清理 sessionStorage 缓存
5. **浏览器兼容**：需要支持 localStorage/sessionStorage 的现代浏览器

## 故障排查

### 问题：标签删除后仍出现在发布页面

**原因**：可能使用了旧版本地缓存

**解决**：
```javascript
localStorage.removeItem('coursefind_state')
location.reload()
```

### 问题：部分帖子未迁移

**原因**：帖子数据可能存储在其他位置

**解决**：
```javascript
// 检查 sessionStorage 中的原始数据
JSON.parse(sessionStorage.getItem('coursefind_state'))
```

### 问题：误删了标签需要恢复

**解决**：
```javascript
const manager = useTagManager()
manager.unbanTag('help')  // 从黑名单移除
// 然后手动恢复受影响帖子的标签
```
