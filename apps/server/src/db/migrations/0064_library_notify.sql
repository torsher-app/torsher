CREATE TABLE `library_notify_connections` (
	`provider` text PRIMARY KEY NOT NULL,
	`revision` text NOT NULL,
	`client_id` text NOT NULL,
	`url` text NOT NULL,
	`encrypted_token` text NOT NULL,
	`lan_addresses` text DEFAULT '[]' NOT NULL,
	`server_id` text NOT NULL,
	`server_name` text NOT NULL,
	`server_version` text NOT NULL,
	`bindings` text NOT NULL,
	`enabled` integer NOT NULL,
	`blocked_bindings` text DEFAULT '[]' NOT NULL,
	`blocked` integer DEFAULT false NOT NULL,
	`error_kind` text,
	`failure_count` integer DEFAULT 0 NOT NULL,
	`skipped_count` integer DEFAULT 0 NOT NULL,
	`retry_at` integer,
	`accepted_at` integer
);
--> statement-breakpoint
CREATE TABLE `library_notify_jobs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`provider` text NOT NULL,
	`revision` text NOT NULL,
	`binding_key` text NOT NULL,
	`path` text NOT NULL,
	`generation` integer DEFAULT 1 NOT NULL,
	`first_at` integer NOT NULL,
	`touched_at` integer NOT NULL,
	`next_at` integer NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`provider`) REFERENCES `library_notify_connections`(`provider`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `library_notify_jobs_target_uidx` ON `library_notify_jobs` (`provider`,`binding_key`,`path`);--> statement-breakpoint
CREATE INDEX `library_notify_jobs_due_idx` ON `library_notify_jobs` (`provider`,`next_at`);