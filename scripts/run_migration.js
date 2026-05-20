const fs = require('fs')
const mysql = require('mysql2/promise')

async function run() {
  const pool = await mysql.createPool({
    host: 'localhost', user: 'root', password: '123456',
    database: 'coursefind', multipleStatements: false
  })

  const sql = fs.readFileSync('database/migration_v2_add_auth.sql', 'utf8')
  // Remove comments and USE statement
  const cleanSql = sql
    .replace(/--.*$/gm, '')
    .replace(/USE `coursefind`;/i, '')

  const statements = cleanSql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('SELECT'))

  for (const stmt of statements) {
    try {
      await pool.execute(stmt)
      console.log('✅', stmt.substring(0, 80).replace(/\n/g, ' ') + '...')
    } catch (e) {
      if (e.message.includes('Duplicate') || e.message.includes('already exists')) {
        console.log('⏭️  跳过（已存在）:', stmt.substring(0, 60))
      } else {
        console.log('❌ 错误:', e.message.substring(0, 100))
      }
    }
  }

  // 验证结果
  const [cols] = await pool.query('SHOW COLUMNS FROM user')
  console.log('\nuser 表字段:', cols.map(c => c.Field).join(', '))

  const [rows] = await pool.query('SELECT user_id, uid, username, nickname, role FROM user')
  console.log('现有用户:')
  rows.forEach(r => console.log(`  ID=${r.user_id}  UID=${r.uid}  ${r.username}  ${r.nickname}  role=${r.role}`))

  await pool.end()
}

run().catch(e => console.error(e))
