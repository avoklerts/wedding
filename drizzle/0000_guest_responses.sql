CREATE TABLE `guest_responses` (
  `submission_id` text PRIMARY KEY NOT NULL,
  `guest_name` text NOT NULL,
  `attendance` text NOT NULL CHECK (`attendance` IN ('yes', 'no')),
  `submitted_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
