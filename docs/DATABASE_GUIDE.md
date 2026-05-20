# CourseFind 数据库集成指南

## 架构总览

```
┌─────────────────────────────────────────────────────────────────┐
│                        完整数据流                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  前端 (Vue3 + Vite)          后端 (Express + mysql2)    MySQL   │
│  ┌──────────────┐           ┌──────────────┐         ┌────────┐ │
│  │ usePostStore │ ───API──→ │ server/index │ ───SQL──→ │ course │ │
│  │ (reactive)   │           │ .js          │         │ find DB │ │
│  └──────┬───────┘           └──────┬───────┘         └────────┘ │
│         │                          │                            │
│         │ v-model:isLiked          │ 事务:                      │
│         │ @change → syncLikeState  │ 1. INSERT/DELETE like_record│
│         ↓                          │ 2. UPDATE evaluation.likes   │
│  LikeButton.vue                   │ 3. COMMIT                    │
│  (纯展示组件)                      ↓                            │
│                              返回 { liked, count }             │
│                                                                 │
│  数据持久化路径:                                               │
│  用户点击 ❤️ → API → MySQL → 永久存储 ✓                       │
│  刷新页面 → API → MySQL → 恢复状态 ✓                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## 快速开始（3 步）

### 步骤 1：初始化数据库

确保 **MySQL 已启动**，然后执行初始化脚本：

```bash
# 方式 A：命令行执行
mysql -u root -p123456 < database/init.sql

# 方式 B：MySQL Workbench / Navicat 中打开并执行 database/init.sql 文件
```

执行成功后会输出：
```
✅ CourseFind 数据库初始化完成!
📊 共创建 8 张表
```

### 步骤 2：启动后端服务

```bash
# 终端 1：启动后端 API (端口 3001)
npm run server
```

看到以下输出说明后端已就绪：
```
╔════════════════════════════════════════╗
║     🚀 CourseFind API Server           ║
║     Port: 3001                          ║
║     Database: MySQL (coursefind)         ║
╚════════════════════════════════════════╝

✅ 数据库连接成功: coursefind
```

### 步骤 3：启动前端开发服务器

```bash
# 终端 2：启动前端 Vite 开发服务器 (端口 3000)
npm run dev
```

打开浏览器访问 `http://localhost:3000`

## 一键启动（推荐）

如果安装了 `concurrently`：
```bash
npm run dev:all
```

这会同时启动前端和后端。

---

## 数据库表结构（8 张表）

| 表名 | 说明 | 核心字段 |
|------|------|----------|
| **user** | 用户表 | user_id, username, nickname, college |
| **course** | 课程表 | course_id, course_name, teacher, credit |
| **evaluation** | 帖子(评价)表 | eval_id, user_id, course_id, like_count, comment_count, tag_type |
| **comment** | 评论表 | comment_id, user_id, target_type, target_id, content, like_count |
| **like_record** | 🔑 点赞记录表 | user_id, target_type, target_id (**唯一索引防重复**) |
| **schedule_item** | 课表项表 | item_id, user_id, course_id, weekday, location |
| **follow** | 关注表 | follower_id, followee_id |
| **audit_log** | 审核日志表 | admin_id, target_type, action |

### 关键设计：点赞持久化

```
like_record 表结构：
+---------+---------+-------------+-----------+------------+
| like_id | user_id | target_type | target_id | created_at |
+---------+---------+-------------+-----------+------------+
|       1 |       1 |           1 |         3 | 2026-05-16 | ← 用户1点赞帖子3
|       2 |       1 |           2 |       102 | 2026-05-16 | ← 用户1点赞评论102
+---------+---------+-------------+-----------+------------+

唯一索引: uk_user_target(user_id, target_type, target_id)
→ 防止同一用户重复点赞同一目标！
```

---

## API 接口列表

### 帖子相关

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/posts?tab=recommend` | 获取帖子列表 |
| GET | `/api/posts/:id` | 获取帖子详情（自动 +view_count） |
| POST | `/api/posts/:id/toggle-like` | **切换点赞（核心！）** |

### 评论相关

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/posts/:id/comments` | 获取评论列表（含用户点赞状态） |
| POST | `/api/posts/:id/comments` | 发表评论（触发器更新计数） |
| POST | `/api/comments/:id/toggle-like` | 切换评论点赞 |

### 其他

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/courses` | 获取课程列表 |
| GET | `/api/schedule` | 获取课表 |
| GET | `/api/user/likes` | 获取当前用户所有点赞记录 |
| GET | `/api/health` | 健康检查 |

### 切换点赞响应格式

```json
// POST /api/posts/:id/toggle-like
{
  "success": true,
  "data": {
    "liked": true,      // 当前是否已点赞
    "count": 9,        // 最新点赞数
    "postId": 1        // 目标帖子ID
  }
}
```

---

## 点赞数据完整流程

### 正常流程（数据库连接正常）
```
1. 用户点击 ❤️
   ↓
2. Home.vue syncLikeState(post, event)
   ↓
3. post.isLiked = event.liked     (v-model 已同步)
   post.likes = event.count
   ↓
4. persist() → 不再是 localStorage!
   ↓
5. usePostStore.togglePostLike(id)
   ↓
6. fetch('POST /api/posts/:id/toggle_like')
   ↓
7. 后端 Express 接收请求
   ↓
8. BEGIN TRANSACTION
   ├─ SELECT ... FROM like_record (检查是否已点赞)
   ├─ IF 已存在:
   │   DELETE FROM like_record (删除记录)
   │   UPDATE evaluation SET likes = likes - 1 (减少计数)
   ├─ ELSE:
   │   INSERT INTO like_record (新增记录 - 唯一索引保证不重复!)
   │   UPDATE evaluation SET likes = likes + 1 (增加计数)
   └─ COMMIT (事务提交 - 数据永久写入磁盘!)

9. 返回 { liked: true, count: 9 }
   ↓
10. 前端更新 UI ✅
```

### 降级流程（数据库不可用）
```
1. API 请求失败 (网络错误/后端未启动)
   ↓
2. catch 块捕获错误
   ↓
3. 本地切换状态（乐观更新）
   ↓
4. console.warn('[Store] ⚠️ 使用离线模式')
   ↓
5. UI 更新，但刷新后丢失 ⚠️
   （提示用户检查数据库连接）
```

---

## 环境变量配置

创建 `.env` 文件（可选）：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=123456
DB_NAME=coursefind
PORT=3001
```

---

## 故障排查

### 问题：启动后端报 "ECONNREFUSED"

**原因**：MySQL 未启动或连接参数错误  
**解决**：
1. 确保 MySQL 服务正在运行
2. 执行 `mysql -u root -p123456 -e "SELECT 1"` 验证连接
3. 检查 `.env` 中的数据库配置

### 问题：前端显示 "离线模式"

**原因**：后端未启动或 API 代理失败  
**解决**：
1. 确认终端 1 的后端进程在运行 (`npm run server`)
2. 浏览器访问 `http://localhost:3001/api/health` 检查后端
3. 检查 Vite 配置中的 proxy 设置

### 问题：点赞后刷新丢失

**原因**：后端事务失败或 like_record 写入失败  
**解决**：
1. 检查后端控制台日志 `[API] 👍 toggle`
2. 在 MySQL 中执行: `SELECT * FROM like_record;` 查看是否有记录
3. 检查外键约束是否正确建立

### 重置所有数据

```javascript
// 浏览器控制台执行
window.__store.reset()
```

或在 MySQL 中重新执行 init.sql。
