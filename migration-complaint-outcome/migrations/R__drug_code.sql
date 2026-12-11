---------------------------------
-- Inserts code table values into the DRUG_CODE table
-- or if the Code already exists, updates the data
---------------------------------
INSERT INTO complaint_outcome.drug_code (
    drug_code, short_description, long_description, display_order, active_ind, create_user_id, create_utc_timestamp, update_user_id, update_utc_timestamp
) VALUES
    ('ATPMZ', 'Atipamezole', 'Atipamezole', 10, TRUE, 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    ('BAMII', 'BAM II', 'Butorphanol Azaperone Medetomidine', 20, TRUE, 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    ('MDTMD', 'Medetomidine', 'Medetomidine', 30, TRUE, 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    ('NLTRX', 'Naltrexone', 'Naltrexone', 40, TRUE, 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    ('TLZOL', 'Telazol', 'Telazol', 50, TRUE, 'FLYWAY', NOW(), 'FLYWAY', NOW()),
    ('ZLTIL', 'Zoletil', 'Zoletil', 60, TRUE, 'FLYWAY', NOW(), 'FLYWAY', NOW())
ON CONFLICT (drug_code) DO UPDATE SET
    short_description = EXCLUDED.short_description,
    long_description = EXCLUDED.long_description,
    display_order = EXCLUDED.display_order,
    active_ind = EXCLUDED.active_ind,
    update_user_id = 'FLYWAY',
    update_utc_timestamp = NOW();