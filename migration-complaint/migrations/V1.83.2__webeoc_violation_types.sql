-- New violation types
INSERT INTO complaint.violation_code (violation_code, short_description, long_description, display_order, active_ind, create_user_id, create_utc_timestamp, update_user_id, update_utc_timestamp)
VALUES
    ('ILLEGALREM', 'ILLEGALREM', 'Illegal Remote Dumping', 35, true, 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    ('UNAUTHORIZ', 'UNAUTHORIZ', 'Unauthorized Waste Discharge', 165, true, 'FLYWAY', NOW(), 'FLYWAY', NOW())
ON CONFLICT (violation_code) DO UPDATE SET
    short_description = EXCLUDED.short_description,
    long_description = EXCLUDED.long_description,
    display_order = EXCLUDED.display_order,
    active_ind = EXCLUDED.active_ind,
    update_user_id = 'FLYWAY',
    update_utc_timestamp = NOW();

-- Renamed violation types
UPDATE complaint.violation_code
SET long_description = 'Pesticides', update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'PESTICDE';
UPDATE complaint.violation_code
SET long_description = 'Recreation Sites and Trails', update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'RECREATN';

-- Update mapping for complaint staging
INSERT INTO complaint.staging_metadata_mapping (staging_metadata_mapping_guid, entity_code, staged_data_value, live_data_value, create_user_id, create_utc_timestamp, update_user_id, update_utc_timestamp)
VALUES
    (gen_random_uuid(), 'violatncd', 'Illegal Remote Dumping', 'ILLEGALREM', 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    (gen_random_uuid(), 'violatncd', 'Unauthorized Waste Discharge', 'UNAUTHORIZ', 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    (gen_random_uuid(), 'violatncd', 'Pesticides', 'PESTICDE', 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    (gen_random_uuid(), 'violatncd', 'Recreation Sites and Trails', 'RECREATN', 'FLYWAY', NOW(), 'FLYWAY', NOW())
ON CONFLICT DO NOTHING;

-- A complaint WebEOC sent before this migration would have given COS the new codes, but Unauthorized Waste
-- Discharge belongs to CEEB only
DELETE FROM complaint.violation_agency_xref
WHERE violation_code = 'UNAUTHORIZ' AND agency_code_ref = 'COS';
INSERT INTO complaint.violation_agency_xref (violation_code, agency_code_ref, create_user_id, create_utc_timestamp, update_user_id, update_utc_timestamp, active_ind)
SELECT new_xref.violation_code, new_xref.agency_code_ref, 'FLYWAY', NOW(), 'FLYWAY', NOW(), true
FROM (
    VALUES
        ('ILLEGALREM', 'COS'),
        ('ILLEGALREM', 'PARKS'),
        ('UNAUTHORIZ', 'EPO')
) AS new_xref (violation_code, agency_code_ref)
WHERE NOT EXISTS (
    SELECT 1
    FROM complaint.violation_agency_xref existing
    WHERE existing.violation_code = new_xref.violation_code
    AND existing.agency_code_ref = new_xref.agency_code_ref
);
UPDATE complaint.violation_agency_xref
SET active_ind = true, update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE (violation_code, agency_code_ref) IN (('ILLEGALREM', 'COS'), ('ILLEGALREM', 'PARKS'), ('UNAUTHORIZ', 'EPO'));
-- COS and Parks select Illegal Remote Dumping instead of Dumping
UPDATE complaint.violation_agency_xref
SET active_ind = false, update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'DUMPING' AND agency_code_ref IN ('COS', 'PARKS');
-- Off-road vehicles (ORV) duplicates another COS violation type
UPDATE complaint.violation_agency_xref
SET active_ind = false, update_user_id = 'FLYWAY', update_utc_timestamp = NOW()
WHERE violation_code = 'ORV' AND agency_code_ref = 'COS';
-- Tell the frontend to reload its code tables
UPDATE complaint.configuration
SET configuration_value = configuration_value::int + 1
WHERE configuration_code = 'CDTABLEVER';