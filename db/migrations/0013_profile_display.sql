-- =============================================================================
-- 0013_profile_display.sql
--
-- The "Display" side of a profile: how a player looks to others, separate from
-- the facts the match score uses.
--
--   * profile.banner_color / accent_color: two colours a player picks for the
--     banner and the ring around their avatar. Stored as '#RRGGBB'; NULL means
--     "use the FAZE default". A CHECK keeps junk out even if the API is bypassed.
--   * profile.pronouns: free text, short, optional.
--   * profile_connection: the gaming accounts a player lists (Steam, Riot, ...).
--     One row per player per service, so the primary key is (user_id, provider)
--     and a player cannot list two Steam accounts. The handle is what the player
--     typed; FAZE does not verify ownership (there is no OAuth in this project),
--     and the UI says so.
--
-- Guarded, so re-running is a no-op instead of an error (see 0002).
-- =============================================================================

SET @has_col := (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'profile' AND column_name = 'banner_color'
);
SET @sql := IF(@has_col = 0,
  'ALTER TABLE profile
     ADD COLUMN banner_color CHAR(7) NULL COMMENT ''#RRGGBB; NULL = FAZE default'' AFTER avatar_url,
     ADD COLUMN accent_color CHAR(7) NULL COMMENT ''#RRGGBB; NULL = FAZE default'' AFTER banner_color,
     ADD COLUMN pronouns VARCHAR(40) NULL AFTER accent_color,
     ADD CONSTRAINT ck_profile_banner_color CHECK (banner_color IS NULL OR banner_color REGEXP ''^#[0-9A-Fa-f]{6}$''),
     ADD CONSTRAINT ck_profile_accent_color CHECK (accent_color IS NULL OR accent_color REGEXP ''^#[0-9A-Fa-f]{6}$'')',
  'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS profile_connection (
  user_id    INT UNSIGNED NOT NULL,
  provider   ENUM('steam','discord','riot','battlenet','epic','xbox','playstation','twitch') NOT NULL,
  handle     VARCHAR(64)  NOT NULL COMMENT 'As the player typed it; not verified.',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, provider),
  CONSTRAINT fk_profile_connection_user FOREIGN KEY (user_id)
    REFERENCES profile (user_id) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT ck_profile_connection_handle CHECK (CHAR_LENGTH(TRIM(handle)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Gaming accounts a player lists on their profile (one per service).';
