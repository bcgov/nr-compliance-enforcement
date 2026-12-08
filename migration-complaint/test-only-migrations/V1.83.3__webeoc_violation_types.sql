-- Off-road vehicles (ORV) duplicates another COS violation type.  This is only a problem in test, so making it a test only migration.
UPDATE complaint.violation_code
SET active_ind = false, update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code IN ('OFFROADVEH', 'OFF-ROADVE');

UPDATE complaint.violation_agency_xref
SET active_ind = false, update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code IN ('OFFROADVEH', 'OFF-ROADVE') AND agency_code_ref = 'COS';