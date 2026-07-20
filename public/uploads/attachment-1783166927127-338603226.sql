-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Jul 03, 2026 at 08:07 AM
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
-- Database: `autoequip`
--

-- --------------------------------------------------------

--
-- Table structure for table `cart`
--

DROP TABLE IF EXISTS `cart`;
CREATE TABLE IF NOT EXISTS `cart` (
  `id` int NOT NULL,
  `customer_id` int NOT NULL,
  `product_id` int NOT NULL,
  `quantity` int NOT NULL DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
CREATE TABLE IF NOT EXISTS `orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `customer_name` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `customer_email` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `customer_name`, `customer_email`, `created_at`) VALUES
(1, 'John Doe', 'john@example.com', '2026-06-24 14:13:45'),
(2, 'Jane Smith', 'jane@example.com', '2026-06-24 14:13:45'),
(3, 'Michael Lee', 'michael@example.com', '2026-06-24 14:13:45'),
(4, 'John ok', 'john@example.com', '2026-06-30 14:13:45'),
(5, 'Jane notok', 'jane@example.com', '2026-06-29 14:13:45'),
(6, 'Michael kk', 'michael@example.com', '2026-07-01 14:13:45'),
(7, 'aa', 'aa@mail', '2026-07-03 07:36:55');

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `product_id` int NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `price` decimal(10,2) NOT NULL,
  `status` enum('Processing','Shipped','Completed','Cancelled') COLLATE utf8mb4_general_ci DEFAULT 'Processing',
  `tracking_status` varchar(30) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `product_id` (`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `order_items`
--

INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `quantity`, `price`, `status`, `tracking_status`) VALUES
(1, 1, 1, 2, 45.00, 'Completed', 'Delivered'),
(2, 2, 2, 1, 30.00, 'Shipped', NULL),
(3, 3, 3, 1, 55.00, 'Completed', NULL),
(4, 4, 1, 2, 45.00, 'Processing', ''),
(5, 5, 2, 1, 30.00, 'Completed', 'Delivered'),
(6, 6, 3, 1, 55.00, 'Processing', ''),
(7, 7, 4, 2, 11.00, 'Processing', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `order_tracking_logs`
--

DROP TABLE IF EXISTS `order_tracking_logs`;
CREATE TABLE IF NOT EXISTS `order_tracking_logs` (
  `log_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `tracking_number` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `status` varchar(30) COLLATE utf8mb4_general_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `order_id` (`order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=56 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `order_tracking_logs`
--

INSERT INTO `order_tracking_logs` (`log_id`, `order_id`, `tracking_number`, `status`, `description`, `created_at`) VALUES
(1, 1, NULL, 'Order Placed', 'Order successfully paid', '2026-04-25 16:25:00'),
(2, 1, NULL, 'To Ship', 'Seller ready to ship your parcel', '2026-04-25 17:25:00'),
(3, 1, NULL, 'Picked Up', 'Parcel picked up by Courier Service', '2026-04-26 10:25:00'),
(4, 1, NULL, 'In Transit', 'Parcel is arrived to Transit Centre', '2026-04-26 13:25:00'),
(5, 1, NULL, 'In Transit', 'Parcel is arrived to IDK Hub', '2026-04-27 07:25:00'),
(6, 2, NULL, 'Delivery', 'Out for delivery', '2026-04-27 10:25:00'),
(7, 2, NULL, 'Picked Up', 'Parcel picked up by Courier Service', '2026-07-01 14:48:22'),
(8, 1, NULL, 'To Ship', 'Seller ready to ship your parcel', '2026-07-01 14:54:47'),
(9, 1, NULL, 'Picked Up', 'Parcel picked up by Courier Service', '2026-07-01 14:59:10'),
(10, 1, NULL, 'Delivered', 'Package is received by customer', '2026-07-01 14:59:14'),
(51, 5, 'TRK-ORDER-5', 'To Ship', 'Seller ready to ship your parcel', '2026-07-02 12:42:27'),
(52, 5, 'TRK-ORDER-5', 'Picked Up', 'Parcel picked up by Courier Service', '2026-07-02 12:42:28'),
(53, 5, 'TRK-ORDER-5', 'In Transit', 'Parcel is arrived to Transit Centre', '2026-07-02 12:42:29'),
(54, 5, 'TRK-ORDER-5', 'Delivery', 'Out for delivery', '2026-07-02 12:42:30'),
(55, 5, 'TRK-ORDER-5', 'Delivered', 'Package is received by customer', '2026-07-02 12:42:31');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
CREATE TABLE IF NOT EXISTS `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `vendor_id` int NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `description` text COLLATE utf8mb4_general_ci,
  `image_url` varchar(500) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `stock` int NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `vendor_id` (`vendor_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `vendor_id`, `name`, `description`, `image_url`, `price`, `stock`, `created_at`) VALUES
(4, 2, 'ham', '11111', '/uploads/products/1783063571676-934278917.jpg', 11.00, 11, '2026-07-03 07:26:11'),
(5, 2, 'cigarette', 'smoke', '/uploads/products/1783065417874-982790681.jpg', 50.00, 100, '2026-07-03 07:56:57');

-- --------------------------------------------------------

--
-- Table structure for table `product_reviews`
--

DROP TABLE IF EXISTS `product_reviews`;
CREATE TABLE IF NOT EXISTS `product_reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `order_id` int NOT NULL,
  `rating` decimal(2,1) NOT NULL,
  `review_text` text COLLATE utf8mb4_general_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  KEY `fk_reviews_order` (`order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `product_reviews`
--

INSERT INTO `product_reviews` (`id`, `product_id`, `order_id`, `rating`, `review_text`, `created_at`) VALUES
(7, 2, 5, 5.0, 'good', '2026-07-02 12:43:14');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `email` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `password` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `role` enum('Buyer','Vendor','Admin') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'Buyer',
  `avatar` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `phone` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `name`, `email`, `password`, `role`, `avatar`, `created_at`, `phone`) VALUES
(20, 'zzz', 'zzz', 'zzz@mail', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', 'Vendor', NULL, '2026-07-03 07:25:43', NULL),
(21, 'nc', 'nc', 'nc@mail', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', 'Vendor', NULL, '2026-07-03 07:33:05', NULL),
(22, 'aa', 'aa', 'aa@mail', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', 'Buyer', NULL, '2026-07-03 07:35:55', NULL),
(23, 'nat', 'nat', 'nat@mail', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', 'Vendor', NULL, '2026-07-03 08:02:57', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `user_addresses`
--

DROP TABLE IF EXISTS `user_addresses`;
CREATE TABLE IF NOT EXISTS `user_addresses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `address` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `vendor_profile`
--

DROP TABLE IF EXISTS `vendor_profile`;
CREATE TABLE IF NOT EXISTS `vendor_profile` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `name` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `store_name` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `business_registration_no` varchar(100) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `address` text COLLATE utf8mb4_general_ci,
  `description` text COLLATE utf8mb4_general_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `user_id` (`user_id`),
  UNIQUE KEY `business_registration_no` (`business_registration_no`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `vendor_profile`
--

INSERT INTO `vendor_profile` (`id`, `user_id`, `name`, `email`, `store_name`, `business_registration_no`, `address`, `description`, `created_at`, `updated_at`) VALUES
(2, 20, 'zzz', 'zzz@mail', 'zzz', '1234', 'zzzzzz', 'zzzz', '2026-07-03 07:25:43', '2026-07-03 07:56:22'),
(3, 21, 'nc', 'nc@mail', 'big dih', '12345678', 'joadj aojd ojadoadowiwhawdhlawui d', 'aaaaaaaaaaaaaaaaaaaaaa', '2026-07-03 07:33:05', '2026-07-03 07:41:13'),
(4, 23, 'nat', 'nat@mail', NULL, NULL, NULL, NULL, '2026-07-03 08:02:57', '2026-07-03 08:02:57');
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
