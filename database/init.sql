-- ============================================================
--  CourseFind 数据库初始化脚本
--  数据库名: coursefind
--  用户名: root, 密码: 123456
--  字符集: utf8mb4, 排序规则: utf8mb4_general_ci
-- ============================================================

-- 创建数据库
CREATE DATABASE IF NOT EXISTS `coursefind` 
DEFAULT CHARACTER SET utf8mb4 
COLLATE utf8mb4_general_ci;

USE `coursefind`;

-- ============================================================
--  表创建顺序（按依赖关系）：
--  1. user (无依赖)
--  2. course (无依赖)  
--  3. evaluation (依赖 user, course)
--  4. schedule_item (依赖 user, course)
--  5. like_record (依赖 user)
--  6. comment (依赖 user)
--  7. follow (依赖 user)
--  8. audit_log (依赖 user)
-- ============================================================

-- ----------------------------------------------------------
-- 1. 用户表 (user)
-- 存储系统所有注册用户信息
-- ----------------------------------------------------------
DROP TABLE IF EXISTS `audit_log`;
DROP TABLE IF EXISTS `follow`;
DROP TABLE IF EXISTS `comment`;
DROP TABLE IF EXISTS `like_record`;
DROP TABLE IF EXISTS `schedule_item`;
DROP TABLE IF EXISTS `evaluation`;
DROP TABLE IF EXISTS `course`;
DROP TABLE IF EXISTS `user`;

CREATE TABLE `user` (
    `user_id`       BIGINT(20)      NOT NULL AUTO_INCREMENT COMMENT '用户唯一标识',
    `uid`           VARCHAR(20)     NOT NULL                COMMENT '用户UID(CF-年份+序号)',
    `username`      VARCHAR(50)     NOT NULL                COMMENT '学号/手机号，登录凭证',
    `password_hash` VARCHAR(255)    NOT NULL                COMMENT 'bcrypt加密后的密码',
    `nickname`      VARCHAR(50)     DEFAULT NULL            COMMENT '用户昵称',
    `avatar_url`    VARCHAR(255)    DEFAULT NULL            COMMENT '头像URL地址',
    `college`       VARCHAR(100)    DEFAULT NULL            COMMENT '所属学院',
    `major`         VARCHAR(100)    DEFAULT NULL            COMMENT '专业',
    `grade`         VARCHAR(20)     DEFAULT NULL            COMMENT '年级（如2024级）',
    `privacy_settings` JSON          DEFAULT NULL            COMMENT '隐私设置(JSON格式)',
    `status`        TINYINT(1)      NOT NULL DEFAULT 1      COMMENT '状态：0-封禁, 1-正常',
    `role`          ENUM('user','admin') NOT NULL DEFAULT 'user' COMMENT '角色',
    `created_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
    `updated_at`    DATETIME        DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    
    PRIMARY KEY (`user_id`),
    UNIQUE KEY `uk_uid` (`uid`),
    UNIQUE KEY `uk_username` (`username`),
    KEY `idx_college` (`college`),
    KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='用户表';

-- ----------------------------------------------------------
-- 2. 课程表 (course)
-- 存储系统中的课程基本信息
-- ----------------------------------------------------------
CREATE TABLE `course` (
    `course_id`     BIGINT(20)      NOT NULL AUTO_INCREMENT COMMENT '课程唯一标识',
    `course_name`   VARCHAR(200)    NOT NULL                COMMENT '课程名称',
    `teacher`       VARCHAR(100)    DEFAULT NULL            COMMENT '授课教师姓名',
    `college`       VARCHAR(100)    DEFAULT NULL            COMMENT '开课学院',
    `credit`        FLOAT           DEFAULT NULL            COMMENT '学分(0-10)',
    `hours`         INT             DEFAULT NULL            COMMENT '学时',
    `course_type`   VARCHAR(50)     DEFAULT NULL            COMMENT '课程类别（通识/专业必修/专业选修等）',
    `description`   TEXT            DEFAULT NULL            COMMENT '课程简介',
    `avg_rating`    FLOAT           NOT NULL DEFAULT 0      COMMENT '平均评分(1.0-5.0)',
    `rating_count`  INT             NOT NULL DEFAULT 0      COMMENT '评价人数',
    `tags`          VARCHAR(255)    DEFAULT NULL            COMMENT '标签云（逗号分隔或JSON）',
    `semester`      VARCHAR(20)     DEFAULT NULL            COMMENT '开课学期（如2025-2026-1）',
    `created_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    
    PRIMARY KEY (`course_id`),
    KEY `idx_teacher` (`teacher`),
    KEY `idx_college` (`college`),
    KEY `idx_course_type` (`course_type`),
    KEY `idx_semester` (`semester`),
    FULLTEXT KEY `ft_course_name` (`course_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='课程表';

-- ----------------------------------------------------------
-- 3. 评价表 (evaluation)
-- 用户对课程的评价/帖子（论坛的核心内容）
-- ----------------------------------------------------------
CREATE TABLE `evaluation` (
    `eval_id`           BIGINT(20)      NOT NULL AUTO_INCREMENT COMMENT '评价唯一标识',
    `user_id`           BIGINT(20)      NOT NULL                COMMENT '评价用户ID',
    `course_id`         BIGINT(20)      NOT NULL                COMMENT '被评价的课程ID',
    `star_rating`       TINYINT(1)      NOT NULL                COMMENT '总体星级评分(1-5)',
    `teaching_attitude` TINYINT(1)      DEFAULT NULL            COMMENT '教学态度评分(1-5)',
    `difficulty`        TINYINT(1)      DEFAULT NULL            COMMENT '课程难度评分(1-5)',
    `workload`          TINYINT(1)      DEFAULT NULL            COMMENT '作业量评分(1-5)',
    `grading`           TINYINT(1)      DEFAULT NULL            COMMENT '给分情况评分(1-5)',
    `practicality`      TINYINT(1)      DEFAULT NULL            COMMENT '课程实用性评分(1-5)',
    `content`           TEXT            DEFAULT NULL            COMMENT '文字评价内容',
    `images`            VARCHAR(500)    DEFAULT NULL            COMMENT '图片URL（多个用逗号分隔）',
    `video_url`         VARCHAR(255)    DEFAULT NULL            COMMENT '视频URL',
    `tags`              VARCHAR(255)    DEFAULT NULL            COMMENT '踩坑标签（逗号分隔）',
    `like_count`        INT             NOT NULL DEFAULT 0      COMMENT '点赞数',
    `comment_count`     INT             NOT NULL DEFAULT 0      COMMENT '评论数',
    `view_count`        INT             NOT NULL DEFAULT 0      COMMENT '浏览数',
    `tag_type`          VARCHAR(30)     DEFAULT 'share'         COMMENT '标签类型(help/share/consult/exam)',
    `emoji`             VARCHAR(10)     DEFAULT '💡'            COMMENT '标签图标emoji',
    `status`            TINYINT(1)      NOT NULL DEFAULT 1      COMMENT '审核状态：0-待审核, 1-已审核, 2-拒绝',
    `created_at`        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间',
    `updated_at`        DATETIME        DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    
    PRIMARY KEY (`eval_id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_course_id` (`course_id`),
    KEY `idx_tag_type` (`tag_type`),
    KEY `idx_status` (`status`),
    KEY `idx_created_at` (`created_at`),
    KEY `idx_like_count` (`like_count`),
    
    -- 外键约束
    CONSTRAINT `fk_eval_user` 
        FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`) ON DELETE CASCADE,
    CONSTRAINT `fk_eval_course` 
        FOREIGN KEY (`course_id`) REFERENCES `course`(`course_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='评价表(帖子)';

-- ----------------------------------------------------------
-- 4. 课表项表 (schedule_item)
-- 用户的个人课程表安排
-- ----------------------------------------------------------
CREATE TABLE `schedule_item` (
    `item_id`            BIGINT(20)      NOT NULL AUTO_INCREMENT COMMENT '课表项唯一标识',
    `user_id`            BIGINT(20)      NOT NULL                COMMENT '所属用户ID',
    `course_id`          BIGINT(20)      DEFAULT NULL            COMMENT '关联课程ID(可为NULL表示手动添加)',
    `custom_course_name` VARCHAR(200)    DEFAULT NULL            COMMENT '自定义课程名(course_id为NULL时使用)',
    `location`           VARCHAR(200)    DEFAULT NULL            COMMENT '上课地点',
    `weekday`            TINYINT(1)      NOT NULL                COMMENT '星期几(1=周一...7=周日)',
    `start_section`      TINYINT(2)      NOT NULL                COMMENT '开始节次(1-12)',
    `end_section`        TINYINT(2)      NOT NULL                COMMENT '结束节次(1-12)',
    `week_type`          TINYINT(1)      NOT NULL DEFAULT 0      COMMENT '周类型：0-全周, 1-单周, 2-双周',
    `week_start`         INT             DEFAULT NULL            COMMENT '起始周(1-20)',
    `week_end`           INT             DEFAULT NULL            COMMENT '结束周(1-20)',
    `semester`           VARCHAR(20)     NOT NULL                COMMENT '所属学期',
    `color`              VARCHAR(20)     DEFAULT '#6366F1'       COMMENT '显示颜色',
    `created_at`         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    
    PRIMARY KEY (`item_id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_course_id` (`course_id`),
    KEY `idx_user_weekday` (`user_id`, `weekday`),
    UNIQUE KEY `uk_user_time` (`user_id`, `weekday`, `start_section`, `semester`),
    
    CONSTRAINT `fk_schedule_user` 
        FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`) ON DELETE CASCADE,
    CONSTRAINT `fk_schedule_course` 
        FOREIGN KEY (`course_id`) REFERENCES `course`(`course_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='课表项表';

-- ----------------------------------------------------------
-- 5. 点赞记录表 (like_record)
-- 记录用户对评价/评论的点赞操作（用于持久化点赞状态）
-- 这是修复"点赞不保持"bug 的关键表！
-- ----------------------------------------------------------
CREATE TABLE `like_record` (
    `like_id`      BIGINT(20)      NOT NULL AUTO_INCREMENT COMMENT '点赞记录唯一标识',
    `user_id`      BIGINT(20)      NOT NULL                COMMENT '点赞用户ID',
    `target_type`  TINYINT(1)      NOT NULL                COMMENT '目标类型：1-评价(帖子), 2-评论',
    `target_id`    BIGINT(20)      NOT NULL                COMMENT '对应目标的ID(eval_id或comment_id)',
    `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '点赞时间',
    
    PRIMARY KEY (`like_id`),
    -- 联合唯一索引：同一用户对同一目标不能重复点赞
    UNIQUE KEY `uk_user_target` (`user_id`, `target_type`, `target_id`),
    -- 查询某目标的所有点赞（用于计算点赞数）
    KEY `idx_target` (`target_type`, `target_id`),
    -- 查询某用户的所有点赞（用于"我的点赞"页面）
    KEY `idx_user_id` (`user_id`),
    
    CONSTRAINT `fk_like_user` 
        FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='点赞记录表(解决点赞持久化问题)';

-- ----------------------------------------------------------
-- 6. 评论表 (comment)
-- 用户对评价或其他内容的评论
-- ----------------------------------------------------------
CREATE TABLE `comment` (
    `comment_id`   BIGINT(20)      NOT NULL AUTO_INCREMENT COMMENT '评论唯一标识',
    `user_id`      BIGINT(20)      NOT NULL                COMMENT '评论用户ID',
    `target_type`  TINYINT(1)      NOT NULL                COMMENT '目标类型：1-评价(帖子), 2-课程',
    `target_id`    BIGINT(20)      NOT NULL                COMMENT '对应目标的ID',
    `parent_id`    BIGINT(20)      NOT NULL DEFAULT 0      COMMENT '父评论ID(0表示顶级评论)',
    `content`      TEXT            NOT NULL                COMMENT '评论内容',
    `like_count`   INT             NOT NULL DEFAULT 0      COMMENT '该评论的点赞数',
    `avatar_color` VARCHAR(30)     DEFAULT 'purple'        COMMENT '头像颜色(purple/orange/pink等)',
    `status`       TINYINT(1)      NOT NULL DEFAULT 1      COMMENT '审核状态：0-待审核, 1-已审核',
    `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
    
    PRIMARY KEY (`comment_id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_target` (`target_type`, `target_id`),
    KEY `idx_parent_id` (`parent_id`),
    KEY `idx_created_at` (`created_at`),
    
    CONSTRAINT `fk_comment_user` 
        FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='评论表';

-- ----------------------------------------------------------
-- 7. 关注表 (follow)
-- 用户之间的关注关系
-- ----------------------------------------------------------
CREATE TABLE `follow` (
    `follow_id`    BIGINT(20)      NOT NULL AUTO_INCREMENT COMMENT '关注关系唯一标识',
    `follower_id`  BIGINT(20)      NOT NULL                COMMENT '关注者ID',
    `followee_id`  BIGINT(20)      NOT NULL                COMMENT '被关注者ID',
    `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '关注时间',
    
    PRIMARY KEY (`follow_id`),
    -- 联合唯一索引：防止重复关注
    UNIQUE KEY `uk_follower_followee` (`follower_id`, `followee_id`),
    KEY `idx_followee` (`followee_id`),
    
    CONSTRAINT `fk_follower` 
        FOREIGN KEY (`follower_id`) REFERENCES `user`(`user_id`) ON DELETE CASCADE,
    CONSTRAINT `fk_followee` 
        FOREIGN KEY (`followee_id`) REFERENCES `user`(`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='关注表';

-- ----------------------------------------------------------
-- 8. 审核日志表 (audit_log)
-- 记录管理员的审核操作
-- ----------------------------------------------------------
CREATE TABLE `audit_log` (
    `log_id`       BIGINT(20)      NOT NULL AUTO_INCREMENT COMMENT '日志唯一标识',
    `admin_id`     BIGINT(20)      NOT NULL                COMMENT '操作管理员ID',
    `target_type`  VARCHAR(20)     NOT NULL                COMMENT '目标类型：evaluation/comment',
    `target_id`    BIGINT(20)      NOT NULL                COMMENT '目标ID',
    `action`       VARCHAR(20)     NOT NULL                COMMENT '操作类型：approve/reject/delete',
    `reason`       VARCHAR(255)    DEFAULT NULL            COMMENT '拒绝或删除原因',
    `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
    
    PRIMARY KEY (`log_id`),
    KEY `idx_admin_id` (`admin_id`),
    KEY `idx_target` (`target_type`, `target_id`),
    KEY `idx_action` (`action`),
    KEY `idx_created_at` (`created_at`),
    
    CONSTRAINT `fk_audit_admin` 
        FOREIGN KEY (`admin_id`) REFERENCES `user`(`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='审核日志表';

-- ============================================================
--  初始数据插入
-- ============================================================

-- 插入测试用户（密码均为 bcrypt 哈希后的 "123456"）
INSERT INTO `user` (`uid`, `username`, `password_hash`, `nickname`, `avatar_url`, `college`, `major`, `grade`, `status`, `role`) VALUES
('CF-20260001', 'admin1', '$2b$10$MhnZwGA9TAORgQwiVyVZjeEDVBk1JHh8lel5Ikf6HfgYXUC7G.qX.', '管理员', NULL, '系统', '管理员', NULL, 1, 'admin'),
('CF-20260002', '2024002', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '李四', NULL, '计算机学院', '软件工程', '2023级', 1, 'user'),
('CF-20260003', '2024003', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '王五', NULL, '医学院', '临床医学', '2024级', 1, 'user'),
('CF-20260004', '2024004', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '赵六', NULL, '计算机学院', '计算机科学', '2023级', 1, 'user'),
('CF-20260005', '2024005', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '孙七', NULL, '数学学院', '数学与应用数学', '2022级', 1, 'user');

-- 插入课程数据
INSERT INTO `course` (`course_name`, `teacher`, `college`, `credit`, `hours`, `course_type`, `description`, `avg_rating`, `tags`, `semester`) VALUES
('计算机网络', '王教授', '计算机学院', 3.0, 48, '专业必修', '学习计算机网络体系结构、TCP/IP协议栈等内容', 4.2, '网络,协议,TCP/IP', '2025-2026-2'),
('软件工程', '李副教授', '计算机学院', 3.5, 56, '专业必修', '软件开发生命周期、设计模式、项目管理', 4.0, '项目,设计,UML', '2025-2026-2'),
('高等数学', '张教授', '数学学院', 4.0, 64, '通识必修', '微积分、级数、微分方程等数学基础', 4.5, '数学,微积分,基础', '2025-2026-1'),
('数据结构与算法', '李副教授', '计算机学院', 3.5, 56, '专业必修', '数组、链表、树、图、排序、查找等', 4.3, '算法,编程,面试', '2025-2026-2'),
('大学英语', 'Mary老师', '外语学院', 2.0, 32, '通识必修', '英语听说读写能力训练', 3.8, '英语,语言,四级', '2025-2026-1');

-- 插入评价/帖子数据（模拟前端展示的帖子）
INSERT INTO `evaluation` (`user_id`, `course_id`, `star_rating`, `content`, `like_count`, `view_count`, `tag_type`, `emoji`, `status`) VALUES
(1, 1, 3, '学长学姐们！请问第五次实验的实验报告格式是什么样的？需要包含哪些内容？有没有模板可以参考一下？谢谢大家！\n\n学长学姐们!请问第五次实验的实验报告格式是什么样的?', 8, 123, 'help', '🚨', 1),
(2, 2, 4, '软件工程平时的给分和作业情况分析。这门课主要讲软件开发生命周期、设计模式等内容。\n\n软件工程平时的给分和作业情况分析,想了解的同学快来看看!', 45, 256, 'share', '💡', 1),
(3, 3, 0, '求医学专业的学长学姐指点迷津！我是大一新生，不太了解选课系统...\n\n求医学专业的学长学姐指点迷津，不知道该选哪些基础课程比较好...', 0, 24, 'consult', '🤔', 1),
(4, 4, 4, '马上要期末了！求学长学姐给点复习建议和考试重点范围！\n\n马上要期末了,求学长学姐给点复习建议和考试重点范围!', 3, 89, 'help', '🚨', 1),
(5, 5, 5, '大一高数95分学姐来分享学习经验！主要内容包括：极限、导数、积分、级数等。\n\n大一高数95分学姐来分享学习经验和复习资料,需要的同学自取~', 89, 512, 'share', '💡', 1);

-- 插入评论数据
INSERT INTO `comment` (`user_id`, `target_type`, `target_id`, `parent_id`, `content`, `like_count`, `avatar_color`, `created_at`) VALUES
-- 帖子 #1 (eval_id=1) 的评论
(2, 1, 1, 0, '实验报告一般要包含实验目的、实验原理、实验步骤、实验结果和分析这几个部分。', 12, 'orange', DATE_SUB(NOW(), INTERVAL 20 HOUR)),
(3, 1, 1, 0, '我这边有往年的模板，需要的话可以私信我~', 5, 'pink', DATE_SUB(NOW(), INTERVAL 18 HOUR)),
-- 帖子 #2 (eval_id=2) 的评论
(5, 1, 2, 0, '这门课给分挺公平的，只要认真做项目就能拿到不错的成绩', 34, 'purple', DATE_SUB(NOW(), INTERVAL 2 DAY)),
-- 帖子 #5 (eval_id=5) 的评论
(5, 1, 5, 0, '高数重点是微积分和级数，这两块占分最多！', 67, 'orange', DATE_SUB(NOW(), INTERVAL 3 DAY));

-- 插入点赞记录（模拟已有点赞状态 - 对应前端 isLiked=true 的情况）
INSERT INTO `like_record` (`user_id`, `target_type`, `target_id`) VALUES
(1, 1, 3);  -- 用户1 点赞了帖子 #3

-- 插入评论点赞记录
INSERT INTO `like_record` (`user_id`, `target_type`, `target_id`) VALUES
(1, 2, 102),  -- 用户1 点赞了评论 id=102 (王五的评论)
(1, 2, 501);  -- 用户1 点赞了评论 id=501 (学霸君的评论)

-- 插入课表数据
INSERT INTO `schedule_item` (`user_id`, `course_id`, `location`, `weekday`, `start_section`, `end_section`, `semester`, `color`) VALUES
(1, 1, '教学楼A301', 1, 1, 2, '2025-2026-2', '#6366F1'),
(1, 4, '实验楼B205', 1, 3, 4, '2025-2026-2', '#10B981'),
(1, 5, '外语楼301', 2, 5, 6, '2025-2026-2', '#EC4899');

-- ============================================================
--  触发器：自动更新帖子的评论计数
-- ============================================================
DELIMITER //

CREATE TRIGGER `tr_comment_insert` AFTER INSERT ON `comment`
FOR EACH ROW
BEGIN
    IF NEW.target_type = 1 THEN
        UPDATE `evaluation` SET `comment_count` = `comment_count` + 1 WHERE `eval_id` = NEW.target_id;
    END IF;
END//

CREATE TRIGGER `tr_comment_delete` BEFORE DELETE ON `comment`
FOR EACH ROW
BEGIN
    IF OLD.target_type = 1 THEN
        UPDATE `evaluation` SET `comment_count` = GREATEST(0, `comment_count` - 1) WHERE `eval_id` = OLD.target_id;
    END IF;
END//

-- ============================================================
--  存储过程：点赞/取消点赞（原子操作）
--  这是修复点赞持久化 bug 的核心！
-- ============================================================
CREATE PROCEDURE `sp_toggle_like`(
    IN p_user_id BIGINT,
    IN p_target_type TINYINT,
    IN p_target_id BIGINT,
    OUT p_is_liked BOOLEAN,
    OUT p_like_count INT,
    OUT p_success BOOLEAN
)
BEGIN
    DECLARE v_exists INT;
    DECLARE v_current_likes INT;
    
    START TRANSACTION;
    
    -- 检查是否已点赞
    SELECT COUNT(*) INTO v_exists FROM `like_record`
    WHERE `user_id` = p_user_id AND `target_type` = p_target_type AND `target_id` = p_target_id;
    
    IF v_exists > 0 THEN
        -- 已点赞 → 取消点赞
        DELETE FROM `like_record` 
        WHERE `user_id` = p_user_id AND `target_type` = p_target_type AND `target_id` = p_target_id;
        
        SET p_is_liked = FALSE;
        
        -- 更新目标的点赞计数
        IF p_target_type = 1 THEN
            UPDATE `evaluation` SET `like_count` = GREATEST(0, `like_count` - 1) WHERE `eval_id` = p_target_id;
            SELECT `like_count` INTO v_current_likes FROM `evaluation` WHERE `eval_id` = p_target_id;
        ELSEIF p_target_type = 2 THEN
            UPDATE `comment` SET `like_count` = GREATEST(0, `like_count` - 1) WHERE `comment_id` = p_target_id;
            SELECT `like_count` INTO v_current_likes FROM `comment` WHERE `comment_id` = p_target_id;
        END IF;
    ELSE
        -- 未点赞 → 新增点赞
        INSERT INTO `like_record` (`user_id`, `target_type`, `target_id`) 
        VALUES (p_user_id, p_target_type, p_target_id);
        
        SET p_is_liked = TRUE;
        
        -- 更新目标的点赞计数
        IF p_target_type = 1 THEN
            UPDATE `evaluation` SET `like_count` = `like_count` + 1 WHERE `eval_id` = p_target_id;
            SELECT `like_count` INTO v_current_likes FROM `evaluation` WHERE `eval_id` = p_target_id;
        ELSEIF p_target_type = 2 THEN
            UPDATE `comment` SET `like_count` = `like_count` + 1 WHERE `comment_id` = p_target_id;
            SELECT `like_count` INTO v_current_likes FROM `comment` WHERE `comment_id` = p_target_id;
        END IF;
    END IF;
    
    SET p_like_count = v_current_likes;
    SET p_success = TRUE;
    
    COMMIT;
END//

CREATE PROCEDURE `sp_check_like`(
    IN p_user_id BIGINT,
    IN p_target_type TINYINT,
    IN p_target_id BIGINT,
    OUT p_is_liked BOOLEAN
)
BEGIN
    DECLARE v_exists INT;
    
    SELECT COUNT(*) INTO v_exists FROM `like_record`
    WHERE `user_id` = p_user_id AND `target_type` = p_target_type AND `target_id` = p_target_id;
    
    SET p_is_liked = (v_exists > 0);
END//

DELIMITER ;

-- ============================================================
--  完成
-- ============================================================
SELECT '✅ CourseFind 数据库初始化完成!' AS message;
SELECT CONCAT('  📊 共创建 ', COUNT(*), ' 张表') AS info FROM information_schema.tables 
WHERE table_schema = 'coursefind' AND table_type = 'BASE TABLE';
