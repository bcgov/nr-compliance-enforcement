-- Renamed violation types
UPDATE complaint.violation_code
SET long_description = 'Pesticides', update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'PESTICDE';

UPDATE complaint.violation_code
SET long_description = 'Recreation Sites and Trails', update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'RECREATN';

UPDATE complaint.violation_code
SET long_description = 'Aquatic: invasive species', update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'AINVSPC';

UPDATE complaint.violation_code
SET long_description = 'Wildlife: invasive species', update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'WINVSPC';

UPDATE complaint.violation_code
SET long_description = 'Open burning', update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'OPENBURN';

-- Update mapping for complaint staging
INSERT INTO complaint.staging_metadata_mapping (staging_metadata_mapping_guid, entity_code, staged_data_value, live_data_value, create_user_id, create_utc_timestamp, update_user_id, update_utc_timestamp)
VALUES
    (gen_random_uuid(), 'violatncd', 'Pesticides', 'PESTICDE', 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    (gen_random_uuid(), 'violatncd', 'Recreation Sites and Trails', 'RECREATN', 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    (gen_random_uuid(), 'violatncd', 'Aquatic: invasive species', 'AINVSPC', 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    (gen_random_uuid(), 'violatncd', 'Wildlife: invasive species', 'WINVSPC', 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    (gen_random_uuid(), 'violatncd', 'Open burning', 'OPENBURN', 'FLYWAY', NOW(), 'FLYWAY', NOW())
ON CONFLICT DO NOTHING;