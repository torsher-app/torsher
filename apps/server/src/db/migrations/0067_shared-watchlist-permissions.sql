CREATE TABLE `shared_watchlist_permissions` (
	`source_profile_id` text NOT NULL,
	`recipient_profile_id` text NOT NULL,
	`revision` text NOT NULL,
	PRIMARY KEY(`source_profile_id`, `recipient_profile_id`),
	FOREIGN KEY (`source_profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient_profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "shared_watchlist_permissions_distinct_profiles" CHECK("shared_watchlist_permissions"."source_profile_id" <> "shared_watchlist_permissions"."recipient_profile_id")
);
--> statement-breakpoint
CREATE INDEX `shared_watchlist_permissions_recipient_idx` ON `shared_watchlist_permissions` (`recipient_profile_id`);