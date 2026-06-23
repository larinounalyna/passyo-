-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jun 23, 2026 at 12:43 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `passyo`
--

-- --------------------------------------------------------

--
-- Table structure for table `attachments`
--

CREATE TABLE `attachments` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `quantity` double DEFAULT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `conductor_name` varchar(255) DEFAULT NULL,
  `is_validated` tinyint(1) NOT NULL DEFAULT 0,
  `sketch_url` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `created_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `action` varchar(255) NOT NULL,
  `resource_type` varchar(100) DEFAULT NULL,
  `resource_id` int(11) DEFAULT NULL,
  `ip_address` varchar(50) DEFAULT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `avenants`
--

CREATE TABLE `avenants` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `price_impact` double NOT NULL DEFAULT 0,
  `planning_impact` int(11) NOT NULL DEFAULT 0,
  `signatures` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `created_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `calendar_events`
--

CREATE TABLE `calendar_events` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `start_dt` datetime NOT NULL,
  `end_dt` datetime NOT NULL,
  `event_type` varchar(100) DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `chat_messages`
--

CREATE TABLE `chat_messages` (
  `id` int(11) NOT NULL,
  `session_id` int(11) NOT NULL,
  `role` varchar(50) NOT NULL,
  `content` text NOT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chat_messages`
--

INSERT INTO `chat_messages` (`id`, `session_id`, `role`, `content`, `created_at`) VALUES
(1, 1, 'user', 'hi', '2026-06-22 02:27:13'),
(2, 1, 'assistant', 'I received your query about: \'hi\'. I\'m currently in local fallback mode — in production I connect to your site-specific RAG database to answer project queries. Please configure HF_TOKEN and HF_SPACE_ID in .env to enable the full AI assistant.', '2026-06-22 02:27:13'),
(6, 4, 'user', 'hi', '2026-06-22 14:40:06'),
(7, 4, 'assistant', 'Error contacting AI model: HTTPSConnectionPool(host=\'your-space.hf.space\', port=443): Max retries exceeded with url: /run/predict (Caused by ConnectTimeoutError(<urllib3.connection.HTTPSConnection object at 0x000001EC7AD27230>, \'Connection to your-space.hf.space timed out. (connect timeout=60)\'))', '2026-06-22 14:41:09'),
(8, 4, 'user', 'hi', '2026-06-22 14:47:45'),
(9, 4, 'assistant', 'Error contacting AI model: 405 Client Error: Method Not Allowed for url: https://lyyyyyyyyyyyynnnnnn-patio.hf.space/', '2026-06-22 14:47:46'),
(10, 5, 'user', 'hi', '2026-06-22 15:21:10'),
(11, 5, 'assistant', 'Error contacting AI model: 404 Client Error: Not Found for url: https://lyyyyyyyyyyyynnnnnn-patio.hf.space/chatbot', '2026-06-22 15:21:11'),
(12, 5, 'user', 'hi', '2026-06-22 15:48:58'),
(13, 5, 'assistant', 'Error contacting AI model: Cannot find a function with `api_name`: /chatbot.', '2026-06-22 15:49:01'),
(14, 6, 'user', 'hi', '2026-06-22 15:58:08'),
(15, 6, 'assistant', 'Hi, how can I assist you using the provided context from the concrete pipe website and other related links?', '2026-06-22 15:58:12'),
(16, 6, 'user', 'permis de construire en algerie', '2026-06-22 15:58:34'),
(17, 6, 'assistant', 'Pour le permis de construire en Algérie, la personne intéressée peut consulter jusqu\'à l\'expiration d\'un délai d\'un (1) an et d\'un mois à compter de la date de notification de l\'arrêté du permis de construire tous les documents graphiques du dossier de la demande au siège de l\'assemblée populaire communale.', '2026-06-22 15:58:36'),
(18, 6, 'user', 'fondations', '2026-06-22 15:59:03'),
(19, 6, 'assistant', 'Les systèmes de fondations doivent être réalisés selon les méthodes et les dispositions techniques contenues dans les DTR en vigueur. Les fondations superficielles doivent tenir compte de l\'application à la résistance (limite) du sol Ql (Contrainte de rupture au poinçonnement) d\'un coefficient de sécurité global égal à 2,0. Les fondations profondes doivent être dimensionnées en conformité avec les DTR de conception et de calcul en vigueur. \n\nIl est également important de prendre en compte la stabilité de la pente pour la construction sur des terrains en pente et de réaliser les déblais sur la base d’une étude de stabilité de la pente. La capacité portante ainsi que la stabilité des fondations du bâtiment doivent être assurées. \n\nDes recommandations spécifiques sont également données pour l\'implantation d\'un bloc de bâtiment en tête d\'un terrain ou sur sa pente, et pour les cas de discontinuités telles que fractures ou changements brusques de pente.', '2026-06-22 15:59:27'),
(20, 7, 'user', 'What are the top 3 risks this week?', '2026-06-22 15:59:47'),
(21, 7, 'assistant', 'Based on the provided context, the top 3 risks are:\n\n1. Contamination of well water by bacteria and nitrates leaching through the soil.\n2. Respiratory and eye problems in animals, and corrosion in buildings, caused by ammonia and other gases in poorly ventilated structures.\n3. Eutrophication and nitrate poisoning in water bodies, caused by increased nutrient levels from livestock waste runoff and discharge.', '2026-06-22 16:00:10'),
(22, 7, 'user', 'combiens coute le permis de construire en algerie', '2026-06-22 16:01:10'),
(23, 7, 'assistant', 'Le coût du permis de construire en Algérie varie en fonction de la nature de la construction et de la surface cumulée des planchers. Voici quelques tarifs mentionnés dans le texte :\n\n* Pour les constructions à usage mixte (habitation + commerce), un surplus de 200 DA/m2 de la surface plancher à usage commercial est ajouté à la taxe.\n* Pour la modification d’une construction, la taxe s’applique sur la surface cumulée des planchers des parties rajoutées ou ayant changé de vocation.\n* Pour le renouvellement des permis de construire et les permis de construire portant sur des modifications réduisant la surface cumulée des planchers, la taxe est de : 5.000 DA.\n* Pour la réalisation des murs de clôture, la taxe est de : 75 DA/mètre linéaire.\n* Pour les travaux d’aménagement intérieur ou extérieur ou les modifications qui ne changent pas la nature ou la vocation de la construction, la taxe est de : 5.000 DA.\n\nIl est également mentionné que pour les permis de construire portant sur des constructions à usage d’habitation aidées par l’Etat englobant des espaces à usage commercial et/ou services et /ou logement promotionnel libre, la taxe est calculée en fonction des tarifs fixés ci-dessus, comptabilisant uniquement la surface cumulée des planchers à usage commercial et/ou services et/ou logement promotionnel libre.\n\nEn revanche, pour les permis de démolir, le tarif de la taxe est fixé à 300 DA par mètre carré (m2) de la surface cumulée des planchers de la construction à démolir ou à 75 DA/ml pour les clôtures.', '2026-06-22 16:01:18'),
(24, 8, 'user', 'what is the best construction in the world', '2026-06-22 16:20:34'),
(25, 8, 'assistant', 'The provided context does not explicitly state what the \"best construction in the world\" is. However, it does mention that \"Well-constructed streets with strong foundations are more durable and can adapt and react to geologic, hydrologic, and seismic effects.\" It also emphasizes the importance of using \"Quality materials and construction practices that account for the local context\" to increase the lifespan and usability of the street. \n\nThe context provides various examples of street projects from around the world, but it does not rank or compare them to determine the \"best\" construction. It appears to focus on promoting best practices and providing guidance for designing and building streets, rather than identifying a single exemplary construction project.', '2026-06-22 16:20:36'),
(26, 9, 'user', 'hi', '2026-06-22 20:30:37'),
(27, 9, 'assistant', 'Hi, how can I assist you using the provided context?', '2026-06-22 20:30:43'),
(28, 10, 'user', 'hi', '2026-06-22 21:21:26'),
(29, 10, 'assistant', 'Hello', '2026-06-22 21:21:41'),
(30, 10, 'user', 'how are you?', '2026-06-22 21:24:38'),
(31, 10, 'assistant', 'I don\'t have information about my well-being or emotions in the given context. The context appears to be related to urban planning, architecture, and design, with no personal information about me.', '2026-06-22 21:24:43'),
(32, 11, 'user', 'hhi', '2026-06-23 04:47:10'),
(33, 11, 'assistant', 'Hilton Head Island, SC 29926-2766', '2026-06-23 04:47:14'),
(34, 11, 'user', 'hi', '2026-06-23 04:47:19'),
(35, 11, 'assistant', 'Hello', '2026-06-23 04:47:21'),
(36, 12, 'user', 'hi', '2026-06-23 05:39:01'),
(37, 12, 'assistant', 'Hello', '2026-06-23 05:39:04'),
(38, 13, 'user', 'hello', '2026-06-23 05:55:02'),
(39, 13, 'assistant', 'Hello', '2026-06-23 05:55:03'),
(40, 13, 'user', 'combiens coute le permis de construire en algerie', '2026-06-23 05:55:20'),
(41, 13, 'assistant', 'Le coût du permis de construire en Algérie varie en fonction de la nature de la construction et de la surface cumulée des planchers. Voici quelques tarifs mentionnés dans le texte :\n\n* Pour les constructions à usage mixte (habitation + commerce), un surplus de 200 DA/m2 de la surface plancher à usage commercial est ajouté à la taxe.\n* Pour la modification d’une construction, la taxe s’applique sur la surface cumulée des planchers des parties rajoutées ou ayant changé de vocation.\n* Pour le renouvellement des permis de construire et les permis de construire portant sur des modifications réduisant la surface cumulée des planchers, la taxe est de :\n + 25 000 DA (pour les constructions à usage d’habitation aidées par l’Etat)\n + 5 000 DA (pour les constructions à usage mixte)\n* Pour la réalisation des murs de clôture, la taxe est de :\n + 100 DA/mètre linéaire (pour les constructions à usage d’habitation aidées par l’Etat)\n + 75 DA/mètre linéaire (pour les constructions à usage mixte)\n* Pour les travaux d’aménagement intérieur ou extérieur ou les modifications qui ne changent pas la nature ou la vocation de la construction, la taxe est de 5 000 DA.\n\nIl est important de noter que ces tarifs peuvent varier en fonction du découpage territorial et que d’autres frais peuvent s’appliquer. Il est recommandé de consulter les autorités compétentes pour obtenir des informations plus précises et à jour.', '2026-06-23 05:55:27'),
(42, 14, 'user', 'hi', '2026-06-23 10:01:32'),
(43, 14, 'assistant', 'Hi, how can I assist you using the provided context from http://www.concrete-pipe.org and other listed organizations and texts?', '2026-06-23 10:01:37'),
(44, 14, 'user', 'hi', '2026-06-23 10:14:33'),
(45, 14, 'assistant', 'Hello', '2026-06-23 10:14:35'),
(46, 14, 'user', 'hi', '2026-06-23 10:15:02'),
(47, 14, 'assistant', 'Hi, how can I assist you using the provided context from http://www.concrete-pipe.org and other listed organizations and texts?', '2026-06-23 10:15:04'),
(48, 14, 'user', 'Hi', '2026-06-23 10:15:43'),
(49, 14, 'assistant', 'Hello. How can I assist you based on the provided context about Island Press, urban planning, and hazard management?', '2026-06-23 10:16:26');

-- --------------------------------------------------------

--
-- Table structure for table `chat_sessions`
--

CREATE TABLE `chat_sessions` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `title` varchar(255) DEFAULT 'New Chat',
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chat_sessions`
--

INSERT INTO `chat_sessions` (`id`, `user_id`, `title`, `created_at`, `updated_at`) VALUES
(1, 1, 'Passyo Assistant', '2026-06-22 02:27:13', '2026-06-22 02:27:13'),
(2, 1, 'Passyo Assistant', '2026-06-22 14:20:57', '2026-06-22 14:20:57'),
(3, 1, 'Passyo Assistant', '2026-06-22 14:26:22', '2026-06-22 14:26:22'),
(4, 1, 'Passyo Assistant', '2026-06-22 14:36:59', '2026-06-22 14:47:46'),
(5, 1, 'Passyo Assistant', '2026-06-22 15:21:10', '2026-06-22 15:49:01'),
(6, 1, 'Passyo Assistant', '2026-06-22 15:58:08', '2026-06-22 15:59:27'),
(7, 1, 'Passyo Assistant', '2026-06-22 15:59:47', '2026-06-22 16:01:18'),
(8, 1, 'Passyo Assistant', '2026-06-22 16:20:34', '2026-06-22 16:20:36'),
(9, 1, 'Passyo Assistant', '2026-06-22 20:30:37', '2026-06-22 20:30:43'),
(10, 1, 'Passyo Assistant', '2026-06-22 21:21:26', '2026-06-22 21:24:43'),
(11, 2, 'Passyo Assistant', '2026-06-23 04:47:10', '2026-06-23 04:47:21'),
(12, 1, 'Passyo Assistant', '2026-06-23 05:39:01', '2026-06-23 05:39:04'),
(13, 1, 'Passyo Assistant', '2026-06-23 05:55:01', '2026-06-23 05:55:27'),
(14, 2, 'Passyo Assistant', '2026-06-23 10:01:32', '2026-06-23 10:16:26');

-- --------------------------------------------------------

--
-- Table structure for table `companies`
--

CREATE TABLE `companies` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `registration_number` varchar(100) DEFAULT NULL,
  `industry` varchar(100) DEFAULT NULL,
  `size` varchar(50) DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `logo_url` varchar(500) DEFAULT NULL,
  `owner_user_id` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `deadline_flags`
--

CREATE TABLE `deadline_flags` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `severity` varchar(50) NOT NULL,
  `message` varchar(500) NOT NULL,
  `days_remaining` int(11) DEFAULT NULL,
  `progress_at_flag` double DEFAULT NULL,
  `is_dismissed` tinyint(1) NOT NULL DEFAULT 0,
  `triggered_at` datetime DEFAULT current_timestamp(),
  `dismissed_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `email_verifications`
--

CREATE TABLE `email_verifications` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `code` varchar(10) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `email_verifications`
--

INSERT INTO `email_verifications` (`id`, `user_id`, `code`, `expires_at`, `used`, `created_at`) VALUES
(1, 1, '702055', '2026-06-22 02:22:41', 1, '2026-06-22 02:07:41'),
(2, 1, '121021', '2026-06-22 02:23:28', 1, '2026-06-22 02:08:28'),
(3, 2, '079268', '2026-06-22 03:01:12', 1, '2026-06-22 02:46:12'),
(4, 3, '768859', '2026-06-23 10:14:09', 1, '2026-06-23 09:59:09');

-- --------------------------------------------------------

--
-- Table structure for table `invitations`
--

CREATE TABLE `invitations` (
  `id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `invited_by` int(11) NOT NULL,
  `invited_email` varchar(255) NOT NULL,
  `role_slug` varchar(100) DEFAULT NULL,
  `token` varchar(255) NOT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'pending',
  `expires_at` datetime NOT NULL,
  `accepted_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `type` varchar(100) NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` varchar(1000) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `user_id`, `type`, `title`, `message`, `is_read`, `metadata`, `created_at`) VALUES
(1, 2, 'team_invitation', 'Added to a team', 'You have been added to team \'architecture team\'.', 0, '{\"team_id\": 1}', '2026-06-22 12:23:01'),
(2, 2, 'team_invitation', 'Added to a team', 'You have been added to team \'civil engineering team\'.', 0, '{\"team_id\": 2}', '2026-06-22 16:05:10'),
(3, 1, 'team_invitation', 'Project team invitation', 'Your team \'architecture team\' has been invited to join project \'uhwoi\'.', 0, '{\"project_id\": 1, \"team_id\": 1, \"token\": \"dzyNXx6QpEZWacZWiZdaWDAJQBbwyKogIJ8BxtAGvAY\"}', '2026-06-23 05:12:13'),
(4, 1, 'team_invitation', 'Project team invitation', 'Your team \'civil engineering team\' has been invited to join project \'uhwoi\'.', 0, '{\"project_id\": 1, \"team_id\": 2, \"token\": \"BKLEHSyGpgSGgI2b3N0zMwkIERlFouK8w5YwP_fZerM\"}', '2026-06-23 05:12:13'),
(5, 1, 'team_invitation', 'Project team invitation', 'Your team \'architecture team\' has been invited to join project \'uhwoi\'.', 0, '{\"project_id\": 2, \"team_id\": 1, \"token\": \"AgYhmtQCvIPAiR3Pg0h2WlDlyG304hPJIJtblJBRH98\"}', '2026-06-23 05:12:24'),
(6, 1, 'team_invitation', 'Project team invitation', 'Your team \'civil engineering team\' has been invited to join project \'uhwoi\'.', 0, '{\"project_id\": 2, \"team_id\": 2, \"token\": \"g_jnHNukSOB1sKRBLryafmzmd0vcyhEIBLpH4t64oYw\"}', '2026-06-23 05:12:24'),
(7, 1, 'team_invitation', 'Project team invitation', 'Your team \'architecture team\' has been invited to join project \'dfghj\'.', 0, '{\"project_id\": 3, \"team_id\": 1, \"token\": \"o1icrBgEhALpW15mpdCMEc5wKdkHfhuTYjlOskx95MY\"}', '2026-06-23 05:14:51'),
(8, 1, 'team_invitation', 'Project team invitation', 'Your team \'civil engineering team\' has been invited to join project \'dfghj\'.', 0, '{\"project_id\": 3, \"team_id\": 2, \"token\": \"OmMQVJDjISwGYT-YKBf6gP6o4kpIltasV3xwiZMi7fY\"}', '2026-06-23 05:14:52'),
(9, 1, 'team_invitation', 'Project team invitation', 'Your team \'architecture team\' has been invited to join project \'fgh\'.', 0, '{\"project_id\": 4, \"team_id\": 1, \"token\": \"8Hg2YwLW1Qqg9jsUq4KEazCfhLEjSL4UpTXWfyDgZoY\"}', '2026-06-23 05:20:45'),
(10, 1, 'team_invitation', 'Project team invitation', 'Your team \'architecture team\' has been invited to join project \'hhh\'.', 0, '{\"project_id\": 5, \"team_id\": 1, \"token\": \"MTbAkXe9295TOzmqs6qx1c3nqYrrN29QeIq4jfIWY6k\"}', '2026-06-23 05:27:25'),
(11, 1, 'team_invitation', 'Project team invitation', 'Your team \'civil engineering team\' has been invited to join project \'hhh\'.', 0, '{\"project_id\": 5, \"team_id\": 2, \"token\": \"4Rui2n0h95CJ19KfdOaXLuWrjKW9MysoBh3O0WxfAdA\"}', '2026-06-23 05:27:25'),
(12, 1, 'team_invitation', 'Project team invitation', 'Your team \'architecture team\' has been invited to join project \'hhu\'.', 0, '{\"project_id\": 6, \"team_id\": 1, \"token\": \"LWCR2vkFAN8Q4iJaDnUkszFXilbjB_Oy5l2lpLGljnk\"}', '2026-06-23 05:36:29'),
(13, 1, 'team_invitation', 'Project team invitation', 'Your team \'civil engineering team\' has been invited to join project \'hhu\'.', 0, '{\"project_id\": 6, \"team_id\": 2, \"token\": \"HVP91morzed_HmfYRQ0HKooW3skvQtpUSPT9zavH6nQ\"}', '2026-06-23 05:36:30'),
(14, 2, 'team_invitation', 'Added to a team', 'You have been added to team \'hhh\'.', 0, '{\"team_id\": 3}', '2026-06-23 05:54:11');

-- --------------------------------------------------------

--
-- Table structure for table `permissions`
--

CREATE TABLE `permissions` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `description` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `permissions`
--

INSERT INTO `permissions` (`id`, `name`, `slug`, `description`) VALUES
(1, 'Create projects', 'create_project', 'Create projects'),
(2, 'Edit projects details', 'edit_project', 'Edit projects details'),
(3, 'Delete projects', 'delete_project', 'Delete projects'),
(4, 'View project details', 'view_project', 'View project details'),
(5, 'Create, update, delete teams and manage members', 'manage_team', 'Create, update, delete teams and manage members'),
(6, 'View team configuration and members', 'view_team', 'View team configuration and members'),
(7, 'Create tasks within projects', 'create_task', 'Create tasks within projects'),
(8, 'Edit or re-assign tasks', 'edit_task', 'Edit or re-assign tasks'),
(9, 'Delete tasks', 'delete_task', 'Delete tasks'),
(10, 'View tasks', 'view_task', 'View tasks'),
(11, 'Generate and approve billing situations', 'generate_invoices', 'Generate and approve billing situations'),
(12, 'View project budget and financial reports', 'access_financial', 'View project budget and financial reports'),
(13, 'Manage company profile and billing settings', 'manage_company_settings', 'Manage company profile and billing settings'),
(14, 'Approve daily, weekly or inspection reports', 'approve_reports', 'Approve daily, weekly or inspection reports');

-- --------------------------------------------------------

--
-- Table structure for table `professionals`
--

CREATE TABLE `professionals` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `profession` varchar(100) NOT NULL,
  `experience_years` int(11) DEFAULT NULL,
  `specialization` varchar(255) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `linkedin_url` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `professionals`
--

INSERT INTO `professionals` (`id`, `user_id`, `first_name`, `last_name`, `profession`, `experience_years`, `specialization`, `bio`, `phone`, `location`, `linkedin_url`, `created_at`) VALUES
(1, 1, 'Lyna', 'Larinouna', 'architect', 4, 'BIM', NULL, '+213558065072', NULL, NULL, '2026-06-22 02:07:41'),
(2, 2, 'Lyna', 'Larinouna', 'electrical_engineer', 4, 'BIM', NULL, '+213558065072', NULL, NULL, '2026-06-22 02:46:12'),
(3, 3, 'Lyna', 'Larinouna', 'structural_engineer', 2, 'BIM', NULL, NULL, NULL, NULL, '2026-06-23 09:59:09');

-- --------------------------------------------------------

--
-- Table structure for table `projects`
--

CREATE TABLE `projects` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `budget` double DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'active',
  `progress` double NOT NULL DEFAULT 0,
  `budget_used` double NOT NULL DEFAULT 0,
  `late_by_days` int(11) NOT NULL DEFAULT 0,
  `maitre_oeuvre` varchar(255) DEFAULT NULL,
  `maitre_ouvrage` varchar(255) DEFAULT NULL,
  `entreprise_realisation` varchar(255) DEFAULT NULL,
  `construction_system` varchar(255) DEFAULT NULL,
  `company_id` int(11) DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `project_chef_id` int(11) DEFAULT NULL,
  `estimated_cost` double DEFAULT NULL,
  `estimated_duration_days` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `projects`
--

INSERT INTO `projects` (`id`, `name`, `description`, `location`, `budget`, `start_date`, `end_date`, `status`, `progress`, `budget_used`, `late_by_days`, `maitre_oeuvre`, `maitre_ouvrage`, `entreprise_realisation`, `construction_system`, `company_id`, `created_by`, `project_chef_id`, `estimated_cost`, `estimated_duration_days`, `created_at`, `updated_at`) VALUES
(1, 'uhwoi', 'hhioo', 'yghiferr', 344, '2026-06-25', '2026-07-02', 'active', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, 1, 1, NULL, NULL, '2026-06-23 05:12:13', '2026-06-23 05:12:13'),
(2, 'uhwoi', 'hhioo', 'yghiferr', 344, '2026-06-25', '2026-07-02', 'active', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, 1, 1, NULL, NULL, '2026-06-23 05:12:24', '2026-06-23 05:12:24'),
(3, 'dfghj', 'jijij', 'jihhs', 3765, '2026-06-25', '2026-07-02', 'active', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, 1, 1, NULL, NULL, '2026-06-23 05:14:51', '2026-06-23 05:14:51'),
(4, 'fgh', 'g4gf', 'gh', 6, '2026-06-19', '2026-07-10', 'active', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, 1, 1, NULL, NULL, '2026-06-23 05:20:45', '2026-06-23 05:20:45'),
(5, 'hhh', 'ni', 'a', 4, '2026-07-02', '2026-07-10', 'active', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, 1, 1, NULL, NULL, '2026-06-23 05:27:25', '2026-06-23 05:27:25'),
(6, 'hhu', 'd', 'e', 3, '2026-07-10', '2026-07-12', 'active', 0, 0, 0, NULL, NULL, NULL, NULL, NULL, 1, 1, NULL, NULL, '2026-06-23 05:36:29', '2026-06-23 05:36:29');

-- --------------------------------------------------------

--
-- Table structure for table `project_files`
--

CREATE TABLE `project_files` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `filename` varchar(255) NOT NULL,
  `file_type` varchar(50) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_size` int(11) DEFAULT NULL,
  `parsed_summary` text DEFAULT NULL,
  `estimated_cost` double DEFAULT NULL,
  `estimated_duration_days` int(11) DEFAULT NULL,
  `uploaded_by` int(11) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `project_members`
--

CREATE TABLE `project_members` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `role` varchar(100) DEFAULT NULL,
  `joined_at` datetime DEFAULT current_timestamp(),
  `is_chef` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `project_members`
--

INSERT INTO `project_members` (`id`, `project_id`, `user_id`, `role`, `joined_at`, `is_chef`) VALUES
(1, 1, 1, 'project_chef', '2026-06-23 05:12:13', 0),
(2, 2, 1, 'project_chef', '2026-06-23 05:12:24', 0),
(3, 3, 1, 'project_chef', '2026-06-23 05:14:51', 0),
(4, 4, 1, 'project_chef', '2026-06-23 05:20:45', 0),
(5, 5, 1, 'project_chef', '2026-06-23 05:27:25', 0),
(6, 6, 1, 'project_chef', '2026-06-23 05:36:29', 0);

-- --------------------------------------------------------

--
-- Table structure for table `project_team_invitations`
--

CREATE TABLE `project_team_invitations` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `team_id` int(11) NOT NULL,
  `invited_by` int(11) NOT NULL,
  `team_chef_id` int(11) DEFAULT NULL,
  `token` varchar(255) NOT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'pending',
  `expires_at` datetime NOT NULL,
  `accepted_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `project_team_invitations`
--

INSERT INTO `project_team_invitations` (`id`, `project_id`, `team_id`, `invited_by`, `team_chef_id`, `token`, `status`, `expires_at`, `accepted_at`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 1, 1, 'dzyNXx6QpEZWacZWiZdaWDAJQBbwyKogIJ8BxtAGvAY', 'pending', '2026-07-07 05:12:13', NULL, '2026-06-23 05:12:13', NULL),
(2, 1, 2, 1, 1, 'BKLEHSyGpgSGgI2b3N0zMwkIERlFouK8w5YwP_fZerM', 'pending', '2026-07-07 05:12:13', NULL, '2026-06-23 05:12:13', NULL),
(3, 2, 1, 1, 1, 'AgYhmtQCvIPAiR3Pg0h2WlDlyG304hPJIJtblJBRH98', 'pending', '2026-07-07 05:12:24', NULL, '2026-06-23 05:12:24', NULL),
(4, 2, 2, 1, 1, 'g_jnHNukSOB1sKRBLryafmzmd0vcyhEIBLpH4t64oYw', 'pending', '2026-07-07 05:12:24', NULL, '2026-06-23 05:12:24', NULL),
(5, 3, 1, 1, 1, 'o1icrBgEhALpW15mpdCMEc5wKdkHfhuTYjlOskx95MY', 'pending', '2026-07-07 05:14:51', NULL, '2026-06-23 05:14:51', NULL),
(6, 3, 2, 1, 1, 'OmMQVJDjISwGYT-YKBf6gP6o4kpIltasV3xwiZMi7fY', 'pending', '2026-07-07 05:14:52', NULL, '2026-06-23 05:14:52', NULL),
(7, 4, 1, 1, 1, '8Hg2YwLW1Qqg9jsUq4KEazCfhLEjSL4UpTXWfyDgZoY', 'pending', '2026-07-07 05:20:45', NULL, '2026-06-23 05:20:45', NULL),
(8, 5, 1, 1, 1, 'MTbAkXe9295TOzmqs6qx1c3nqYrrN29QeIq4jfIWY6k', 'pending', '2026-07-07 05:27:25', NULL, '2026-06-23 05:27:25', NULL),
(9, 5, 2, 1, 1, '4Rui2n0h95CJ19KfdOaXLuWrjKW9MysoBh3O0WxfAdA', 'pending', '2026-07-07 05:27:25', NULL, '2026-06-23 05:27:25', NULL),
(10, 6, 1, 1, 1, 'LWCR2vkFAN8Q4iJaDnUkszFXilbjB_Oy5l2lpLGljnk', 'pending', '2026-07-07 05:36:29', NULL, '2026-06-23 05:36:29', NULL),
(11, 6, 2, 1, 1, 'HVP91morzed_HmfYRQ0HKooW3skvQtpUSPT9zavH6nQ', 'pending', '2026-07-07 05:36:30', NULL, '2026-06-23 05:36:30', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `refresh_tokens`
--

CREATE TABLE `refresh_tokens` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `expires_at` datetime NOT NULL,
  `revoked` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `refresh_tokens`
--

INSERT INTO `refresh_tokens` (`id`, `user_id`, `token_hash`, `expires_at`, `revoked`, `created_at`) VALUES
(1, 1, 'b273b043a9e061468aa0d63f86e9ec856f77e294c7e93337ebb90a5c55beeccc', '2026-06-29 02:09:36', 0, '2026-06-22 02:09:36'),
(2, 1, '79b24717df384deb1392ae3d66ee9f15a278ab0e096adeb87fc2ddc80a15c633', '2026-06-29 02:09:46', 0, '2026-06-22 02:09:46'),
(3, 2, 'cb9b06777891821e1d496797eeced5f5d7624069fbe76a8b534b381eed393eaf', '2026-06-29 02:46:44', 0, '2026-06-22 02:46:44'),
(4, 2, '891c71d60fe806ad933b220c431c3c4b3d63c26c4f64c061f40c5599031d938f', '2026-06-29 02:46:55', 1, '2026-06-22 02:46:55'),
(5, 2, '9789c4a3b43371ed5d37b8307ee1cf6259dda661554a6deb4fb1a8cc6628d1c4', '2026-06-29 09:35:34', 0, '2026-06-22 09:35:34'),
(6, 1, 'cad6b8d2c10edf5bd1f844d5c4a4c425118d41555734fb0fa65b709a216ac7c3', '2026-06-29 09:36:35', 1, '2026-06-22 09:36:35'),
(7, 1, '1488b79fc6610b2148f15727dfa2d593d3992bfe9392acdae0474496450fda71', '2026-06-29 10:22:57', 0, '2026-06-22 10:22:57'),
(8, 1, '4bfdfc90e360f8641591d0383fbeb279e4ee1895beb61c9331ff0378e7e674b7', '2026-06-29 12:21:45', 1, '2026-06-22 12:21:45'),
(9, 1, '648adf287036b5ea320ee67b73d0a26680780245a28c72f51a3da0cc0fed6e96', '2026-06-29 14:20:56', 0, '2026-06-22 14:20:56'),
(10, 1, '844236cc5529f1e8a70bc4f20ff186c3cf39a26b19718a02c89d24a62741d949', '2026-06-29 15:21:01', 1, '2026-06-22 15:21:01'),
(11, 1, '335fa4fa8813477618c892dc8b99298c5452bf81bbf23e98b33c0303e39a3ce4', '2026-06-29 15:57:47', 1, '2026-06-22 15:57:47'),
(12, 1, '959a9516e6d0ccfca280a306370914f3a143e2d9e820a6a913dc29e9d8fdc92c', '2026-06-29 16:36:22', 1, '2026-06-22 16:36:22'),
(13, 1, '59bca88e0f51ff3cdf18d2d85ff7a633e95c2d7003b7a24539dd1d7d425985c8', '2026-06-29 20:27:55', 0, '2026-06-22 20:27:55'),
(14, 1, '4379c8897e8fecfbefb3dee8644702dd27dc314e63faf67c7618799ddd565569', '2026-06-29 20:28:05', 0, '2026-06-22 20:28:05'),
(15, 1, '42920618abbe98af9dc0133af9205f443cab53fc512f238fe633337c3f5f4a3a', '2026-06-29 21:04:56', 1, '2026-06-22 21:04:56'),
(16, 1, 'efa7ce91b8d581701a3450b13d0c1fd22978a394f2a59ab21b0f1333d5c549f8', '2026-06-29 21:05:40', 1, '2026-06-22 21:05:40'),
(17, 1, 'b565c47fc9ba6fa8377fe2124d4473e53eca02426ab053e3d4f0ede46f144afe', '2026-06-29 21:06:21', 1, '2026-06-22 21:06:21'),
(18, 1, '1fe1f58ecaf63baa443f54f109c7615da1d639d7fd562ae1d9cb401b108ce5cf', '2026-06-29 21:06:30', 1, '2026-06-22 21:06:30'),
(19, 1, 'eec9ea116030b379a9830e66532e22ff90e056c8744c098a063b24c1ab310499', '2026-06-29 21:08:17', 1, '2026-06-22 21:08:17'),
(20, 1, '4ed16e0496bc73a29fb1035336d24ddde424bbdab19dcdd41659e6cd69f3b9ac', '2026-06-29 21:09:33', 1, '2026-06-22 21:09:33'),
(21, 1, '83413cbf6bfacc42c4e1b2043533eaf3f4d43da44b3c3a36687113e6b9efcaa1', '2026-06-29 21:16:21', 1, '2026-06-22 21:16:21'),
(22, 1, 'eeb2b94983e35018050da99eda88a291c09ab389a15e277d3dc752ef82a36eb8', '2026-06-29 21:17:27', 1, '2026-06-22 21:17:27'),
(23, 1, '0764d4d5abf64e4076be86a33f14822f5951f4c6533e976eb23425bac7b5f456', '2026-06-29 21:17:43', 1, '2026-06-22 21:17:43'),
(24, 1, '8231efbeadf89d2299f06a2b39da3bbb6a6b211aa2299e5d247a048e94447829', '2026-06-29 21:20:03', 1, '2026-06-22 21:20:03'),
(25, 1, 'f76cb811735bb48dab4e99f477ef4119382d9a9a5f4dd0aaa72bdc933bea6f1f', '2026-06-29 21:20:36', 1, '2026-06-22 21:20:36'),
(26, 1, '580ed62fb5f6919b4011c4a53cecb10940c96801451a976411ddea4cca706198', '2026-06-29 21:20:37', 1, '2026-06-22 21:20:37'),
(27, 1, '4fd62fa5ad8139d1ee734972c19b5183d63052810fe2d7cf08a5fbe50b695c19', '2026-06-29 21:20:42', 1, '2026-06-22 21:20:42'),
(28, 1, 'ed769fc1fd4e3e53ae19503db4cf7bd0e2c8e1658b103bdee83a18f0846f2135', '2026-06-29 21:20:43', 1, '2026-06-22 21:20:43'),
(29, 1, '973f72fded8c5ce8318bf8a8989bf77d1cf8a25f2369c71b75070cc3e029f659', '2026-06-29 21:20:49', 1, '2026-06-22 21:20:49'),
(30, 1, '0181deb515cb609c3474812bd6609c3c420ffc126f59ef8c289a497755e2d363', '2026-06-29 21:20:50', 1, '2026-06-22 21:20:50'),
(31, 1, '0d4c67d1e77606f923425149804f7e11d2a2ec4d54172b141bfff4461ec6f096', '2026-06-29 21:20:53', 1, '2026-06-22 21:20:53'),
(32, 1, '69301975d8784ee5d6eab790968dd4cdc8d8be6de77b5b6fcb7799cee1d1ca23', '2026-06-29 21:25:38', 1, '2026-06-22 21:25:38'),
(33, 1, '977b6c7f7e50d15b1fd9dd1130a3ec46fb4ad51ca665d376af61962bc5adbec5', '2026-06-29 21:27:17', 1, '2026-06-22 21:27:17'),
(34, 1, '9083617e7180662b6280f8ba8d5c7faa1c9bede053557e846dfbd92ab37a2bc7', '2026-06-29 21:27:18', 1, '2026-06-22 21:27:18'),
(35, 1, 'ea3c3e9bfc6dff168b7f44c4246b6d578a6828f9f9ae9f0ebbc3a2e61f2ca1a6', '2026-06-29 21:27:57', 1, '2026-06-22 21:27:57'),
(36, 1, '9f86c78a01e013bd1f989d8851f6ef0ea865a20e4e6f7a2e45099450135b2208', '2026-06-29 21:28:15', 1, '2026-06-22 21:28:15'),
(37, 1, 'a3d667417aa712c2e491b04455a51cab6ad7e906785401e7335e5ab10131d6a3', '2026-06-29 21:28:47', 1, '2026-06-22 21:28:47'),
(38, 1, 'd1442322bcd6d91a0a187f740f3fa9cb2584931c25a22bcccf20a0633cdbd780', '2026-06-29 21:28:59', 1, '2026-06-22 21:28:59'),
(39, 1, '65201a25299a45118a20c3af225e372f08379221a8d4ab91fec7423c8db4011f', '2026-06-29 21:34:27', 1, '2026-06-22 21:34:27'),
(40, 1, '8b3c6370e0ae0cfe41767cffbd2762c9998ef7d5332cb8f9363ee86d132e8a27', '2026-06-29 21:34:31', 1, '2026-06-22 21:34:31'),
(41, 1, '9fea7f854600282f791bfc49d3c6291e4bc21d016d04059458d4f1c4c89293fd', '2026-06-29 21:34:34', 1, '2026-06-22 21:34:34'),
(42, 1, 'e6c7c58a85da2f308ef66f8e2a77c978daaf14c6842857fa2b5bc34ee21a3d37', '2026-06-29 21:34:38', 1, '2026-06-22 21:34:38'),
(43, 1, '9bceee8f824ad2f0b12499aac77410e598ddfb23a18b26c34d69b082e9665d62', '2026-06-29 21:34:42', 1, '2026-06-22 21:34:42'),
(44, 1, '1c55d9cfc6a5a123c2b0e5ddf416ad69302a031b86c64a2feee2f256c18ea4f1', '2026-06-29 21:34:44', 1, '2026-06-22 21:34:44'),
(45, 1, '61ae25b7ae55f4d20895682cc87dba51d034fce3716fec930c2fd8dccb8b3efa', '2026-06-29 21:34:47', 1, '2026-06-22 21:34:47'),
(46, 1, '95cf4616e287afa0afe5b31fbcb62c293f4ec5a1f89b7b779def43a7c96f629e', '2026-06-29 21:34:58', 1, '2026-06-22 21:34:58'),
(47, 1, 'fb53722d7f0f0a170ccb1b34ac6e4f468ac6fcf4656d7ee018a28808c0074970', '2026-06-29 21:35:01', 1, '2026-06-22 21:35:01'),
(48, 1, 'f0e6fc0c62372cbebdad2027297045168713903d26da923a930d315887a677df', '2026-06-29 21:35:04', 0, '2026-06-22 21:35:04'),
(49, 1, 'dcfdd531a382ee0325395cec05c94544704bc946ba429557cad65f42157d856f', '2026-06-29 21:35:29', 1, '2026-06-22 21:35:29'),
(50, 1, '6a3a41c5dcdeeee60694db120c3331f1fca6cb535434951131e24790e01fd660', '2026-06-29 21:35:29', 1, '2026-06-22 21:35:29'),
(51, 1, '5832364e0368660df13405ef83609619621dda5e76281592bd20785bdff0b657', '2026-06-29 21:35:31', 1, '2026-06-22 21:35:31'),
(52, 1, 'e1663a3f2d490561d664acbf8668625a252fd4b4f38282445600c2f6972159cb', '2026-06-29 21:36:47', 1, '2026-06-22 21:36:47'),
(53, 1, '4117c99f29b3306df556e7b4b776c63011b9b322f23567d77e462643e6b2a463', '2026-06-29 21:36:51', 1, '2026-06-22 21:36:51'),
(54, 1, '7bd8e20b88159dc354556286183e5b5036590c282fc2f17163ddeb5c5acb3c0e', '2026-06-29 21:38:55', 1, '2026-06-22 21:38:55'),
(55, 1, 'edf2cd00f465045a8f972ca7f42493e67dfead476316b6361f9c15c340704c9c', '2026-06-29 21:40:53', 1, '2026-06-22 21:40:53'),
(56, 1, 'df04a3d90d833fffec5242b6e164b280907b50b3a7dcdaad07e955bf6ba45879', '2026-06-29 21:41:00', 1, '2026-06-22 21:41:00'),
(57, 1, '5ec77c94b7d2bfffd0e5c39be094898556c72c4b1de9825474201ca364459165', '2026-06-29 21:41:24', 1, '2026-06-22 21:41:24'),
(58, 1, '0198edddabe03b1475d5949aa5a317ba5aba9bf3dc446105d1e88d76b389c228', '2026-06-29 21:42:23', 1, '2026-06-22 21:42:23'),
(59, 1, '9ac078d62666dca00b36284c2af6ada612efc20406a29d916ec628fa73508fa0', '2026-06-29 21:42:24', 1, '2026-06-22 21:42:24'),
(60, 1, 'c796222887137a60915d0b4ee62aefc92684e8b2ace350ae760892a0c6ca5a9c', '2026-06-29 21:42:25', 1, '2026-06-22 21:42:25'),
(61, 1, '7111ace8ccd1791cb56b985b2ada26400944e831360ed9f81fe8548399f3f08e', '2026-06-29 21:48:59', 1, '2026-06-22 21:48:59'),
(62, 1, 'f5249a1714658f24c54a5bec47c7e2d54c63a7bb9f3de138a230967e3cffe694', '2026-06-29 21:51:05', 1, '2026-06-22 21:51:05'),
(63, 1, 'dbd4b470e36b6b3f1b8a0c777537e79a6201e36eb2ea4043cc77465f2cdc3657', '2026-06-29 22:00:05', 1, '2026-06-22 22:00:05'),
(64, 1, 'd876ce25cd885f7e986459db33eed42543050502218401b8ac0e869624395720', '2026-06-29 22:00:05', 0, '2026-06-22 22:00:05'),
(65, 1, 'c36640ab8221cc7d048c2389e7250124c6c49c353eb150f94e5478d45f6980cc', '2026-06-29 22:00:26', 1, '2026-06-22 22:00:26'),
(66, 1, 'fddb3c5956884224cb1e62239f994d6a3e965a5ed6ec2d337ab1d6515e2ebe8e', '2026-06-29 22:00:27', 1, '2026-06-22 22:00:27'),
(67, 1, 'c09e1ed395abc3ffe1dea12e6d5ff85c77d410cf01135730e397e411109b9ed4', '2026-06-29 22:00:29', 1, '2026-06-22 22:00:29'),
(68, 1, '3b57af6a7f5e54e30553db47ab0e85afa4254e03e93f2ed4a911ac52a875e744', '2026-06-29 22:04:28', 1, '2026-06-22 22:04:28'),
(69, 1, '6e7944bc4cbdd7d7798415d90deaf38a66ae0d462752ba3e43912c5c94d14bb4', '2026-06-29 22:13:41', 0, '2026-06-22 22:13:41'),
(70, 1, '5708576fc4398a68c71fddc70d3e72397db3828eee0b1b968b31c2682067226d', '2026-06-29 22:18:35', 1, '2026-06-22 22:18:35'),
(71, 1, 'fdf3e2f1203dcfd9d6b247ba596ae72175bd649fd049cf5879c54d26ca282f8e', '2026-06-29 22:18:35', 1, '2026-06-22 22:18:35'),
(72, 1, 'd58829f8d191ad0ea36505ceb2d7d3701eed33e017b158f9429d871f10f8c0a0', '2026-06-29 22:18:37', 1, '2026-06-22 22:18:37'),
(73, 1, 'abf551a6b30283c2cd122aa75f106791333e4057d548ae337d34ef5a992fa166', '2026-06-29 22:18:39', 1, '2026-06-22 22:18:39'),
(74, 1, '3bee6ad63180daaa6c779a92c9e09e6e4edd6ea5b7d1ba8f4090e152f3a53d5e', '2026-06-29 22:18:40', 1, '2026-06-22 22:18:40'),
(75, 1, '65e03fb8a3139bc127181d2fd05e004c255305b71840b302d6ace06c63334644', '2026-06-29 22:23:31', 1, '2026-06-22 22:23:31'),
(76, 1, 'ab686da4397bd5727ea4ef63a0d6b87f65eb1dde052be6c13d47ceac02eacc02', '2026-06-29 22:23:34', 1, '2026-06-22 22:23:34'),
(77, 1, 'aba15ab6a2bf8888cab5ab8a439b7a7434bf1d4a9167811b7f362d7a3c164efe', '2026-06-29 22:23:38', 1, '2026-06-22 22:23:38'),
(78, 1, '0c5235afd755ad67254cd8825e8560d9c7b23157b940817ce3d30ca2d71df0f4', '2026-06-29 22:23:59', 1, '2026-06-22 22:23:59'),
(79, 1, '442a7acce234b75568b441e91907b9610b79ebe9df2a1d00f58f58a48a958f3c', '2026-06-29 22:24:29', 1, '2026-06-22 22:24:29'),
(80, 1, '710610554c21414b904ae2462f1c58315b6803b38d1d4f8473abfa966ab29b8b', '2026-06-29 22:25:07', 1, '2026-06-22 22:25:07'),
(81, 1, '6af9ce281bc87be15f2c800a4caad4c54af88bfbc500eb38a87a07e47fcba6ec', '2026-06-29 22:27:19', 1, '2026-06-22 22:27:19'),
(82, 1, 'c027cc52c3543beb4a47d1145a75689370ca1578e6ac71b79e8aac2941c9863c', '2026-06-29 22:30:09', 1, '2026-06-22 22:30:09'),
(83, 1, '281b7931d92f7463dd49a11eff782545a0a5712483115c2378a4e3ebe4382815', '2026-06-29 22:30:09', 1, '2026-06-22 22:30:09'),
(84, 1, 'a221f7d45f2d78d5197f18b5ee505222419abfe6d32e4e2f6517b7591bf52619', '2026-06-29 22:30:12', 1, '2026-06-22 22:30:12'),
(85, 1, 'cf2c82e80f6b606c35ba4569f41ee5f4659905b235344d748f26691d4781fcae', '2026-06-29 22:30:14', 0, '2026-06-22 22:30:14'),
(86, 1, '63531ca044b601a976ee2991ee66b2cee4496296fd3ffd7a65170086739753fc', '2026-06-29 22:32:20', 0, '2026-06-22 22:32:20'),
(87, 1, '624b0f9d5ef064651d0229131fe0d3a5896a2998174b5df12b8bb0071a563d5e', '2026-06-29 23:26:01', 1, '2026-06-22 23:26:01'),
(88, 1, '0fe5882c74cb0412f7d4e4036060ea1dc0f954b5db77b1fbda43e2cbd505496c', '2026-06-29 23:59:29', 0, '2026-06-22 23:59:29'),
(89, 1, '7b43c3f0853d2713ec5fe2c83dcdbbd6f7c698c7681dabde4968b64d3a09c486', '2026-06-30 04:42:39', 0, '2026-06-23 04:42:39'),
(90, 2, '661a3d5842a40118936122430266608fe24c8f73c6f68d9dd0f6bb4a0d0c01d1', '2026-06-30 04:46:57', 0, '2026-06-23 04:46:57'),
(91, 1, '684a234786d972bc1ad9332febe587a61d4c985e71d9d72db1260ddf39b57569', '2026-06-30 04:57:07', 1, '2026-06-23 04:57:07'),
(92, 1, 'd25075de8437f4a34798832305fcf9e3077b2f2e90a0b49aa9b2479c168cd1ff', '2026-06-30 05:11:20', 0, '2026-06-23 05:11:20'),
(93, 1, '4f6b167550425fcbd5dfe5f1251ece310b5e4ea4d725890560092241ec6b10ce', '2026-06-30 05:26:33', 0, '2026-06-23 05:26:33'),
(94, 1, '81dd18c4795ccd542a41422342559c266630d2a82332d62f8512c3b7b77a67ae', '2026-06-30 05:41:06', 0, '2026-06-23 05:41:06'),
(95, 1, '738adde5c96b72cdc18ab38ed74e591fd4038851f1031cc6d786d738a3d7b162', '2026-06-30 05:48:03', 0, '2026-06-23 05:48:03'),
(96, 1, '9f7d1b8aebd022d5945b91f79eb3fc6b2abb8228178b3b67f6d0584830a49733', '2026-06-30 05:53:07', 0, '2026-06-23 05:53:07'),
(97, 1, 'c258fca3e285ebfbf521f92cf08e6b9ea113d785fcf806c4f51bc6ef97645438', '2026-06-30 06:21:57', 0, '2026-06-23 06:21:57'),
(98, 1, 'cacb7438eee8897a1c159660f08ae618932daceeb8b690c5ee88cb054bb6d266', '2026-06-30 09:58:17', 0, '2026-06-23 09:58:17'),
(99, 3, '84667a81fc17429bbe13b0d3546f025c889a20cd4a6b39abbd83d8221eda21bf', '2026-06-30 09:59:59', 0, '2026-06-23 09:59:59'),
(100, 3, '18c1e24771edd2f3b76b572ab5a136c739a4274867454cd4f440851669b7fbc3', '2026-06-30 10:00:18', 0, '2026-06-23 10:00:18'),
(101, 2, 'f897b9b545ff1b0ea7e54e75455a6c93179b4e29851feb0afcc25cb4353ee5da', '2026-06-30 10:00:44', 0, '2026-06-23 10:00:44');

-- --------------------------------------------------------

--
-- Table structure for table `reports`
--

CREATE TABLE `reports` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `type` varchar(100) NOT NULL,
  `title` varchar(255) NOT NULL,
  `status` varchar(100) NOT NULL DEFAULT 'draft',
  `content` text DEFAULT NULL,
  `report_date` date DEFAULT NULL,
  `file_url` varchar(500) DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `resources`
--

CREATE TABLE `resources` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `type` varchar(100) NOT NULL,
  `status` varchar(100) DEFAULT NULL,
  `available` double NOT NULL DEFAULT 0,
  `total` double NOT NULL DEFAULT 0,
  `ordered` double NOT NULL DEFAULT 0,
  `order_state` varchar(100) DEFAULT NULL,
  `supply_for` varchar(255) DEFAULT NULL,
  `note` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `slug`, `description`, `created_at`) VALUES
(1, 'Superadmin', 'superadmin', 'Global platform system administrator', '2026-06-21 22:53:09'),
(2, 'Company Admin', 'company_admin', 'Company-wide workspace settings administrator', '2026-06-21 22:53:09'),
(3, 'Team Lead', 'team_lead', 'Senior technical lead managing multiple projects / teams', '2026-06-21 22:53:09'),
(4, 'Project Manager', 'project_manager', 'Scoped manager for specifically assigned projects', '2026-06-21 22:53:09'),
(5, 'Site Manager', 'site_manager', 'On-site execution manager', '2026-06-21 22:53:09'),
(6, 'Safety Officer', 'safety_officer', 'Site safety audit and verification lead', '2026-06-21 22:53:09'),
(7, 'Professional', 'professional', 'Default self-registered external specialist or collaborator', '2026-06-21 22:53:09');

-- --------------------------------------------------------

--
-- Table structure for table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `id` int(11) NOT NULL,
  `role_id` int(11) NOT NULL,
  `permission_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `role_permissions`
--

INSERT INTO `role_permissions` (`id`, `role_id`, `permission_id`) VALUES
(2, 1, 1),
(8, 1, 2),
(5, 1, 3),
(12, 1, 4),
(4, 1, 5),
(14, 1, 6),
(3, 1, 7),
(7, 1, 8),
(6, 1, 9),
(13, 1, 10),
(9, 1, 11),
(11, 1, 12),
(10, 1, 13),
(1, 1, 14),
(18, 2, 1),
(22, 2, 2),
(20, 2, 3),
(27, 2, 4),
(26, 2, 5),
(29, 2, 6),
(19, 2, 7),
(23, 2, 8),
(21, 2, 9),
(28, 2, 10),
(24, 2, 11),
(16, 2, 12),
(25, 2, 13),
(17, 2, 14),
(33, 3, 1),
(35, 3, 2),
(39, 3, 4),
(38, 3, 5),
(41, 3, 6),
(34, 3, 7),
(36, 3, 8),
(40, 3, 10),
(37, 3, 11),
(31, 3, 12),
(32, 3, 14),
(50, 4, 2),
(53, 4, 4),
(55, 4, 6),
(48, 4, 7),
(51, 4, 8),
(49, 4, 9),
(54, 4, 10),
(52, 4, 11),
(46, 4, 12),
(47, 4, 14),
(64, 5, 4),
(66, 5, 6),
(62, 5, 7),
(63, 5, 8),
(65, 5, 10),
(61, 5, 14),
(68, 6, 4),
(69, 6, 10),
(73, 7, 4),
(71, 7, 7),
(72, 7, 8),
(74, 7, 10);

-- --------------------------------------------------------

--
-- Table structure for table `situations`
--

CREATE TABLE `situations` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `billing_period` varchar(100) DEFAULT NULL,
  `total_amount` double NOT NULL DEFAULT 0,
  `is_approved` tinyint(1) NOT NULL DEFAULT 0,
  `approved_by` int(11) DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `created_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `subscriptions`
--

CREATE TABLE `subscriptions` (
  `id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `plan` varchar(50) NOT NULL DEFAULT 'free',
  `status` varchar(50) NOT NULL DEFAULT 'trialing',
  `seats` int(11) NOT NULL DEFAULT 1,
  `price_per_month` double DEFAULT NULL,
  `trial_ends_at` datetime DEFAULT NULL,
  `expires_at` datetime DEFAULT NULL,
  `stripe_subscription_id` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `tasks`
--

CREATE TABLE `tasks` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `category` varchar(50) DEFAULT NULL,
  `team_id` int(11) DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'todo',
  `priority` varchar(50) NOT NULL DEFAULT 'medium',
  `assigned_to` int(11) DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `teams`
--

CREATE TABLE `teams` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `username` varchar(50) DEFAULT NULL,
  `focus` varchar(500) DEFAULT NULL,
  `company_id` int(11) DEFAULT NULL,
  `department` varchar(100) DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `lead_id` int(11) DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'Active',
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `teams`
--

INSERT INTO `teams` (`id`, `name`, `username`, `focus`, `company_id`, `department`, `location`, `lead_id`, `status`, `created_at`, `updated_at`) VALUES
(1, 'architecture team', 'teamarch', 'conception and design of facades', NULL, 'design', 'alger', 1, 'active', '2026-06-22 12:22:44', '2026-06-22 12:22:44'),
(2, 'civil engineering team', 'civils', 'construction structure (charpente metalique)', NULL, 'civil engineering', 'alger west', 1, 'planning', '2026-06-22 16:04:38', '2026-06-22 16:04:38'),
(3, 'hhh', 'nkr', 'jnv', NULL, 'eg', 'wert', 1, 'planning', '2026-06-23 05:53:49', '2026-06-23 05:53:49');

-- --------------------------------------------------------

--
-- Table structure for table `team_members`
--

CREATE TABLE `team_members` (
  `id` int(11) NOT NULL,
  `team_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `role` varchar(100) DEFAULT NULL,
  `is_admin` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'Whether this member has admin rights on the team',
  `joined_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `team_members`
--

INSERT INTO `team_members` (`id`, `team_id`, `user_id`, `role`, `is_admin`, `joined_at`) VALUES
(1, 1, 1, 'Team Lead', 1, '2026-06-22 12:22:44'),
(2, 1, 2, NULL, 0, '2026-06-22 12:23:01'),
(3, 2, 1, 'Team Lead', 1, '2026-06-22 16:04:38'),
(4, 2, 2, 'archi 1', 0, '2026-06-22 16:05:10'),
(5, 3, 1, 'Team Lead', 1, '2026-06-23 05:53:49'),
(6, 3, 2, 'team leader assistant', 0, '2026-06-23 05:54:11');

-- --------------------------------------------------------

--
-- Table structure for table `team_member_invitations`
--

CREATE TABLE `team_member_invitations` (
  `id` int(11) NOT NULL,
  `team_id` int(11) NOT NULL,
  `invited_by` int(11) NOT NULL,
  `invited_email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `role` varchar(100) DEFAULT NULL,
  `status` enum('pending','accepted','declined','expired') NOT NULL DEFAULT 'pending',
  `expires_at` datetime NOT NULL,
  `accepted_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `team_projects`
--

CREATE TABLE `team_projects` (
  `id` int(11) NOT NULL,
  `team_id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `assigned_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `email` varchar(255) NOT NULL,
  `hashed_password` varchar(255) NOT NULL,
  `account_type` varchar(50) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 0,
  `is_verified` tinyint(1) NOT NULL DEFAULT 0,
  `is_superadmin` tinyint(1) NOT NULL DEFAULT 0,
  `company_id` int(11) DEFAULT NULL,
  `avatar_url` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `hashed_password`, `account_type`, `is_active`, `is_verified`, `is_superadmin`, `company_id`, `avatar_url`, `created_at`, `updated_at`) VALUES
(1, 'larinounalyna@gmail.com', '$2b$12$z/qQEdLZiwh/ugZZUofxiOcz3kISK7bUghWITmqZnNW7OZd5WoPkG', 'professional', 1, 1, 0, NULL, NULL, '2026-06-22 02:07:41', '2026-06-22 02:09:36'),
(2, 'lyna.larinouna@ensia.edu.dz', '$2b$12$EAvCiUruowA9/luGFCjW5OU63Dr1Lc4w.JK9Z1UEq7YlK8MjZCt66', 'professional', 1, 1, 0, NULL, NULL, '2026-06-22 02:46:12', '2026-06-22 02:46:44'),
(3, 'lynalarinouna@gmail.com', '$2b$12$LuQm4psHp6lVXc8nlqmTjuZT84MBaxi6eu9Cy/DK0mY/3PkTj9jS2', 'professional', 1, 1, 0, NULL, NULL, '2026-06-23 09:59:09', '2026-06-23 09:59:59');

-- --------------------------------------------------------

--
-- Table structure for table `user_roles`
--

CREATE TABLE `user_roles` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `role_id` int(11) NOT NULL,
  `project_id` int(11) DEFAULT NULL,
  `assigned_at` datetime DEFAULT current_timestamp(),
  `assigned_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_roles`
--

INSERT INTO `user_roles` (`id`, `user_id`, `role_id`, `project_id`, `assigned_at`, `assigned_by`) VALUES
(1, 1, 7, NULL, '2026-06-22 02:07:41', 1),
(2, 2, 7, NULL, '2026-06-22 02:46:12', 2),
(3, 3, 7, NULL, '2026-06-23 09:59:09', 3);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `attachments`
--
ALTER TABLE `attachments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_attachments_project` (`project_id`),
  ADD KEY `fk_attachments_creator` (`created_by`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_audit_logs_user` (`user_id`);

--
-- Indexes for table `avenants`
--
ALTER TABLE `avenants`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_avenants_project` (`project_id`),
  ADD KEY `fk_avenants_creator` (`created_by`);

--
-- Indexes for table `calendar_events`
--
ALTER TABLE `calendar_events`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_calendar_events_project` (`project_id`),
  ADD KEY `fk_calendar_events_creator` (`created_by`);

--
-- Indexes for table `chat_messages`
--
ALTER TABLE `chat_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_chat_messages_session` (`session_id`);

--
-- Indexes for table `chat_sessions`
--
ALTER TABLE `chat_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_chat_sessions_user` (`user_id`);

--
-- Indexes for table `companies`
--
ALTER TABLE `companies`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `fk_companies_owner` (`owner_user_id`);

--
-- Indexes for table `deadline_flags`
--
ALTER TABLE `deadline_flags`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_deadline_flags_project` (`project_id`);

--
-- Indexes for table `email_verifications`
--
ALTER TABLE `email_verifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_email_verifications_user` (`user_id`);

--
-- Indexes for table `invitations`
--
ALTER TABLE `invitations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `fk_invitations_company` (`company_id`),
  ADD KEY `fk_invitations_inviter` (`invited_by`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_notifications_user` (`user_id`);

--
-- Indexes for table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `professionals`
--
ALTER TABLE `professionals`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `projects`
--
ALTER TABLE `projects`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_projects_company` (`company_id`),
  ADD KEY `fk_projects_creator` (`created_by`);

--
-- Indexes for table `project_files`
--
ALTER TABLE `project_files`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_project_files_project` (`project_id`),
  ADD KEY `fk_project_files_uploader` (`uploaded_by`);

--
-- Indexes for table `project_members`
--
ALTER TABLE `project_members`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_project_members_project` (`project_id`),
  ADD KEY `fk_project_members_user` (`user_id`);

--
-- Indexes for table `project_team_invitations`
--
ALTER TABLE `project_team_invitations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `idx_pti_team_id` (`team_id`),
  ADD KEY `idx_pti_project_id` (`project_id`);

--
-- Indexes for table `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token_hash` (`token_hash`),
  ADD KEY `fk_refresh_tokens_user` (`user_id`);

--
-- Indexes for table `reports`
--
ALTER TABLE `reports`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_reports_project` (`project_id`),
  ADD KEY `fk_reports_creator` (`created_by`);

--
-- Indexes for table `resources`
--
ALTER TABLE `resources`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_resources_project` (`project_id`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_role_permission` (`role_id`,`permission_id`),
  ADD KEY `fk_role_permissions_perm` (`permission_id`);

--
-- Indexes for table `situations`
--
ALTER TABLE `situations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_situations_project` (`project_id`),
  ADD KEY `fk_situations_approver` (`approved_by`),
  ADD KEY `fk_situations_creator` (`created_by`);

--
-- Indexes for table `subscriptions`
--
ALTER TABLE `subscriptions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_subscriptions_company` (`company_id`);

--
-- Indexes for table `tasks`
--
ALTER TABLE `tasks`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_tasks_project` (`project_id`),
  ADD KEY `fk_tasks_assignee` (`assigned_to`),
  ADD KEY `fk_tasks_creator` (`created_by`);

--
-- Indexes for table `teams`
--
ALTER TABLE `teams`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_teams_company` (`company_id`),
  ADD KEY `fk_teams_lead` (`lead_id`);

--
-- Indexes for table `team_members`
--
ALTER TABLE `team_members`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_team_members_team` (`team_id`),
  ADD KEY `fk_team_members_user` (`user_id`);

--
-- Indexes for table `team_member_invitations`
--
ALTER TABLE `team_member_invitations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `idx_tmi_team` (`team_id`),
  ADD KEY `idx_tmi_email` (`invited_email`),
  ADD KEY `idx_tmi_token` (`token`),
  ADD KEY `idx_tmi_status` (`status`),
  ADD KEY `fk_tmi_invited_by` (`invited_by`);

--
-- Indexes for table `team_projects`
--
ALTER TABLE `team_projects`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_team_projects_team` (`team_id`),
  ADD KEY `fk_team_projects_project` (`project_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `fk_users_company` (`company_id`);

--
-- Indexes for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_user_roles_user` (`user_id`),
  ADD KEY `fk_user_roles_role` (`role_id`),
  ADD KEY `fk_user_roles_project` (`project_id`),
  ADD KEY `fk_user_roles_assigner` (`assigned_by`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `attachments`
--
ALTER TABLE `attachments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `avenants`
--
ALTER TABLE `avenants`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `calendar_events`
--
ALTER TABLE `calendar_events`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `chat_messages`
--
ALTER TABLE `chat_messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=50;

--
-- AUTO_INCREMENT for table `chat_sessions`
--
ALTER TABLE `chat_sessions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `companies`
--
ALTER TABLE `companies`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `deadline_flags`
--
ALTER TABLE `deadline_flags`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `email_verifications`
--
ALTER TABLE `email_verifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `invitations`
--
ALTER TABLE `invitations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `permissions`
--
ALTER TABLE `permissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `professionals`
--
ALTER TABLE `professionals`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `projects`
--
ALTER TABLE `projects`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `project_files`
--
ALTER TABLE `project_files`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `project_members`
--
ALTER TABLE `project_members`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `project_team_invitations`
--
ALTER TABLE `project_team_invitations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=102;

--
-- AUTO_INCREMENT for table `reports`
--
ALTER TABLE `reports`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `resources`
--
ALTER TABLE `resources`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `role_permissions`
--
ALTER TABLE `role_permissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=75;

--
-- AUTO_INCREMENT for table `situations`
--
ALTER TABLE `situations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `subscriptions`
--
ALTER TABLE `subscriptions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `tasks`
--
ALTER TABLE `tasks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `teams`
--
ALTER TABLE `teams`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `team_members`
--
ALTER TABLE `team_members`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `team_member_invitations`
--
ALTER TABLE `team_member_invitations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `team_projects`
--
ALTER TABLE `team_projects`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `user_roles`
--
ALTER TABLE `user_roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `attachments`
--
ALTER TABLE `attachments`
  ADD CONSTRAINT `fk_attachments_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_attachments_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `fk_audit_logs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `avenants`
--
ALTER TABLE `avenants`
  ADD CONSTRAINT `fk_avenants_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_avenants_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `calendar_events`
--
ALTER TABLE `calendar_events`
  ADD CONSTRAINT `fk_calendar_events_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_calendar_events_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `chat_messages`
--
ALTER TABLE `chat_messages`
  ADD CONSTRAINT `fk_chat_messages_session` FOREIGN KEY (`session_id`) REFERENCES `chat_sessions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `chat_sessions`
--
ALTER TABLE `chat_sessions`
  ADD CONSTRAINT `fk_chat_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `companies`
--
ALTER TABLE `companies`
  ADD CONSTRAINT `fk_companies_owner` FOREIGN KEY (`owner_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `deadline_flags`
--
ALTER TABLE `deadline_flags`
  ADD CONSTRAINT `fk_deadline_flags_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `email_verifications`
--
ALTER TABLE `email_verifications`
  ADD CONSTRAINT `fk_email_verifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `invitations`
--
ALTER TABLE `invitations`
  ADD CONSTRAINT `fk_invitations_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_invitations_inviter` FOREIGN KEY (`invited_by`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `professionals`
--
ALTER TABLE `professionals`
  ADD CONSTRAINT `fk_professionals_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `projects`
--
ALTER TABLE `projects`
  ADD CONSTRAINT `fk_projects_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_projects_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `project_files`
--
ALTER TABLE `project_files`
  ADD CONSTRAINT `fk_project_files_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_files_uploader` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `project_members`
--
ALTER TABLE `project_members`
  ADD CONSTRAINT `fk_project_members_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_members_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `project_team_invitations`
--
ALTER TABLE `project_team_invitations`
  ADD CONSTRAINT `fk_pti_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_pti_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  ADD CONSTRAINT `fk_refresh_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `reports`
--
ALTER TABLE `reports`
  ADD CONSTRAINT `fk_reports_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_reports_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `resources`
--
ALTER TABLE `resources`
  ADD CONSTRAINT `fk_resources_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `fk_role_permissions_perm` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_role_permissions_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `situations`
--
ALTER TABLE `situations`
  ADD CONSTRAINT `fk_situations_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_situations_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_situations_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `subscriptions`
--
ALTER TABLE `subscriptions`
  ADD CONSTRAINT `fk_subscriptions_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `tasks`
--
ALTER TABLE `tasks`
  ADD CONSTRAINT `fk_tasks_assignee` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_tasks_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `fk_tasks_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `teams`
--
ALTER TABLE `teams`
  ADD CONSTRAINT `fk_teams_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_teams_lead` FOREIGN KEY (`lead_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `team_members`
--
ALTER TABLE `team_members`
  ADD CONSTRAINT `fk_team_members_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_team_members_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `team_member_invitations`
--
ALTER TABLE `team_member_invitations`
  ADD CONSTRAINT `fk_tmi_invited_by` FOREIGN KEY (`invited_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_tmi_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `team_projects`
--
ALTER TABLE `team_projects`
  ADD CONSTRAINT `fk_team_projects_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_team_projects_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD CONSTRAINT `fk_user_roles_assigner` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_user_roles_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
