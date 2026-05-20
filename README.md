# 觅课 (CourseFind)

一款面向高校学生的移动端课程推荐应用，解决选课信息不对称、课程评价分散等问题。

## 功能特性

- **首页推荐** - 个性化课程推荐、热门帖子
- **讨论区** - 课程求助、经验分享、发帖互动
- **课程详情** - 教师信息、评分分布、学生评价
- **课表管理** - 周视图展示（仅普通用户）
- **个人中心** - 信息管理、收藏、历史、消息
- **管理员功能** - 帖子管理、权限控制

## 技术栈

**前端**: Vue 3 + Vite 5 + Vue Router 4 + Vant 4 + SCSS

**后端**: Node.js + Express + MySQL + JWT + bcryptjs

## 快速启动

```bash
# 1. 安装依赖
npm install

# 2. 创建数据库
# 登录 MySQL 执行: CREATE DATABASE coursefind;

# 3. 配置数据库连接（修改 server/index.js 中的 DB_CONFIG）

# 4. 启动开发服务器（同时运行前后端）
npm run dev:all
```

## 目录结构

```
CourseFind/
├── src/                    # 前端源码
│   ├── views/              # 页面组件 (16个)
│   ├── components/          # 公共组件
│   ├── composables/         # 状态管理
│   ├── services/           # API 服务
│   └── router/             # 路由配置
├── server/                 # 后端源码
└── database/              # 数据库脚本
```

## 接口说明

| 端点 | 说明 |
|------|------|
| `POST /api/auth/register` | 用户注册 |
| `POST /api/auth/login` | 用户登录 |
| `PUT /api/auth/profile` | 更新资料 |
| `GET /api/posts` | 帖子列表 |
| `POST /api/posts/:id/toggle-like` | 点赞 |
| `DELETE /api/posts/:id` | 删除帖子(管理员) |

## License

MIT
