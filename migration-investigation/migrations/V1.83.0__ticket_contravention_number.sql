-- We will be comparing ticket numbers as case insensitive, so convert existing ticket numbers to upper case 
-- and trim to match the new save logic.
UPDATE ticket
SET
    ticket_number = UPPER(TRIM(ticket_number)),
    update_user_id = 'FLYWAY',
    update_utc_timestamp = now ()
WHERE
    ticket_number <> UPPER(TRIM(ticket_number));

-- Tickets are issued with a physical paper that has up to three contraventions listed.
ALTER TABLE ticket ADD COLUMN contravention_number integer NOT NULL DEFAULT 1
  CONSTRAINT chk_ticket_contravention_number CHECK (contravention_number BETWEEN 1 AND 3);

COMMENT ON COLUMN ticket.contravention_number IS 'The number of the contravention on the violation ticket (1 to 3). A violation ticket can list up to three contraventions, each recorded as a ticket with the same ticket number.';

-- For tickets with the same ticket number, assign a contravention number by created date.
UPDATE ticket
SET
    contravention_number = numbered_ticket.contravention_number,
    update_user_id = 'FLYWAY',
    update_utc_timestamp = now ()
FROM (
    SELECT ticket_guid, row_number() OVER (PARTITION BY ticket_number ORDER BY create_utc_timestamp) AS contravention_number
    FROM ticket
    WHERE active_ind = true
) numbered_ticket
WHERE
    ticket.ticket_guid = numbered_ticket.ticket_guid
    AND numbered_ticket.contravention_number > 1;

ALTER TABLE ticket ALTER COLUMN contravention_number DROP DEFAULT;

-- Add a unique index on ticket number and contravention number.
CREATE UNIQUE INDEX uq_active_ticket_number_contravention_number
  ON ticket (ticket_number, contravention_number)
  WHERE active_ind = true;

ALTER TABLE ticket ADD COLUMN imported_paid_amount NUMERIC(10,2);
COMMENT ON COLUMN ticket.imported_paid_amount IS 'The paid amount last written to the violation ticket by an ICBC import, if any. A paid amount that differs from it was entered in NatSuite.';

ALTER TABLE ticket ADD COLUMN imported_paid_date date;
COMMENT ON COLUMN ticket.imported_paid_date IS 'The paid date last written to the violation ticket by an ICBC import, if any. A paid date that differs from it was entered in NatSuite.';
