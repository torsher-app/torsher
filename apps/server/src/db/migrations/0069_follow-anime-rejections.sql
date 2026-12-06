CREATE TABLE `follow_anime_rejections` (
	`follow_id` text PRIMARY KEY NOT NULL,
	`decisions` text NOT NULL,
	FOREIGN KEY (`follow_id`) REFERENCES `follows`(`id`) ON UPDATE no action ON DELETE cascade
);
