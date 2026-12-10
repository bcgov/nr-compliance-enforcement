-- Alphabetic sort for drug_code
UPDATE complaint_outcome.drug_code
SET
  display_order = CASE drug_code
    WHEN 'TLZOL' THEN 50
    WHEN 'ZLTIL' THEN 60
  END,
  update_user_id = 'FLYWAY',
  update_utc_timestamp = NOW ()
WHERE
  drug_code IN ('TLZOL', 'ZLTIL');
