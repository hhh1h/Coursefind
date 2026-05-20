const mysql = require('mysql2/promise')
const bcrypt = require('bcryptjs')

async function fixAdminPwd() {
  const pool = await mysql.createPool({
    host: 'localhost', user: 'root', password: '123456', database: 'coursefind'
  })

  const hash = bcrypt.hashSync('root', 10)
  console.log('新哈希:', hash)

  await pool.execute('UPDATE user SET password_hash = ? WHERE user_id = 1', [hash])

  // 验证
  const [r] = await pool.execute('SELECT user_id, username, password_hash FROM user WHERE user_id = 1')
  console.log('存储值:', r[0].password_hash)

  // 验证密码比对
  const ok = bcrypt.compareSync('root', r[0].password_hash)
  console.log('比对结果:', ok)

  await pool.end()
}

fixAdminPwd().catch(e => console.error(e))
