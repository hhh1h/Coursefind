-- ============================================================
--  CourseFind v2 认证模块迁移
--  功能：添加 uid、role 字段，更新种子用户密码
--  执行方式：mysql -u root -p < database/migration_v2_add_auth.sql
-- ============================================================

USE `coursefind`;

-- 1. 添加 uid 字段（用户唯一标识符，格式 CF-2026XXXX）
ALTER TABLE `user` 
  ADD COLUMN `uid` VARCHAR(20) NOT NULL COMMENT '用户UID(CF-年份+序号)' AFTER `user_id`;

-- 2. 添加 role 字段（角色权限：user普通用户 / admin管理员）
ALTER TABLE `user` 
  ADD COLUMN `role` ENUM('user','admin') NOT NULL DEFAULT 'user' COMMENT '角色' AFTER `status`;

-- 3. uid 添加唯一索引
ALTER TABLE `user` ADD UNIQUE KEY `uk_uid` (`uid`);

-- 4. 为已有种子用户生成 UID（CF-2026+四位序号）
UPDATE `user` SET `uid` = CONCAT('CF-2026', LPAD(user_id, 4, '0'));

-- 5. 设置默认管理员（用户ID=1的张三设为管理员）
UPDATE `user` SET `role` = 'admin' WHERE `user_id` = 1;

-- 6. 更新种子用户密码为真实 bcrypt 哈希
--    密码均为 "123456" 的 bcryptjs 哈希值
UPDATE `user` SET `password_hash` = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

-- 7. 验证迁移结果
SELECT user_id, uid, username, nickname, `role`, status FROM `user`;

SELECT '✅ 认证模块迁移完成!' AS message;
