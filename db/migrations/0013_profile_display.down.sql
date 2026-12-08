-- Reverses 0013. Guarded so it is safe to run twice.
DROP TABLE IF EXISTS profile_connection;

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'profile' AND column_name = 'banner_color'
);
SET @sql := IF(@has_col > 0,
  'ALTER TABLE profile
     DROP CHECK ck_profile_banner_color,
     DROP CHECK ck_profile_accent_color,
     DROP COLUMN pronouns,
     DROP COLUMN accent_color,
     DROP COLUMN banner_color',
  'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
