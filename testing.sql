-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Jul 18, 2026 at 04:49 PM
-- Server version: 9.1.0
-- PHP Version: 8.3.14

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `testing`
--

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(100) NOT NULL,
  `type` varchar(50) NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `reference_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_user_read` (`username`,`is_read`)
) ENGINE=MyISAM AUTO_INCREMENT=86 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `username`, `type`, `message`, `is_read`, `created_at`, `reference_id`) VALUES
(83, 'nat', 'project_due', 'Project \"ABC App\" is due tomorrow', 0, '2026-07-17 03:46:40', NULL),
(85, 'frieren', 'project_due', 'Project \"Shoppee app\" is due in 2 days', 1, '2026-07-18 16:08:29', NULL),
(81, 'Rayyy', 'project_due', 'Project \"ABC App\" is due tomorrow', 1, '2026-07-17 03:46:40', NULL),
(79, 'nat', 'suite_completed', 'Suite \"Payment \" — all 2 tests passed', 0, '2026-07-16 15:05:15', NULL),
(62, 'Amuro Rayyy', 'project_due', 'Project \"Gundam is the best\" is due today', 0, '2026-07-12 04:32:47', NULL),
(70, 'nat', 'project_due', 'Project \"Gundam is the best\" is due today', 1, '2026-07-16 06:55:03', NULL),
(77, 'frieren', 'project_due', 'Project \"Gundam is the best\" is due today', 1, '2026-07-16 14:43:27', NULL),
(84, 'Rayyy', 'project_invite', 'test123 invited you to join project \"XYZ App\" as manager', 0, '2026-07-17 05:55:12', 21),
(76, 'Rayyy', 'suite_assigned', 'You were assigned to suite \"Authentication \"', 1, '2026-07-16 14:08:59', NULL),
(68, 'nat', 'project_due', 'Project \"Gundam is the best\" is due tomorrow', 1, '2026-07-15 04:04:37', NULL),
(54, 'Amuro Rayyy', 'suite_assigned', 'You were assigned to suite \"HG gundams\"', 0, '2026-07-10 15:05:31', NULL),
(48, 'joe', 'project_invite', 'frieren invited you to join project \"gundam \" as tester', 0, '2026-07-10 14:34:09', 12),
(73, 'joe', 'project_invite', 'test123 invited you to join project \"ABC App\" as tester', 0, '2026-07-16 14:06:46', 19),
(72, 'Rayyy', 'project_invite', 'test123 invited you to join project \"ABC App\" as tester', 1, '2026-07-16 14:06:36', 18),
(46, 'nig', 'project_invite', 'frieren invited you to join project \"gundam \" as tester', 0, '2026-07-05 05:59:32', 10),
(45, 'joe', 'project_invite', 'frieren invited you to join project \"gundam \" as tester', 0, '2026-07-05 05:59:20', 9),
(59, 'Amuro Rayyy', 'project_due', 'Project \"Gundam is the best\" is due tomorrow', 0, '2026-07-10 16:08:02', NULL),
(66, 'nat', 'project_invite', 'frieren invited you to join project \"Shoppee app\" as tester', 1, '2026-07-13 07:12:26', 14),
(63, 'nat', 'suite_assigned', 'You were assigned to suite \"HG gunpla\"', 1, '2026-07-12 08:55:59', NULL),
(71, 'nat', 'project_invite', 'test123 invited you to join project \"ABC App\" as manager', 1, '2026-07-16 10:23:58', 17),
(65, 'nat', 'project_due', 'Project \"Gundam is the best\" is due in 3 days', 1, '2026-07-13 04:19:29', NULL),
(56, 'Amuro Rayyy', 'project_due', 'Project \"Gundam is the best\" is due in 2 days', 0, '2026-07-10 15:16:53', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `projects`
--

DROP TABLE IF EXISTS `projects`;
CREATE TABLE IF NOT EXISTS `projects` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `description` varchar(255) NOT NULL DEFAULT '',
  `created_by` varchar(120) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `due_date` date DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `projects`
--

INSERT INTO `projects` (`id`, `name`, `description`, `created_by`, `created_at`, `due_date`) VALUES
(7, 'XYZ App', 'Development of XYZ app', 'test123', '2026-07-16 10:12:52', '2026-07-24'),
(5, 'Shoppee app', '', 'frieren', '2026-07-04 15:13:34', '2026-07-21'),
(4, 'Gundam is the best', 'gunpla model kits', 'frieren', '2026-07-04 05:35:27', '2026-07-16'),
(8, 'ABC App', 'Testing project of ABC app', 'test123', '2026-07-16 10:13:12', '2026-07-18');

-- --------------------------------------------------------

--
-- Table structure for table `project_invites`
--

DROP TABLE IF EXISTS `project_invites`;
CREATE TABLE IF NOT EXISTS `project_invites` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `username` varchar(100) NOT NULL,
  `invited_by` varchar(100) NOT NULL,
  `status` enum('pending','accepted','declined') DEFAULT 'pending',
  `role` enum('admin','manager','tester') NOT NULL DEFAULT 'tester',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_invite` (`project_id`,`username`)
) ENGINE=MyISAM AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `project_invites`
--

INSERT INTO `project_invites` (`id`, `project_id`, `username`, `invited_by`, `status`, `role`, `created_at`) VALUES
(3, 4, 'frieren', 'frieren', 'accepted', 'admin', '2026-07-04 05:35:27'),
(4, 4, 'nat', 'frieren', 'accepted', 'manager', '2026-07-04 05:38:24'),
(7, 5, 'frieren', 'frieren', 'accepted', 'admin', '2026-07-04 15:13:34'),
(13, 6, 'frieren', 'frieren', 'accepted', 'admin', '2026-07-12 05:34:12'),
(11, 4, 'Amuro Rayyy', 'frieren', 'accepted', 'tester', '2026-07-05 06:08:11'),
(15, 7, 'test123', 'test123', 'accepted', 'admin', '2026-07-16 10:12:52'),
(16, 8, 'test123', 'test123', 'accepted', 'admin', '2026-07-16 10:13:12'),
(17, 8, 'nat', 'test123', 'accepted', 'manager', '2026-07-16 10:23:58'),
(18, 8, 'Rayyy', 'test123', 'accepted', 'tester', '2026-07-16 14:06:36'),
(19, 8, 'joe', 'test123', 'pending', 'tester', '2026-07-16 14:06:46'),
(21, 7, 'Rayyy', 'test123', 'pending', 'manager', '2026-07-17 05:55:12');

-- --------------------------------------------------------

--
-- Table structure for table `suites`
--

DROP TABLE IF EXISTS `suites`;
CREATE TABLE IF NOT EXISTS `suites` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `description` varchar(255) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `project_id` int UNSIGNED DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_suite_project` (`project_id`)
) ENGINE=MyISAM AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `suites`
--

INSERT INTO `suites` (`id`, `name`, `description`, `created_at`, `project_id`) VALUES
(17, '123 Feature', 'payment features', '2026-07-16 10:15:46', 7),
(15, 'PG GUNDam', '', '2026-07-05 05:55:03', 4),
(14, 'Authentication', 'authenticationn', '2026-07-04 15:13:43', 5),
(13, 'SONY TV V2', '', '2026-07-04 13:30:43', 4),
(12, 'mobile testing', '', '2026-07-04 13:12:40', 4),
(11, 'ddd', '', '2026-07-04 06:52:06', 4),
(16, 'aa', 'aa', '2026-07-12 07:27:59', 4),
(10, 'HG gunpla', 'aaaa', '2026-07-04 05:39:09', 4),
(18, 'CRUD operations', '', '2026-07-16 10:16:04', 7),
(19, 'Authentication ', 'Authentication features', '2026-07-16 10:40:37', 8),
(20, 'Payment ', 'payment feature', '2026-07-16 10:40:52', 8);

-- --------------------------------------------------------

--
-- Table structure for table `suite_assignments`
--

DROP TABLE IF EXISTS `suite_assignments`;
CREATE TABLE IF NOT EXISTS `suite_assignments` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `suite_id` int UNSIGNED NOT NULL,
  `username` varchar(120) NOT NULL,
  `assigned_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_suite_user` (`suite_id`,`username`)
) ENGINE=MyISAM AUTO_INCREMENT=71 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `suite_assignments`
--

INSERT INTO `suite_assignments` (`id`, `suite_id`, `username`, `assigned_at`) VALUES
(65, 17, 'test123', '2026-07-16 10:15:46'),
(60, 16, 'frieren', '2026-07-12 07:27:59'),
(69, 19, 'Rayyy', '2026-07-16 14:08:59'),
(64, 10, 'frieren', '2026-07-12 08:59:22'),
(49, 11, 'frieren', '2026-07-04 06:52:50'),
(50, 11, 'nat', '2026-07-04 06:52:50'),
(52, 12, 'frieren', '2026-07-04 13:12:50'),
(53, 12, 'nat', '2026-07-04 13:12:50'),
(54, 13, 'frieren', '2026-07-04 13:30:43'),
(55, 14, 'frieren', '2026-07-04 15:13:43'),
(56, 15, 'frieren', '2026-07-05 05:55:03'),
(66, 18, 'test123', '2026-07-16 10:16:04'),
(68, 20, 'test123', '2026-07-16 10:40:52'),
(70, 19, 'test123', '2026-07-16 14:08:59');

-- --------------------------------------------------------

--
-- Table structure for table `test_cases`
--

DROP TABLE IF EXISTS `test_cases`;
CREATE TABLE IF NOT EXISTS `test_cases` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `suite_id` int UNSIGNED NOT NULL,
  `title` varchar(255) NOT NULL,
  `priority` enum('high','medium','low') NOT NULL DEFAULT 'medium',
  `status` enum('passed','failed','pending') NOT NULL DEFAULT 'pending',
  `steps` text,
  `expected` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `attachment` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_tc_suite` (`suite_id`)
) ENGINE=MyISAM AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `test_cases`
--

INSERT INTO `test_cases` (`id`, `suite_id`, `title`, `priority`, `status`, `steps`, `expected`, `created_at`, `updated_at`, `attachment`) VALUES
(19, 6, 'qqq', 'high', 'failed', 'qqq', 'qqq', '2026-07-03 09:08:36', '2026-07-03 09:08:47', NULL),
(20, 10, 'hand articulation', 'high', 'passed', '1. ddd\r\n2. jj\r\n3., oddsadaa', 'no issues', '2026-07-04 06:03:35', '2026-07-04 16:47:46', NULL),
(18, 1, 'jhfsjhksfd', 'high', 'failed', 'aaa', 'aaa', '2026-06-29 16:55:49', '2026-06-30 04:01:18', NULL),
(17, 5, 'ddddd', 'high', 'failed', 'dddd', '21222', '2026-06-29 16:29:23', '2026-07-03 09:10:06', NULL),
(21, 10, 'lll', 'high', 'failed', '', '', '2026-07-04 12:09:49', '2026-07-04 12:09:51', NULL),
(22, 14, 'login', 'high', 'passed', '', '', '2026-07-04 15:13:52', '2026-07-10 15:04:17', NULL),
(23, 14, 'register for new acc', 'high', 'pending', 'register', 'register success', '2026-07-04 16:20:37', '2026-07-04 16:20:37', NULL),
(24, 10, 'aa', 'high', 'pending', '', '', '2026-07-04 16:32:54', '2026-07-04 16:32:54', 'attachment-1783182774250-731230822.png'),
(25, 12, 'mmmm', 'high', 'pending', '12343', 'fddaasd', '2026-07-05 05:38:42', '2026-07-05 05:38:42', 'attachment-1783229922683-87892397.png'),
(26, 18, 'Create operation', 'high', 'passed', '2345', '123414321', '2026-07-16 10:16:26', '2026-07-16 10:17:07', NULL),
(27, 18, 'Edit operation', 'high', 'passed', 'eqeqe', 'qweqqqqqq', '2026-07-16 10:16:35', '2026-07-16 10:17:16', NULL),
(28, 18, 'Delete Operation', 'high', 'failed', '234567890', '', '2026-07-16 10:16:45', '2026-07-16 10:17:46', NULL),
(29, 18, 'Update Operation', 'high', 'pending', 'as3d4567dsa8', 'aaaaa', '2026-07-16 10:17:00', '2026-07-16 10:17:00', NULL),
(30, 17, 'LOL feature', 'low', 'pending', '123', '456', '2026-07-16 10:18:22', '2026-07-16 10:18:22', NULL),
(31, 19, 'Login function', 'high', 'pending', '1. Input valid credentials\r\n2. CLick login\r\n', 'User logs in and redirect to the main page', '2026-07-16 14:13:34', '2026-07-16 14:13:34', NULL),
(32, 19, 'Register function', 'high', 'failed', '1. Click register acc\r\n2. Input valid info (name, email, password)\r\n3. click create account', 'account saved to database and redirect to login', '2026-07-16 14:14:29', '2026-07-16 14:30:31', NULL),
(33, 19, 'recover password', 'medium', 'passed', '11234567', '1234567', '2026-07-16 14:14:44', '2026-07-16 14:14:54', NULL),
(34, 20, 'debit card payment', 'medium', 'passed', 'pay with debit card', '111', '2026-07-16 14:15:29', '2026-07-16 15:05:15', NULL),
(35, 20, 'online qr payment', 'high', 'passed', 'wsedrftghyjj', 'redfghtjk', '2026-07-16 14:15:48', '2026-07-16 14:15:55', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `test_results`
--

DROP TABLE IF EXISTS `test_results`;
CREATE TABLE IF NOT EXISTS `test_results` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `test_case_id` int UNSIGNED NOT NULL,
  `status` enum('passed','failed','pending') NOT NULL,
  `actual_steps` text,
  `actual_result` text,
  `user_record` varchar(255) DEFAULT NULL,
  `attachment` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `test_results`
--

INSERT INTO `test_results` (`id`, `test_case_id`, `status`, `actual_steps`, `actual_result`, `user_record`, `attachment`, `created_at`) VALUES
(1, 19, 'failed', '', '', 'frieren', NULL, '2026-07-04 16:47:46'),
(2, 20, 'passed', '', 'hey', 'frieren', 'attachment-1783166927127-338603226.sql', '2026-07-04 16:47:46'),
(3, 18, 'failed', NULL, NULL, NULL, NULL, '2026-07-04 16:47:46'),
(4, 17, 'failed', '', '', 'frieren', NULL, '2026-07-04 16:47:46'),
(5, 21, 'failed', NULL, NULL, NULL, NULL, '2026-07-04 16:47:46'),
(6, 22, 'passed', 'step 1: do this', ' good', 'frieren', NULL, '2026-07-10 15:04:17'),
(7, 20, 'passed', ' aa', ' aaaa', 'frieren', NULL, '2026-07-10 15:05:44'),
(12, 27, 'passed', 'aaa', 'aaaa', 'test123', NULL, '2026-07-16 10:17:16'),
(11, 26, 'passed', '1212121', '11111', 'test123', NULL, '2026-07-16 10:17:07'),
(13, 28, 'failed', 'dajwlkdj ajdsjkajs ajakjak', 'Delete failed, didnt remove from database for some reason', 'test123', NULL, '2026-07-16 10:17:46'),
(14, 33, 'passed', '...', '......', 'test123', NULL, '2026-07-16 14:14:54'),
(15, 35, 'passed', '213wqs12', '12w12w12w21w', 'test123', NULL, '2026-07-16 14:15:55'),
(16, 34, 'failed', 'aa', 'aaaa', 'test123', NULL, '2026-07-16 14:16:05'),
(17, 32, 'passed', '1. Click register acc\r\n2. Input valid info (name, email, password)\r\n3. click create account', 'Account successfully saved to database and redirect to login page', 'test123', 'attachment-1784212007992-904478082.png', '2026-07-16 14:26:47'),
(18, 32, 'failed', '1. Click register acc\r\n2. Input valid info (name, email, password)\r\n3. click create account', 'Account successfully saved to database but did not redirect to login page', 'test123', NULL, '2026-07-16 14:28:17'),
(19, 32, 'passed', 'aa', 'aa', 'test123', NULL, '2026-07-16 14:29:13'),
(20, 32, 'failed', '1. Click register acc\r\n2. Input valid info (name, email, password)\r\n3. click create account', 'Account successfully saved to database but did not redirect to login page', 'test123', NULL, '2026-07-16 14:30:31'),
(21, 34, 'passed', 'a', '111', 'test123', NULL, '2026-07-16 15:05:15');

-- --------------------------------------------------------

--
-- Table structure for table `tickets`
--

DROP TABLE IF EXISTS `tickets`;
CREATE TABLE IF NOT EXISTS `tickets` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `test_case_id` int UNSIGNED NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text,
  `severity` enum('critical','high','medium','low') NOT NULL DEFAULT 'medium',
  `status` enum('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
  `raised_by` varchar(120) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `attachment` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_ticket_test` (`test_case_id`)
) ENGINE=MyISAM AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `tickets`
--

INSERT INTO `tickets` (`id`, `test_case_id`, `title`, `description`, `severity`, `status`, `raised_by`, `created_at`, `updated_at`, `attachment`) VALUES
(1, 3, '[TC-003] Logout clears session — failed', 'not good bruh, fix it now devs', 'critical', 'in_progress', 'nat', '2026-05-15 15:48:02', '2026-05-24 07:05:34', NULL),
(2, 9, '[TC-009] Articulation of HG — failed', 'jfkls;dsdsdsdssssdj;lfkjldjlskafjdlksfdjklfsjd', 'medium', 'in_progress', 'John PErsona', '2026-06-15 12:32:17', '2026-06-15 12:32:58', NULL),
(3, 5, '[TC-005] Remove item updates total — failed', 'gg app', 'medium', 'open', 'frieren', '2026-06-28 15:21:44', '2026-06-28 15:21:44', NULL),
(4, 19, '[TC-019] henshin — failed', '', 'medium', 'open', 'frieren', '2026-07-03 09:09:07', '2026-07-03 09:09:07', NULL),
(5, 20, '[TC-020] hand articulation — failed', 'failed lol', 'medium', 'open', 'nat', '2026-07-04 06:04:09', '2026-07-04 06:04:09', NULL),
(6, 21, '[TC-021] lll — failed', '', 'medium', 'in_progress', 'frieren', '2026-07-04 12:10:15', '2026-07-12 12:56:15', 'attachment-1783167015953-259145994.png'),
(8, 34, 'Payment unable to process with debit card', 'error ', 'high', 'open', 'test123', '2026-07-16 14:31:25', '2026-07-16 14:31:25', NULL),
(9, 32, '[TC-032] Register function — failed', 'Account saved to database but didnt redirect the user to login page', 'medium', 'open', 'test123', '2026-07-16 14:57:34', '2026-07-16 14:57:34', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `ticket_comments`
--

DROP TABLE IF EXISTS `ticket_comments`;
CREATE TABLE IF NOT EXISTS `ticket_comments` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ticket_id` int UNSIGNED NOT NULL,
  `author` varchar(120) NOT NULL DEFAULT '',
  `comment` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_comment_ticket` (`ticket_id`)
) ENGINE=MyISAM AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `ticket_comments`
--

INSERT INTO `ticket_comments` (`id`, `ticket_id`, `author`, `comment`, `created_at`) VALUES
(1, 2, 'Tester johnn', 'Will fix it', '2026-06-15 12:32:48'),
(2, 2, 'frieren', 'Done fixing, proceed with test again and report results', '2026-06-19 08:35:26'),
(3, 1, 'frieren', 'fixing pls wait', '2026-06-20 04:50:39'),
(4, 1, 'frieren', 'done fixing, proceed with testing again and report back', '2026-06-28 15:11:19'),
(5, 2, 'nat', 'sonnnn', '2026-06-28 15:24:54'),
(6, 6, 'frieren', 'hey hey not bad', '2026-07-12 12:52:40'),
(7, 6, 'frieren', 'kena pancing ke', '2026-07-12 14:40:24'),
(8, 9, 'nat', 'Alright, we\'ll fix it ASAP. Thanks', '2026-07-16 14:58:25'),
(9, 9, 'Rayyy', 'Found issue, code error, will fix it by tomorrow.', '2026-07-16 15:00:55');

-- --------------------------------------------------------

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
CREATE TABLE IF NOT EXISTS `user` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `email` varchar(50) NOT NULL,
  `user_password` varchar(255) NOT NULL,
  `profile_picture` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `user`
--

INSERT INTO `user` (`id`, `username`, `email`, `user_password`, `profile_picture`) VALUES
(1, 'nat', 'nat@mail.com', '$2b$10$8UZc9n2LM0M2OWtVvepOleyXit6ZB5pnhPG0hNhtrb4RQX.WCe8Kq', '1-1781705916892.jpg'),
(5, 'frieren', 'okk@mail.com', '$2b$10$1mdxCE3stXPuKvteRfLVP.HHsdreYhnLBw0UATLsMfxPaf8MK2Zs.', 'profile_picture-1784189655883-308429658.jpg'),
(6, 'Rayyy', 'ray@mail.com', '$2b$10$aCxg9bSUgIQuaWfLmk5N6eAEtr7xOtbGOUcfXzxi4fQc0alF9r27S', 'profile_picture-1784210916829-977464670.png'),
(7, 'joe', 'joe@mail.com', '$2b$10$Kcz9K1GRexmKz5u85F68qOQYgo8qCaYLgPRpJBEnXmwOcqFxsny7G', NULL),
(10, 'test123', 'test@gmail.com', '$2b$10$dJlmpSJtTornkZ6dRbbI2..mF45KK3PyKjN.xRDNN5wqypUOQGMFe', 'profile_picture-1784197401525-56285666.png');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `tickets`
--
ALTER TABLE `tickets` ADD FULLTEXT KEY `title` (`title`,`description`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
