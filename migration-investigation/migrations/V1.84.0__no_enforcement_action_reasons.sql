-- Add new column to indicate whether an enforcement action is a no enforcement action reason (e.g. Unfounded), rather than an enforcement action.
ALTER TABLE investigation.enforcement_action_code
ADD COLUMN no_enforcement_action_ind boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN investigation.enforcement_action_code.no_enforcement_action_ind IS 'True when the code is a reason for taking no enforcement action (e.g. Unfounded), rather than an enforcement action. These decisions are shown as "No enforcement action - <reason>".';

UPDATE investigation.enforcement_action_code
SET
    no_enforcement_action_ind = true,
    update_user_id = 'FLYWAY',
    update_utc_timestamp = now ()
WHERE
    enforcement_action_code IN ('UNFD', 'UNSL');

-- Add new enforcement action codes for "No enforcement action" reasons
INSERT INTO
    investigation.enforcement_action_code (
        enforcement_action_code,
        short_description,
        long_description,
        display_order,
        active_ind,
        no_enforcement_action_ind,
        create_user_id,
        create_utc_timestamp
    )
VALUES
    (
        'ENDS',
        'Enforcement discretion',
        'Enforcement discretion',
        24,
        true,
        true,
        'FLYWAY',
        now ()
    ),
    (
        'REFR',
        'Referred',
        'Referred',
        26,
        true,
        true,
        'FLYWAY',
        now ()
    );

COMMENT ON COLUMN investigation.enforcement_action.comment IS 'Comment for an enforcement decision. Used by the "No enforcement action" decisions and by some enforcement actions.';