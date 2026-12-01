CREATE TABLE `guest_media_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`title_id` text NOT NULL,
	`title` text NOT NULL,
	`season` integer NOT NULL,
	`episodes` text NOT NULL,
	`state` text NOT NULL,
	`created_at` integer NOT NULL,
	`decided_at` integer,
	`fulfilled_at` integer,
	FOREIGN KEY (`account_id`) REFERENCES `guest_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guest_media_requests_quota_idx` ON `guest_media_requests` (`account_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `guest_media_requests_target_idx` ON `guest_media_requests` (`title_id`,`season`);--> statement-breakpoint
CREATE UNIQUE INDEX `guest_media_requests_open_idx` ON `guest_media_requests` (`account_id`,`title_id`,`season`) WHERE state IN ('pending', 'approved');--> statement-breakpoint
CREATE TABLE `guest_request_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`managed` integer NOT NULL,
	`title_id` text NOT NULL,
	`season` integer NOT NULL,
	`request_id` text NOT NULL,
	`torrent_id` text NOT NULL,
	`info_hash` text NOT NULL,
	`files` text NOT NULL,
	`max_bytes` integer NOT NULL,
	`folder_id` text NOT NULL,
	`folder_path` text NOT NULL,
	`state` text NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `guest_media_requests`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guest_request_runs_open_idx` ON `guest_request_runs` (`title_id`,`season`) WHERE state <> 'finished';--> statement-breakpoint
CREATE INDEX `guest_request_runs_torrent_idx` ON `guest_request_runs` (`torrent_id`);