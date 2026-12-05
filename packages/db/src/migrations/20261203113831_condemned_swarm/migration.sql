CREATE TABLE `feedback` (
	`id` text PRIMARY KEY,
	`passage_id` text,
	`preset` text NOT NULL,
	`user_group` text NOT NULL,
	`quote` text NOT NULL,
	`helpful_rating` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `passages` (
	`id` text PRIMARY KEY,
	`session_id` text NOT NULL,
	`title` text,
	`preset` text NOT NULL,
	`created_at` text NOT NULL,
	`result` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `passages_session_created_idx` ON `passages` (`session_id`,`created_at`);