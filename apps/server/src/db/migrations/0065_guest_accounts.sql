CREATE TABLE `guest_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`username_key` text NOT NULL,
	`password_hash` text NOT NULL,
	`profile_id` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`can_request` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guest_accounts_username_key_unique` ON `guest_accounts` (`username_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `guest_accounts_profile_id_unique` ON `guest_accounts` (`profile_id`);--> statement-breakpoint
CREATE TABLE `guest_invitations` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`token_hash` text NOT NULL,
	`account_id` text,
	`can_request` integer DEFAULT false NOT NULL,
	`age_limit` integer,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`revoked_at` integer,
	FOREIGN KEY (`account_id`) REFERENCES `guest_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guest_invitations_token_hash_unique` ON `guest_invitations` (`token_hash`);--> statement-breakpoint
CREATE INDEX `guest_invitations_account_idx` ON `guest_invitations` (`account_id`);--> statement-breakpoint
CREATE TABLE `guest_invite_libraries` (
	`invitation_id` text NOT NULL,
	`library_id` text NOT NULL,
	PRIMARY KEY(`invitation_id`, `library_id`),
	FOREIGN KEY (`invitation_id`) REFERENCES `guest_invitations`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`library_id`) REFERENCES `libraries`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guest_invite_libraries_library_idx` ON `guest_invite_libraries` (`library_id`);--> statement-breakpoint
CREATE TABLE `guest_libraries` (
	`account_id` text NOT NULL,
	`library_id` text NOT NULL,
	PRIMARY KEY(`account_id`, `library_id`),
	FOREIGN KEY (`account_id`) REFERENCES `guest_accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`library_id`) REFERENCES `libraries`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guest_libraries_library_idx` ON `guest_libraries` (`library_id`);--> statement-breakpoint
CREATE TABLE `guest_pairings` (
	`secret_hash` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`expires_at` integer NOT NULL,
	`account_id` text,
	`profile_id` text,
	`browser_session_id` text,
	`version` integer,
	FOREIGN KEY (`account_id`) REFERENCES `guest_accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`browser_session_id`) REFERENCES `guest_sessions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guest_pairings_code_unique` ON `guest_pairings` (`code`);--> statement-breakpoint
CREATE TABLE `guest_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`version` integer NOT NULL,
	`kind` text NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `guest_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guest_sessions_token_hash_unique` ON `guest_sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `guest_sessions_account_idx` ON `guest_sessions` (`account_id`);