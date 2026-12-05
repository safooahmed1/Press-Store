-- MySQL dump 10.13  Distrib 8.4.13, for Linux (x86_64)
--
-- Host: localhost    Database: press_store_handoff
-- ------------------------------------------------------
-- Server version	8.4.13-0ubuntu0.26.04.2

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `admins`
--

DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admins` (
  `admin_id` bigint unsigned NOT NULL,
  `phone` varchar(13) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `password_hash` varchar(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`admin_id`),
  UNIQUE KEY `admins_phone` (`phone`),
  CONSTRAINT `admins_phone_format` CHECK ((regexp_like(`phone`,_utf8mb4'^[+]201[0-9]{9}$',_utf8mb4'c') and (char_length(`phone`) = 13))),
  CONSTRAINT `admins_single_identity` CHECK ((`admin_id` = 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admins`
--

LOCK TABLES `admins` WRITE;
/*!40000 ALTER TABLE `admins` DISABLE KEYS */;
/*!40000 ALTER TABLE `admins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `brands`
--

DROP TABLE IF EXISTS `brands`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `brands` (
  `brand_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
  `version` bigint unsigned NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`brand_id`),
  UNIQUE KEY `brands_name` (`name`),
  CONSTRAINT `brands_name_present` CHECK ((char_length(trim(`name`)) > 0)),
  CONSTRAINT `brands_version_positive` CHECK ((`version` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `brands`
--

LOCK TABLES `brands` WRITE;
/*!40000 ALTER TABLE `brands` DISABLE KEYS */;
/*!40000 ALTER TABLE `brands` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cart_items`
--

DROP TABLE IF EXISTS `cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart_items` (
  `cart_item_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `cart_id` bigint unsigned NOT NULL,
  `variant_id` bigint unsigned NOT NULL,
  `quantity` tinyint unsigned NOT NULL,
  `current_unit_price_minor` bigint unsigned NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`cart_item_id`),
  UNIQUE KEY `cart_items_variant_unique` (`cart_id`,`variant_id`),
  KEY `cart_items_variant` (`variant_id`),
  CONSTRAINT `cart_items_cart` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`cart_id`) ON DELETE RESTRICT,
  CONSTRAINT `cart_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`variant_id`) ON DELETE RESTRICT,
  CONSTRAINT `cart_items_price` CHECK ((`current_unit_price_minor` <= 9007199254740991)),
  CONSTRAINT `cart_items_quantity` CHECK ((`quantity` between 1 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart_items`
--

LOCK TABLES `cart_items` WRITE;
/*!40000 ALTER TABLE `cart_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `cart_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `carts`
--

DROP TABLE IF EXISTS `carts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `carts` (
  `cart_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` bigint unsigned NOT NULL,
  `version` int unsigned NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`cart_id`),
  UNIQUE KEY `carts_customer_unique` (`customer_id`),
  CONSTRAINT `carts_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE RESTRICT,
  CONSTRAINT `carts_version_positive` CHECK ((`version` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `carts`
--

LOCK TABLES `carts` WRITE;
/*!40000 ALTER TABLE `carts` DISABLE KEYS */;
/*!40000 ALTER TABLE `carts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `catalog_curation_states`
--

DROP TABLE IF EXISTS `catalog_curation_states`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `catalog_curation_states` (
  `state_id` tinyint unsigned NOT NULL,
  `curation_version` int unsigned NOT NULL DEFAULT '1',
  PRIMARY KEY (`state_id`),
  CONSTRAINT `catalog_curation_singleton` CHECK ((`state_id` = 1)),
  CONSTRAINT `catalog_curation_version_positive` CHECK ((`curation_version` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `catalog_curation_states`
--

LOCK TABLES `catalog_curation_states` WRITE;
/*!40000 ALTER TABLE `catalog_curation_states` DISABLE KEYS */;
INSERT INTO `catalog_curation_states` VALUES (1,1);
/*!40000 ALTER TABLE `catalog_curation_states` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `category_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
  `image_path` varchar(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `version` bigint unsigned NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `categories_name` (`name`),
  CONSTRAINT `categories_image_present` CHECK ((char_length(`image_path`) > 0)),
  CONSTRAINT `categories_name_present` CHECK ((char_length(trim(`name`)) > 0)),
  CONSTRAINT `categories_version_positive` CHECK ((`version` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `customer_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `first_name` varchar(255) NOT NULL,
  `last_name` varchar(255) NOT NULL,
  `phone` varchar(13) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `password_hash` varchar(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `customers_phone` (`phone`),
  CONSTRAINT `customers_names_present` CHECK (((char_length(trim(`first_name`)) > 0) and (char_length(trim(`last_name`)) > 0))),
  CONSTRAINT `customers_phone_format` CHECK ((regexp_like(`phone`,_utf8mb4'^[+]201[0-9]{9}$',_utf8mb4'c') and (char_length(`phone`) = 13)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `hero_slides`
--

DROP TABLE IF EXISTS `hero_slides`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hero_slides` (
  `hero_slide_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `image_path` varchar(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `title` varchar(255) NOT NULL,
  `subtitle` varchar(500) NOT NULL,
  `button_text` varchar(100) NOT NULL,
  `button_link` varchar(2048) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `display_order` int unsigned NOT NULL,
  `version` int unsigned NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`hero_slide_id`),
  KEY `hero_active_order` (`is_active`,`display_order`,`hero_slide_id`),
  CONSTRAINT `hero_active` CHECK ((`is_active` in (0,1))),
  CONSTRAINT `hero_fields` CHECK (((char_length(trim(`title`)) > 0) and (char_length(trim(`subtitle`)) > 0) and (char_length(trim(`button_text`)) > 0))),
  CONSTRAINT `hero_order` CHECK ((`display_order` <= 10000)),
  CONSTRAINT `hero_version` CHECK ((`version` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hero_slides`
--

LOCK TABLES `hero_slides` WRITE;
/*!40000 ALTER TABLE `hero_slides` DISABLE KEYS */;
/*!40000 ALTER TABLE `hero_slides` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `homepage_states`
--

DROP TABLE IF EXISTS `homepage_states`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `homepage_states` (
  `state_id` tinyint unsigned NOT NULL,
  PRIMARY KEY (`state_id`),
  CONSTRAINT `homepage_singleton` CHECK ((`state_id` = 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `homepage_states`
--

LOCK TABLES `homepage_states` WRITE;
/*!40000 ALTER TABLE `homepage_states` DISABLE KEYS */;
INSERT INTO `homepage_states` VALUES (1);
/*!40000 ALTER TABLE `homepage_states` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migration_execution_states`
--

DROP TABLE IF EXISTS `migration_execution_states`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `migration_execution_states` (
  `migration_name` varchar(190) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `checksum` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `started_at` datetime(6) NOT NULL,
  PRIMARY KEY (`migration_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migration_execution_states`
--

LOCK TABLES `migration_execution_states` WRITE;
/*!40000 ALTER TABLE `migration_execution_states` DISABLE KEYS */;
/*!40000 ALTER TABLE `migration_execution_states` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migration_records`
--

DROP TABLE IF EXISTS `migration_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `migration_records` (
  `migration_name` varchar(190) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `checksum` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `applied_at` datetime(6) NOT NULL,
  PRIMARY KEY (`migration_name`),
  KEY `migration_records_applied_at` (`applied_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migration_records`
--

LOCK TABLES `migration_records` WRITE;
/*!40000 ALTER TABLE `migration_records` DISABLE KEYS */;
INSERT INTO `migration_records` VALUES ('auth_001_create_identities.sql','2d371661041139396e34d0cbf7b89d3140abea25d5ab3e7a9b0aac22b841630f','2026-12-05 20:20:41.246380'),('auth_002_create_sessions.sql','8f1a810f336a5bbc075dc7a767177e35af59e1204f8d93f9a3adea3686181705','2026-12-05 20:20:41.356633'),('cat_001_create_classifications.sql','7e76e3972050c2c68c7afb3750be717882ad6c0767b12818227144b99ba3515f','2026-12-05 20:20:41.465635'),('cat_002_create_products.sql','c16255f096fbf44d61d4d482c48086fb54b5cb842a092581fb3e6203f2fa3ad5','2026-12-05 20:20:41.551432'),('cat_003_create_images_variants.sql','0fd5ec7bc9201235d11822a6e29c8d92a5abf945a61c5675a10e9fdc7ed758ac','2026-12-05 20:20:41.691800'),('cat_004_create_curation_state.sql','603ce7bae80df7982adb63d36ef8ff3f0f5d3d38019fc1ca8cd6513da50f11d7','2026-12-05 20:20:41.750427'),('cat_005_add_curation_revision.sql','d70ea20e8fdbf36d27aaebe1ee67720920f40699b70c40e05aaf1bb86b2ad81b','2026-12-05 20:20:41.851597'),('fnd_000_create_migration_metadata.sql','24e63fab9dab754276bd22fa2bd07c011604e45a848d3297d4c1abe50a63da41','2026-12-05 20:20:41.112347'),('home_001_create_content.sql','3a92fd6eebb75f4b88ff8bd6bc73a8af8ed949ffc6096e229481630cbbfc58a9','2026-12-05 20:20:42.028311'),('persistent-cart_001_create_carts.sql','5e138e7a5c07866c02244e2f1dc29121654020fe99afa72e1f7ca687c8c9a192','2026-12-05 20:20:42.162344'),('set_001_create_store_settings.sql','7f892e2f07d09ca2ecb5ba24b81b7ca0465fb3dc48524dcdce8d4ff148d9cf04','2026-12-05 20:20:42.227934'),('store-orders_001_create_orders.sql','17d592ea232d70f9389b0884216c8e3f55f608ffa35c62b42c2d6fd4fecd5437','2026-12-05 20:20:42.347681'),('store-orders_002_create_items_idempotency.sql','26cfecfcc12ef7166a0ae73fd6b7af2961694a8652566615fc7580fd4c7909c7','2026-12-05 20:20:42.503137'),('store-orders_003_protect_order_history.sql','41bb7a7c2d3e4a8787c4328c5df35c58586e21b997045d49191395c22cf41778','2026-12-05 20:29:32.557486');
/*!40000 ALTER TABLE `migration_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_idempotency_records`
--

DROP TABLE IF EXISTS `order_idempotency_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_idempotency_records` (
  `customer_id` bigint unsigned NOT NULL,
  `idempotency_key_hash` binary(32) NOT NULL,
  `request_hash` binary(32) NOT NULL,
  `order_id` bigint unsigned NOT NULL,
  `created_at` datetime(6) NOT NULL,
  PRIMARY KEY (`customer_id`,`idempotency_key_hash`),
  UNIQUE KEY `order_idempotency_order` (`order_id`),
  KEY `order_idempotency_owner` (`order_id`,`customer_id`),
  CONSTRAINT `order_idempotency_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE RESTRICT,
  CONSTRAINT `order_idempotency_owner` FOREIGN KEY (`order_id`, `customer_id`) REFERENCES `orders` (`order_id`, `customer_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_idempotency_records`
--

LOCK TABLES `order_idempotency_records` WRITE;
/*!40000 ALTER TABLE `order_idempotency_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_idempotency_records` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER `order_idempotency_keep_snapshot` BEFORE UPDATE ON `order_idempotency_records` FOR EACH ROW SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order idempotency records are immutable' */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER `order_idempotency_keep_history` BEFORE DELETE ON `order_idempotency_records` FOR EACH ROW SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order idempotency history is retained' */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `order_item_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `position` smallint unsigned NOT NULL,
  `product_id` bigint unsigned DEFAULT NULL,
  `variant_id` bigint unsigned DEFAULT NULL,
  `product_name` varchar(255) NOT NULL,
  `color` varchar(100) NOT NULL,
  `size` varchar(100) NOT NULL,
  `quantity` tinyint unsigned NOT NULL,
  `base_unit_price_minor` bigint unsigned NOT NULL,
  `final_unit_price_minor` bigint unsigned NOT NULL,
  `discount_percent` decimal(5,2) NOT NULL,
  `line_subtotal_minor` bigint unsigned GENERATED ALWAYS AS ((`base_unit_price_minor` * `quantity`)) STORED,
  `line_total_minor` bigint unsigned GENERATED ALWAYS AS ((`final_unit_price_minor` * `quantity`)) STORED,
  `line_discount_minor` bigint unsigned GENERATED ALWAYS AS (((`base_unit_price_minor` - `final_unit_price_minor`) * `quantity`)) STORED,
  `created_at` datetime(6) NOT NULL,
  PRIMARY KEY (`order_item_id`),
  UNIQUE KEY `order_items_position` (`order_id`,`position`),
  KEY `order_items_product` (`product_id`),
  KEY `order_items_variant` (`variant_id`),
  CONSTRAINT `order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE RESTRICT,
  CONSTRAINT `order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE RESTRICT,
  CONSTRAINT `order_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`variant_id`) ON DELETE RESTRICT,
  CONSTRAINT `order_items_identity_pair` CHECK ((((`product_id` is null) and (`variant_id` is null)) or ((`product_id` is not null) and (`variant_id` is not null)))),
  CONSTRAINT `order_items_money` CHECK (((`base_unit_price_minor` between 1 and 9007199254740991) and (`final_unit_price_minor` <= `base_unit_price_minor`) and (`line_subtotal_minor` <= 9007199254740991) and (`line_total_minor` <= 9007199254740991) and (`discount_percent` between 0 and 100))),
  CONSTRAINT `order_items_position` CHECK ((`position` between 1 and 100)),
  CONSTRAINT `order_items_quantity` CHECK ((`quantity` between 1 and 99)),
  CONSTRAINT `order_items_text` CHECK (((char_length(trim(`product_name`)) > 0) and (char_length(trim(`color`)) > 0) and (char_length(trim(`size`)) > 0)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER `order_items_keep_snapshot` BEFORE UPDATE ON `order_items` FOR EACH ROW SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order item snapshots are immutable' */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER `order_items_keep_history` BEFORE DELETE ON `order_items` FOR EACH ROW SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order item history is retained' */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `order_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_number` varchar(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `customer_id` bigint unsigned NOT NULL,
  `payment_method` enum('cash','wallet_eg','instapay') CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `wallet_sender_number` varchar(16) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  `payment_status` enum('unpaid','payment_pending','paid') CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `fulfillment_status` enum('placed','prepared','delivered','cancelled') CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `subtotal_minor` bigint unsigned NOT NULL,
  `discount_minor` bigint unsigned NOT NULL,
  `total_minor` bigint unsigned NOT NULL,
  `version` int unsigned NOT NULL DEFAULT '1',
  `cash_expires_at` datetime(6) DEFAULT NULL,
  `paid_at` datetime(6) DEFAULT NULL,
  `verified_by_admin_id` bigint unsigned DEFAULT NULL,
  `prepared_at` datetime(6) DEFAULT NULL,
  `prepared_by_admin_id` bigint unsigned DEFAULT NULL,
  `delivered_at` datetime(6) DEFAULT NULL,
  `delivered_by_admin_id` bigint unsigned DEFAULT NULL,
  `cancelled_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`order_id`),
  UNIQUE KEY `orders_number_unique` (`order_number`),
  UNIQUE KEY `orders_owner` (`order_id`,`customer_id`),
  KEY `orders_verifier` (`verified_by_admin_id`),
  KEY `orders_preparer` (`prepared_by_admin_id`),
  KEY `orders_deliverer` (`delivered_by_admin_id`),
  KEY `orders_customer_history` (`customer_id`,`created_at`,`order_id`),
  KEY `orders_fulfillment` (`fulfillment_status`,`created_at`,`order_id`),
  KEY `orders_cash_expiry` (`payment_method`,`payment_status`,`cash_expires_at`,`fulfillment_status`,`order_id`),
  CONSTRAINT `orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE RESTRICT,
  CONSTRAINT `orders_deliverer` FOREIGN KEY (`delivered_by_admin_id`) REFERENCES `admins` (`admin_id`) ON DELETE RESTRICT,
  CONSTRAINT `orders_preparer` FOREIGN KEY (`prepared_by_admin_id`) REFERENCES `admins` (`admin_id`) ON DELETE RESTRICT,
  CONSTRAINT `orders_verifier` FOREIGN KEY (`verified_by_admin_id`) REFERENCES `admins` (`admin_id`) ON DELETE RESTRICT,
  CONSTRAINT `orders_cancel_audit` CHECK ((((`fulfillment_status` = _utf8mb4'cancelled') and (`payment_method` = _utf8mb4'cash') and (`payment_status` = _utf8mb4'unpaid') and (`cancelled_at` is not null) and (`cancelled_at` >= `cash_expires_at`) and (`cancelled_at` <= `updated_at`)) or ((`fulfillment_status` <> _utf8mb4'cancelled') and (`cancelled_at` is null)))),
  CONSTRAINT `orders_cash_expiry` CHECK ((((`payment_method` = _utf8mb4'cash') and (`payment_status` = _utf8mb4'unpaid') and (`cash_expires_at` is not null) and (`cash_expires_at` > `created_at`)) or (((`payment_method` <> _utf8mb4'cash') or (`payment_status` = _utf8mb4'paid')) and (`cash_expires_at` is null)))),
  CONSTRAINT `orders_cash_paid` CHECK (((`payment_method` <> _utf8mb4'cash') or (`payment_status` <> _utf8mb4'paid') or (`fulfillment_status` = _utf8mb4'delivered'))),
  CONSTRAINT `orders_delivery_audit` CHECK ((((`fulfillment_status` = _utf8mb4'delivered') and (`payment_status` = _utf8mb4'paid') and (`delivered_at` is not null) and (`delivered_by_admin_id` is not null) and (`delivered_at` >= `paid_at`) and (`delivered_at` <= `updated_at`)) or ((`fulfillment_status` <> _utf8mb4'delivered') and (`delivered_at` is null) and (`delivered_by_admin_id` is null)))),
  CONSTRAINT `orders_electronic_pending` CHECK (((`payment_status` <> _utf8mb4'payment_pending') or (`fulfillment_status` = _utf8mb4'placed'))),
  CONSTRAINT `orders_manual_verifier` CHECK ((((`payment_method` <> _utf8mb4'cash') and (`payment_status` = _utf8mb4'paid') and (`verified_by_admin_id` is not null)) or (((`payment_method` = _utf8mb4'cash') or (`payment_status` <> _utf8mb4'paid')) and (`verified_by_admin_id` is null)))),
  CONSTRAINT `orders_money` CHECK (((`subtotal_minor` <= 9007199254740991) and (`discount_minor` <= 9007199254740991) and (`total_minor` <= 9007199254740991) and (`subtotal_minor` = (`total_minor` + `discount_minor`)))),
  CONSTRAINT `orders_number_present` CHECK ((char_length(trim(`order_number`)) > 0)),
  CONSTRAINT `orders_payment_audit` CHECK ((((`payment_status` = _utf8mb4'paid') and (`paid_at` is not null) and (`paid_at` >= `created_at`) and (`paid_at` <= `updated_at`)) or ((`payment_status` <> _utf8mb4'paid') and (`paid_at` is null)))),
  CONSTRAINT `orders_payment_pair` CHECK ((((`payment_method` = _utf8mb4'cash') and (`payment_status` in (_utf8mb4'unpaid',_utf8mb4'paid'))) or ((`payment_method` <> _utf8mb4'cash') and (`payment_status` in (_utf8mb4'payment_pending',_utf8mb4'paid'))))),
  CONSTRAINT `orders_preparation_pair` CHECK ((((`prepared_at` is null) and (`prepared_by_admin_id` is null) and (`fulfillment_status` <> _utf8mb4'prepared')) or ((`prepared_at` is not null) and (`prepared_by_admin_id` is not null) and (`fulfillment_status` <> _utf8mb4'placed') and (`prepared_at` >= `created_at`) and (`prepared_at` <= `updated_at`) and ((`delivered_at` is null) or (`prepared_at` <= `delivered_at`)) and ((`cancelled_at` is null) or (`prepared_at` <= `cancelled_at`))))),
  CONSTRAINT `orders_time_order` CHECK ((`updated_at` >= `created_at`)),
  CONSTRAINT `orders_version_positive` CHECK ((`version` >= 1)),
  CONSTRAINT `orders_wallet` CHECK ((((`payment_method` = _utf8mb4'wallet_eg') and (`wallet_sender_number` is not null) and regexp_like(`wallet_sender_number`,_utf8mb4'^[+][1-9][0-9]{7,14}$',_utf8mb4'c')) or ((`payment_method` <> _utf8mb4'wallet_eg') and (`wallet_sender_number` is null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER `orders_keep_facts` BEFORE UPDATE ON `orders` FOR EACH ROW BEGIN
  IF NOT (NEW.order_id <=> OLD.order_id AND NEW.order_number <=> OLD.order_number
    AND NEW.customer_id <=> OLD.customer_id AND NEW.payment_method <=> OLD.payment_method
    AND NEW.wallet_sender_number <=> OLD.wallet_sender_number AND NEW.subtotal_minor <=> OLD.subtotal_minor
    AND NEW.discount_minor <=> OLD.discount_minor AND NEW.total_minor <=> OLD.total_minor
    AND NEW.created_at <=> OLD.created_at) THEN
    SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order facts are immutable';
  END IF;
  IF (OLD.paid_at IS NOT NULL AND NOT (NEW.paid_at <=> OLD.paid_at))
    OR (OLD.verified_by_admin_id IS NOT NULL AND NOT (NEW.verified_by_admin_id <=> OLD.verified_by_admin_id))
    OR (OLD.prepared_at IS NOT NULL AND NOT (NEW.prepared_at <=> OLD.prepared_at))
    OR (OLD.prepared_by_admin_id IS NOT NULL AND NOT (NEW.prepared_by_admin_id <=> OLD.prepared_by_admin_id))
    OR (OLD.delivered_at IS NOT NULL AND NOT (NEW.delivered_at <=> OLD.delivered_at))
    OR (OLD.delivered_by_admin_id IS NOT NULL AND NOT (NEW.delivered_by_admin_id <=> OLD.delivered_by_admin_id))
    OR (OLD.cancelled_at IS NOT NULL AND NOT (NEW.cancelled_at <=> OLD.cancelled_at))
    OR (OLD.cash_expires_at IS NULL AND NEW.cash_expires_at IS NOT NULL)
    OR (OLD.cash_expires_at IS NOT NULL AND NEW.cash_expires_at IS NOT NULL AND NOT (NEW.cash_expires_at <=> OLD.cash_expires_at)) THEN
    SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order audit facts are immutable';
  END IF;
  IF NOT (NEW.payment_status <=> OLD.payment_status AND NEW.fulfillment_status <=> OLD.fulfillment_status
    AND NEW.cash_expires_at <=> OLD.cash_expires_at AND NEW.paid_at <=> OLD.paid_at
    AND NEW.verified_by_admin_id <=> OLD.verified_by_admin_id AND NEW.prepared_at <=> OLD.prepared_at
    AND NEW.prepared_by_admin_id <=> OLD.prepared_by_admin_id AND NEW.delivered_at <=> OLD.delivered_at
    AND NEW.delivered_by_admin_id <=> OLD.delivered_by_admin_id AND NEW.cancelled_at <=> OLD.cancelled_at) THEN
    IF NEW.version <> OLD.version + 1 OR NEW.updated_at < OLD.updated_at THEN
      SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order transition requires next version and time';
    END IF;
  ELSEIF NEW.version <> OLD.version OR NOT (NEW.updated_at <=> OLD.updated_at) THEN
    SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order repeat must preserve audit version';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER `orders_keep_history` BEFORE DELETE ON `orders` FOR EACH ROW SIGNAL SQLSTATE '23000' SET MESSAGE_TEXT = 'Order history is retained' */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `product_images`
--

DROP TABLE IF EXISTS `product_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_images` (
  `product_image_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `image_path` varchar(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `slot` tinyint unsigned NOT NULL,
  PRIMARY KEY (`product_image_id`),
  UNIQUE KEY `product_images_order` (`product_id`,`slot`),
  UNIQUE KEY `product_images_path_unique` (`image_path`),
  CONSTRAINT `product_images_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE RESTRICT,
  CONSTRAINT `product_images_path` CHECK ((char_length(`image_path`) > 0)),
  CONSTRAINT `product_images_slot` CHECK ((`slot` between 0 and 3))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_images`
--

LOCK TABLES `product_images` WRITE;
/*!40000 ALTER TABLE `product_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_variants`
--

DROP TABLE IF EXISTS `product_variants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_variants` (
  `variant_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `color` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
  `size` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
  `is_available` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`variant_id`),
  UNIQUE KEY `product_variants_pair` (`product_id`,`color`,`size`),
  KEY `product_variants_filters` (`color`,`size`,`is_available`,`product_id`),
  KEY `product_variants_size` (`size`,`is_available`,`product_id`),
  CONSTRAINT `product_variants_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE RESTRICT,
  CONSTRAINT `product_variants_boolean` CHECK ((`is_available` in (0,1))),
  CONSTRAINT `product_variants_labels` CHECK (((char_length(trim(`color`)) > 0) and (char_length(trim(`size`)) > 0)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_variants`
--

LOCK TABLES `product_variants` WRITE;
/*!40000 ALTER TABLE `product_variants` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_variants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `product_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `category_id` bigint unsigned NOT NULL,
  `brand_id` bigint unsigned NOT NULL,
  `price_minor` bigint unsigned NOT NULL,
  `discount_percent` decimal(5,2) NOT NULL DEFAULT '0.00',
  `is_best_seller` tinyint(1) NOT NULL DEFAULT '0',
  `is_new_arrival` tinyint(1) NOT NULL DEFAULT '0',
  `version` bigint unsigned NOT NULL DEFAULT '1',
  `deleted_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`product_id`),
  KEY `products_category_price` (`category_id`,`deleted_at`,`price_minor`,`product_id`),
  KEY `products_brand_price` (`brand_id`,`deleted_at`,`price_minor`,`product_id`),
  KEY `products_public_price` (`deleted_at`,`price_minor`,`product_id`),
  CONSTRAINT `products_brand` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`brand_id`) ON DELETE RESTRICT,
  CONSTRAINT `products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE RESTRICT,
  CONSTRAINT `products_copy` CHECK (((char_length(trim(`name`)) > 0) and (char_length(trim(`description`)) > 0))),
  CONSTRAINT `products_discount` CHECK ((`discount_percent` between 0 and 100)),
  CONSTRAINT `products_flags` CHECK (((`is_best_seller` in (0,1)) and (`is_new_arrival` in (0,1)))),
  CONSTRAINT `products_price` CHECK ((`price_minor` between 1 and 9007199254740991)),
  CONSTRAINT `products_version` CHECK ((`version` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promotion_banners`
--

DROP TABLE IF EXISTS `promotion_banners`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotion_banners` (
  `placement` varchar(8) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `text` varchar(1000) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `version` int unsigned NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`placement`),
  CONSTRAINT `banners_active` CHECK ((`is_active` in (0,1))),
  CONSTRAINT `banners_placement` CHECK ((`placement` in (_utf8mb4'banner_1',_utf8mb4'banner_2'))),
  CONSTRAINT `banners_text` CHECK ((char_length(trim(`text`)) > 0)),
  CONSTRAINT `banners_version` CHECK ((`version` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promotion_banners`
--

LOCK TABLES `promotion_banners` WRITE;
/*!40000 ALTER TABLE `promotion_banners` DISABLE KEYS */;
/*!40000 ALTER TABLE `promotion_banners` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sessions` (
  `session_id_hash` binary(32) NOT NULL,
  `actor_type` enum('customer','admin') NOT NULL,
  `customer_id` bigint unsigned DEFAULT NULL,
  `admin_id` bigint unsigned DEFAULT NULL,
  `expires_at` datetime(6) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `last_seen_at` datetime(6) NOT NULL,
  PRIMARY KEY (`session_id_hash`),
  KEY `sessions_expiry` (`expires_at`),
  KEY `sessions_customer` (`customer_id`),
  KEY `sessions_admin` (`admin_id`),
  CONSTRAINT `sessions_admin_fk` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`admin_id`),
  CONSTRAINT `sessions_customer_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`),
  CONSTRAINT `sessions_actor_scope` CHECK ((((`actor_type` = _utf8mb4'customer') and (`customer_id` is not null) and (`admin_id` is null)) or ((`actor_type` = _utf8mb4'admin') and (`admin_id` is not null) and (`customer_id` is null)))),
  CONSTRAINT `sessions_time_order` CHECK (((`expires_at` > `created_at`) and (`last_seen_at` >= `created_at`)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `store_settings`
--

DROP TABLE IF EXISTS `store_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `store_settings` (
  `settings_id` tinyint unsigned NOT NULL,
  `store_name` varchar(255) NOT NULL,
  `store_phone` varchar(13) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `whatsapp_phone` varchar(13) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `wallet_eg_number` varchar(13) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `insta_pay_number` varchar(13) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `social_links` json NOT NULL,
  `version` int unsigned NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`settings_id`),
  CONSTRAINT `settings_instapay_phone` CHECK ((regexp_like(`insta_pay_number`,_utf8mb4'^[+]201[0-9]{9}$',_utf8mb4'c') and (char_length(`insta_pay_number`) = 13))),
  CONSTRAINT `settings_name` CHECK ((char_length(trim(`store_name`)) > 0)),
  CONSTRAINT `settings_singleton` CHECK ((`settings_id` = 1)),
  CONSTRAINT `settings_social_object` CHECK ((json_type(`social_links`) = _utf8mb4'OBJECT')),
  CONSTRAINT `settings_store_phone` CHECK ((regexp_like(`store_phone`,_utf8mb4'^[+]201[0-9]{9}$',_utf8mb4'c') and (char_length(`store_phone`) = 13))),
  CONSTRAINT `settings_version` CHECK ((`version` > 0)),
  CONSTRAINT `settings_wallet_phone` CHECK ((regexp_like(`wallet_eg_number`,_utf8mb4'^[+]201[0-9]{9}$',_utf8mb4'c') and (char_length(`wallet_eg_number`) = 13))),
  CONSTRAINT `settings_whatsapp_phone` CHECK ((regexp_like(`whatsapp_phone`,_utf8mb4'^[+]201[0-9]{9}$',_utf8mb4'c') and (char_length(`whatsapp_phone`) = 13)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `store_settings`
--

LOCK TABLES `store_settings` WRITE;
/*!40000 ALTER TABLE `store_settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `store_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'press_store_handoff'
--

--
-- Dumping routines for database 'press_store_handoff'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-05 22:31:13
