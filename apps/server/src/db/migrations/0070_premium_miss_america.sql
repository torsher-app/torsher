CREATE TABLE `torrent_updates` (
	`id` text PRIMARY KEY NOT NULL,
	`old_torrent_id` text NOT NULL,
	`next_torrent_id` text NOT NULL,
	`old_info_hash` text NOT NULL,
	`next_info_hash` text NOT NULL,
	`title_id` text,
	`status` text NOT NULL,
	`reason` text,
	`snapshot` text,
	`manifest` text,
	`summary` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `torrent_updates_old_idx` ON `torrent_updates` (`old_torrent_id`);--> statement-breakpoint
CREATE INDEX `torrent_updates_next_idx` ON `torrent_updates` (`next_torrent_id`);