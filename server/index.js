/**
 * ============================================================
 *  CourseFind 后端 API 服务
 *  端口: 3001
 *  数据库: MySQL (coursefind)
 *  
 *  核心功能：
 *  - 帖子 CRUD（评价表）
 *  - 点赞/取消点赞（持久化到 like_record 表）
 *  - 评论 CRUD
 *  - 用户认证（注册/登录/JWT鉴权）
 * ============================================================
 */

const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ============================================================
//  配置
// ============================================================
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'coursefind_jwt_secret_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const BCRYPT_ROUNDS = 10;

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456',
  database: process.env.DB_NAME || 'coursefind',
  charset: 'utf8mb4',
  timezone: '+08:00'
};

// 创建应用
const app = express();
app.use(cors());
app.use(express.json());

// ============================================================
//  数据库连接池
// ============================================================
const pool = mysql.createPool({
  ...DB_CONFIG,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// 测试数据库连接
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('✅ 数据库连接成功:', DB_CONFIG.database);
    conn.release();
  } catch (err) {
    console.error('❌ 数据库连接失败:', err.message);
    console.log('   请确保 MySQL 已启动，且已执行 database/init.sql 初始化脚本');
  }
}

// ============================================================
//  中间件：JWT 鉴权（提取 userId，不强制登录）
// ============================================================
app.use((req, res, next) => {
  const authHeader = req.headers['authorization']
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.slice(7)
      const payload = jwt.verify(token, JWT_SECRET)
      req.userId = payload.userId
      req.userRole = payload.role
    } catch (e) {
      // token 无效或过期，保持未登录状态
      req.userId = null
      req.userRole = null
    }
  } else {
    // 兼容旧版 x-user-id header（开发调试用）
    if (req.headers['x-user-id']) {
      req.userId = parseInt(req.headers['x-user-id'])
    } else {
      req.userId = null
    }
    req.userRole = null
  }
  next()
})

/** 要求必须登录的中间件 */
function requireAuth(req, res, next) {
  if (!req.userId) {
    return res.status(401).json({ success: false, error: '请先登录' })
  }
  next()
}

// ============================================================
//  API 路由
// ============================================================

/**
 * GET /api/health
 * 健康检查
 */
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT 1 AS ok');
    res.json({ status: 'ok', db: true, time: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ status: 'error', db: false, message: e.message });
  }
});

// ----------------------------------------------------------
// 认证相关接口（注册 / 登录 / 获取用户信息）
// ----------------------------------------------------------

/**
 * POST /api/auth/register
 * 用户注册
 * Body: { username, password, nickname, college?, major?, grade? }
 */
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, nickname, college, major, grade } = req.body

    // 校验必填字段
    if (!username || !username.trim()) {
      return res.status(400).json({ success: false, error: '请输入学号/手机号' })
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, error: '密码至少需要6位' })
    }
    if (!nickname || !nickname.trim()) {
      return res.status(400).json({ success: false, error: '请输入昵称' })
    }

    // 检查用户名是否已存在
    const [existing] = await pool.execute(
      'SELECT user_id FROM user WHERE username = ? LIMIT 1',
      [username.trim()]
    )
    if (existing.length > 0) {
      return res.status(409).json({ success: false, error: '该账号已被注册' })
    }

    // 生成密码哈希
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

    // 插入新用户（先用临时 UID，生成真实 UID 后再更新）
    const tempUid = `CF-${Date.now()}`
    const [result] = await pool.execute(
      `INSERT INTO user (uid, username, password_hash, nickname, college, major, grade, status, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'user')`,
      [tempUid, username.trim(), passwordHash, nickname.trim(), college || null, major || null, grade || null]
    )

    // 生成真实 UID：CF-2026 + 四位序号
    const uid = `CF-2026${String(result.insertId).padStart(4, '0')}`
    await pool.execute('UPDATE user SET uid = ? WHERE user_id = ?', [uid, result.insertId])

    // 生成 JWT token
    const userId = result.insertId
    const token = jwt.sign(
      { userId, role: 'user', username: username.trim() },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    const user = {
      userId,
      uid,
      username: username.trim(),
      nickname: nickname.trim(),
      college: college || '',
      major: major || '',
      grade: grade || '',
      role: 'user',
      avatarUrl: null
    }

    console.log(`[AUTH] ✅ 新用户注册: ${nickname.trim()} (${uid})`)
    res.json({ success: true, data: { token, user } })

  } catch (e) {
    console.error('[POST /api/auth/register] error:', e)
    res.status(500).json({ success: false, error: '注册失败，请稍后重试' })
  }
})

/**
 * POST /api/auth/login
 * 用户登录
 * Body: { username, password }
 */
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({ success: false, error: '请输入账号和密码' })
    }

    // 查找用户
    const [rows] = await pool.execute(
      `SELECT user_id, uid, username, password_hash, nickname, avatar_url,
              college, major, grade, role, status
       FROM user WHERE username = ? LIMIT 1`,
      [username.trim()]
    )

    if (rows.length === 0) {
      return res.status(401).json({ success: false, error: '账号或密码错误' })
    }

    const user = rows[0]

    // 检查用户状态
    if (user.status !== 1) {
      return res.status(403).json({ success: false, error: '账号已被封禁，请联系管理员' })
    }

    // 验证密码
    const isMatch = await bcrypt.compare(password, user.password_hash)
    if (!isMatch) {
      return res.status(401).json({ success: false, error: '账号或密码错误' })
    }

    // 生成 JWT token
    const token = jwt.sign(
      { userId: user.user_id, role: user.role, username: user.username },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    const userInfo = {
      userId: user.user_id,
      uid: user.uid,
      username: user.username,
      nickname: user.nickname,
      college: user.college || '',
      major: user.major || '',
      grade: user.grade || '',
      role: user.role,
      avatarUrl: user.avatar_url
    }

    console.log(`[AUTH] 🔑 用户登录: ${user.nickname} (${user.uid}) role=${user.role}`)
    res.json({ success: true, data: { token, user: userInfo } })

  } catch (e) {
    console.error('[POST /api/auth/login] error:', e)
    res.status(500).json({ success: false, error: '登录失败，请稍后重试' })
  }
})

/**
 * GET /api/auth/profile
 * 获取当前登录用户信息（需要 JWT 认证）
 */
app.get('/api/auth/profile', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT user_id, uid, username, nickname, avatar_url, college, major, grade, role, status
       FROM user WHERE user_id = ? LIMIT 1`,
      [req.userId]
    )

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: '用户不存在' })
    }

    const u = rows[0]
    res.json({
      success: true,
      data: {
        userId: u.user_id,
        uid: u.uid,
        username: u.username,
        nickname: u.nickname,
        college: u.college || '',
        major: u.major || '',
        grade: u.grade || '',
        role: u.role,
        avatarUrl: u.avatar_url
      }
    })
  } catch (e) {
    console.error('[GET /api/auth/profile] error:', e)
    res.status(500).json({ success: false, error: '获取用户信息失败' })
  }
})

/**
 * PUT /api/auth/profile
 * 更新当前登录用户资料
 * Body: { nickname?, phone?, bio?, avatar?, college?, major?, grade? }
 */
app.put('/api/auth/profile', requireAuth, async (req, res) => {
  try {
    const userId = req.userId;
    const { nickname, phone, bio, avatar, college, major, grade } = req.body;

    // 手机号格式校验
    if (phone !== undefined && phone !== '') {
      const phoneRegex = /^1[3-9]\d{9}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({ success: false, error: '手机号格式不正确' });
      }
    }

    // 构建更新字段
    const updates = [];
    const values = [];
    if (nickname !== undefined) { updates.push('nickname = ?'); values.push(nickname); }
    if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }
    if (bio !== undefined) { updates.push('bio = ?'); values.push(bio); }
    if (avatar !== undefined) { updates.push('avatar_url = ?'); values.push(avatar); }
    if (college !== undefined) { updates.push('college = ?'); values.push(college); }
    if (major !== undefined) { updates.push('major = ?'); values.push(major); }
    if (grade !== undefined) { updates.push('grade = ?'); values.push(grade); }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: '没有需要更新的字段' });
    }

    values.push(userId);
    await pool.execute(
      `UPDATE user SET ${updates.join(', ')} WHERE user_id = ?`,
      values
    );

    // 返回更新后的用户信息
    const [rows] = await pool.execute(
      `SELECT user_id, uid, username, nickname, phone, bio, avatar_url, college, major, grade, role
       FROM user WHERE user_id = ? LIMIT 1`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: '用户不存在' });
    }

    const u = rows[0];
    console.log(`[AUTH] ✅ 用户资料已更新: user#${userId}`);

    res.json({
      success: true,
      data: {
        userId: u.user_id,
        uid: u.uid,
        username: u.username,
        nickname: u.nickname,
        phone: u.phone,
        bio: u.bio,
        avatar: u.avatar_url,
        college: u.college || '',
        major: u.major || '',
        grade: u.grade || '',
        role: u.role
      }
    });
  } catch (e) {
    console.error('[PUT /api/auth/profile] error:', e);
    res.status(500).json({ success: false, error: '更新失败，请稍后重试' });
  }
});

/**
 * GET /api/auth/stats
 * 获取当前用户的统计数据（发帖数、获赞数、关注/粉丝数）
 */
app.get('/api/auth/stats', requireAuth, async (req, res) => {
  try {
    const userId = req.userId

    // 并行查询各项统计
    const [[posts], [likes], [following], [followers]] = await Promise.all([
      pool.execute('SELECT COUNT(*) AS count FROM evaluation WHERE user_id = ? AND status = 1', [userId]),
      pool.execute(
        `SELECT COALESCE(SUM(e.like_count), 0) AS count
         FROM evaluation e WHERE e.user_id = ? AND e.status = 1`,
        [userId]
      ),
      pool.execute('SELECT COUNT(*) AS count FROM follow WHERE follower_id = ?', [userId]),
      pool.execute('SELECT COUNT(*) AS count FROM follow WHERE followee_id = ?', [userId])
    ])

    res.json({
      success: true,
      data: {
        posts: posts[0]?.count || 0,
        likes: likes[0]?.count || 0,
        following: following[0]?.count || 0,
        followers: followers[0]?.count || 0
      }
    })
  } catch (e) {
    console.error('[GET /api/auth/stats] error:', e)
    res.status(500).json({ success: false, error: '获取统计数据失败' })
  }
})

// ----------------------------------------------------------
// 帖子（评价）相关接口
// ----------------------------------------------------------

/**
 * GET /api/posts
 * 获取帖子列表（支持分页、筛选、排序）
 */
app.get('/api/posts', async (req, res) => {
  try {
    const { tab, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE e.status = 1';
    let orderBy = 'ORDER BY e.created_at DESC';
    
    // 标签页筛选
    if (tab === 'hot') {
      orderBy = 'ORDER BY e.like_count DESC';
    } else if (tab === 'new') {
      orderBy = 'ORDER BY e.eval_id DESC';
    } else if (tab === 'help') {
      whereClause += " AND e.tag_type = 'help'";
    }
    
    const sql = `
      SELECT 
        e.eval_id AS id,
        e.content,
        LEFT(e.content, 80) AS excerpt,
        e.like_count AS likes,
        e.comment_count AS comments,
        e.view_count AS views,
        e.tag_type,
        e.emoji,
        e.star_rating,
        e.created_at,
        c.course_name AS course,
        u.nickname AS author,
        u.college,
        u.avatar_url AS avatar_color,
        CASE WHEN lr.like_id IS NOT NULL THEN TRUE ELSE FALSE END AS isLiked
      FROM evaluation e
      LEFT JOIN course c ON e.course_id = c.course_id
      LEFT JOIN user u ON e.user_id = u.user_id
      LEFT JOIN (
        SELECT like_id, target_id 
        FROM like_record 
        WHERE user_id = ? AND target_type = 1
      ) lr ON lr.target_id = e.eval_id
      ${whereClause}
      ${orderBy}
      LIMIT ? OFFSET ?
    `;
    
    // 🔧 使用 pool.query() 而非 pool.execute()，避免 mysql2 预编译语句
    // 在子查询 ? + LIMIT/OFFSET ? 组合时的参数绑定 bug (errno 1210)
    const [posts] = await pool.query(sql, [req.userId, parseInt(limit), offset]);
    
    // 计算相对时间
    posts.forEach(p => {
      p.time = getRelativeTime(p.created_at);
      p.author = p.author || '匿名用户';
      p.avatarColor = p.avatar_color || 'purple';
      delete p.avatar_color;
      
      // 🔑 MySQL CASE WHEN 返回 0/1，确保转为 boolean
      p.isLiked = !!p.isLiked;
      
      // 根据 tag_type 设置 tag 名称
      const tagMap = { help: '课程求助', share: '经验分享', consult: '选课咨询', exam: '考试相关' };
      p.tag = tagMap[p.tag_type] || p.tag_type;
      p.category = p.tag_type;
    });
    
    res.json({ success: true, data: posts });
  } catch (e) {
    console.error('[GET /api/posts] error:', e);
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * GET /api/posts/:id
 * 获取帖子详情
 */
app.get('/api/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // 更新浏览数
    await pool.execute(
      'UPDATE evaluation SET view_count = view_count + 1 WHERE eval_id = ?',
      [id]
    );
    
    const sql = `
      SELECT 
        e.eval_id AS id,
        e.content AS fullContent,
        LEFT(e.content, 80) AS excerpt,
        e.like_count AS likes,
        e.comment_count AS comments,
        e.view_count AS views,
        e.tag_type,
        e.emoji,
        e.star_rating,
        e.tags,
        e.images,
        c.course_id,
        c.course_name AS course,
        u.user_id,
        u.nickname AS author,
        u.college,
        u.avatar_url AS avatar_color,
        CASE WHEN lr.like_id IS NOT NULL THEN TRUE ELSE FALSE END AS isLiked
      FROM evaluation e
      LEFT JOIN course c ON e.course_id = c.course_id
      LEFT JOIN user u ON e.user_id = u.user_id
      LEFT JOIN (
        SELECT like_id, target_id 
        FROM like_record 
        WHERE user_id = ? AND target_type = 1
      ) lr ON lr.target_id = e.eval_id
      WHERE e.eval_id = ? AND e.status = 1
    `;
    
    // 🔧 使用 pool.query() 避免子查询 ? 的预编译 bug
    const [rows] = await pool.query(sql, [req.userId, id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: '帖子不存在' });
    }
    
    const post = rows[0];
    post.title = extractTitle(post.fullContent);
    post.time = getRelativeTime(post.created_at);
    post.avatarColor = post.avatar_color || 'purple';
    delete post.avatar_color;
    
    // 🔑 MySQL CASE WHEN 返回 0/1，确保转为 boolean
    post.isLiked = !!post.isLiked;
    
    const tagMap = { help: '课程求助', share: '经验分享', consult: '选课咨询', exam: '考试相关' };
    post.tag = tagMap[post.tag_type] || post.tag_type;
    
    res.json({ success: true, data: post });
  } catch (e) {
    console.error(`[GET /api/posts/${req.params.id}] error:`, e);
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * DELETE /api/posts/:id
 * 删除帖子（仅管理员）
 */
app.delete('/api/posts/:id', requireAuth, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);

    // 检查是否为管理员
    if (req.userRole !== 'admin') {
      return res.status(403).json({ success: false, error: '仅管理员可删除帖子' });
    }

    // 检查帖子是否存在
    const [existing] = await pool.execute(
      'SELECT eval_id FROM evaluation WHERE eval_id = ?',
      [postId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, error: '帖子不存在' });
    }

    // 软删除：将 status 设为 0
    await pool.execute(
      'UPDATE evaluation SET status = 0 WHERE eval_id = ?',
      [postId]
    );

    console.log(`[API] 🗑️ 管理员#${req.userId} 删除了帖子 #${postId}`);
    res.json({ success: true, message: '帖子已删除' });
  } catch (e) {
    console.error(`[DELETE /api/posts/${req.params.id}] error:`, e);
    res.status(500).json({ success: false, error: '删除失败，请稍后重试' });
  }
});

// ----------------------------------------------------------
// 点赞相关接口（核心：解决点赞不保持的 bug）
// ----------------------------------------------------------

/**
 * POST /api/posts/:id/toggle-like
 * 切换帖子点赞状态（原子操作 + 持久化到数据库）
 * 
 * 这是修复"点赞不保持"bug 的核心接口！
 * 数据库事务保证原子性：
 *   - like_record 表记录点赞关系（唯一索引防重复）
 *   - evaluation 表更新 like_count 计数器
 */
app.post('/api/posts/:id/toggle-like', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  
  try {
    await conn.beginTransaction();
    
    const postId = parseInt(req.params.id);
    const userId = req.userId;
    
    // 检查是否已点赞
    const [existing] = await conn.execute(
      `SELECT like_id FROM like_record 
       WHERE user_id = ? AND target_type = 1 AND target_id = ?`,
      [userId, postId]
    );
    
    let isLiked, newCount;
    
    if (existing.length > 0) {
      // 已点赞 → 取消点赞
      await conn.execute(
        'DELETE FROM like_record WHERE user_id = ? AND target_type = 1 AND target_id = ?',
        [userId, postId]
      );
      
      // 减少计数
      await conn.execute(
        'UPDATE evaluation SET like_count = GREATEST(0, like_count - 1) WHERE eval_id = ?',
        [postId]
      );
      
      isLiked = false;
    } else {
      // 未点赞 → 新增点赞
      await conn.execute(
        'INSERT INTO like_record (user_id, target_type, target_id) VALUES (?, 1, ?)',
        [userId, postId]
      );
      
      // 增加计数
      await conn.execute(
        'UPDATE evaluation SET like_count = like_count + 1 WHERE eval_id = ?',
        [postId]
      );
      
      isLiked = true;
    }
    
    // 获取最新计数
    const [result] = await conn.execute(
      'SELECT like_count FROM evaluation WHERE eval_id = ?',
      [postId]
    );
    
    newCount = result[0]?.like_count || 0;
    
    await conn.commit();
    
    console.log(`[API] 👍 #${postId} toggle → liked=${isLiked}, count=${newCount} (user#${userId})`);
    
    res.json({ 
      success: true, 
      data: { liked: isLiked, count: newCount, postId }
    });
    
  } catch (e) {
    await conn.rollback();
    console.error('[POST toggle-like] error:', e);
    res.status(500).json({ success: false, error: e.message });
  } finally {
    conn.release();
  }
});

/**
 * POST /api/comments/:id/toggle-like
 * 切换评论点赞状态
 */
app.post('/api/comments/:id/toggle-like', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  
  try {
    await conn.beginTransaction();
    
    const commentId = parseInt(req.params.id);
    const userId = req.userId;
    
    const [existing] = await conn.execute(
      `SELECT like_id FROM like_record 
       WHERE user_id = ? AND target_type = 2 AND target_id = ?`,
      [userId, commentId]
    );
    
    let isLiked, newCount;
    
    if (existing.length > 0) {
      await conn.execute(
        'DELETE FROM like_record WHERE user_id = ? AND target_type = 2 AND target_id = ?',
        [userId, commentId]
      );
      await conn.execute(
        'UPDATE comment SET like_count = GREATEST(0, like_count - 1) WHERE comment_id = ?',
        [commentId]
      );
      isLiked = false;
    } else {
      await conn.execute(
        'INSERT INTO like_record (user_id, target_type, target_id) VALUES (?, 2, ?)',
        [userId, commentId]
      );
      await conn.execute(
        'UPDATE comment SET like_count = like_count + 1 WHERE comment_id = ?',
        [commentId]
      );
      isLiked = true;
    }
    
    const [result] = await conn.execute(
      'SELECT like_count FROM comment WHERE comment_id = ?',
      [commentId]
    );
    newCount = result[0]?.like_count || 0;
    
    await conn.commit();
    
    res.json({ success: true, data: { liked: isLiked, count: newCount } });
    
  } catch (e) {
    await conn.rollback();
    res.status(500).json({ success: false, error: e.message });
  } finally {
    conn.release();
  }
});

// ----------------------------------------------------------
// 评论相关接口
// ----------------------------------------------------------

/**
 * GET /api/posts/:id/comments
 * 获取帖子的评论列表
 */
app.get('/api/posts/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;
    
    const sql = `
      SELECT 
        c.comment_id AS id,
        c.content,
        c.like_count AS likes,
        c.created_at,
        c.avatar_color,
        u.nickname AS author,
        CASE WHEN lr.like_id IS NOT NULL THEN TRUE ELSE FALSE END AS isLiked
      FROM comment c
      LEFT JOIN user u ON c.user_id = u.user_id
      LEFT JOIN (
        SELECT like_id, target_id 
        FROM like_record 
        WHERE user_id = ? AND target_type = 2
      ) lr ON lr.target_id = c.comment_id
      WHERE c.target_type = 1 AND c.target_id = ? AND c.status = 1
      ORDER BY c.created_at ASC
    `;
    
    const [comments] = await pool.execute(sql, [userId, id]);
    
    // 格式化时间
    comments.forEach(c => {
      c.time = getRelativeTime(c.created_at);
      c.avatarColor = c.avatar_color || 'purple';
      delete c.avatar_color;
      c.author = c.author || '我';
      // 🔑 MySQL CASE WHEN 返回 0/1，确保转为 boolean
      c.isLiked = !!c.isLiked;
    });
    
    res.json({ success: true, data: comments });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * POST /api/posts/:id/comments
 * 发表评论（触发器自动更新评论计数）
 */
app.post('/api/posts/:id/comments', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.userId;
    
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, error: '评论内容不能为空' });
    }
    
    // 插入评论
    const [result] = await pool.execute(
      `INSERT INTO comment (user_id, target_type, target_id, parent_id, content, avatar_color)
       VALUES (?, 1, ?, 0, ?, 'purple')`,
      [userId, id, content.trim()]
    );
    
    // 触发器会自动更新 evaluation.comment_count
    
    const newComment = {
      id: result.insertId,
      content: content.trim(),
      author: '我',
      avatarColor: 'purple',
      time: '刚刚',
      likes: 0,
      isLiked: false
    };
    
    console.log(`[API] 💬 #${id} new comment id=${result.insertId}`);
    
    res.json({ success: true, data: newComment });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ----------------------------------------------------------
// 课程相关接口
// ----------------------------------------------------------

/**
 * GET /api/courses
 * 获取课程列表
 */
app.get('/api/courses', async (req, res) => {
  try {
    const [courses] = await pool.execute(`
      SELECT 
        c.course_id AS id,
        c.course_name AS name,
        c.teacher,
        c.college,
        c.credit,
        c.hours,
        c.course_type,
        c.avg_rating,
        c.rating_count,
        c.semester,
        COUNT(e.eval_id) AS evalCount
      FROM course c
      LEFT JOIN evaluation e ON c.course_id = e.course_id
      GROUP BY c.course_id
      ORDER BY c.course_name
    `);
    
    res.json({ success: true, data: courses });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ----------------------------------------------------------
// 课表相关接口
// ----------------------------------------------------------

/**
 * GET /api/schedule
 * 获取当前用户的课表
 */
app.get('/api/schedule', requireAuth, async (req, res) => {
  try {
    const userId = req.userId;
    
    const [items] = await pool.execute(`
      SELECT 
        si.item_id AS id,
        COALESCE(c.course_name, si.custom_course_name) AS name,
        c.teacher,
        si.location,
        si.weekday,
        si.start_section,
        si.end_section,
        si.color
      FROM schedule_item si
      LEFT JOIN course c ON si.course_id = c.course_id
      WHERE si.user_id = ?
      ORDER BY si.weekday, si.start_section
    `, [userId]);
    
    res.json({ success: true, data: items });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ----------------------------------------------------------
// 用户相关接口
// ----------------------------------------------------------

/**
 * GET /api/user/likes
 * 获取当前用户的所有点赞记录（用于恢复点赞状态）
 */
app.get('/api/user/likes', requireAuth, async (req, res) => {
  try {
    const userId = req.userId;
    
    const [likes] = await pool.execute(`
      SELECT target_type, target_id, created_at
      FROM like_record
      WHERE user_id = ?
      ORDER BY created_at DESC
    `, [userId]);
    
    res.json({ success: true, data: likes });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ============================================================
//  工具函数
// ============================================================

function getRelativeTime(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const date = new Date(dateStr);
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  const weeks = Math.floor(days / 7);
  
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  if (weeks < 4) return `${weeks}周前`;
  return dateStr;
}

function extractTitle(content) {
  if (!content) return '';
  // 取第一行或前30字作为标题
  const firstLine = content.split('\n')[0].trim();
  if (firstLine.length <= 30) return firstLine;
  return firstLine.substring(0, 30) + '...';
}

// ============================================================
//  启动服务器
// ============================================================

app.listen(PORT, async () => {
  console.log('');
  console.log('╔════════════════════════════════════════╗');
  console.log('║     🚀 CourseFind API Server           ║');
  console.log(`║     Port: ${PORT}                           ║`);
  console.log('║     Database: MySQL (coursefind)         ║');
  console.log('╚════════════════════════════════════════╝');
  console.log('');
  
  await testConnection();
});
