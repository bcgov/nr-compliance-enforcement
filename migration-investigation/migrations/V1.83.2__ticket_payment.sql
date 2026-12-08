CREATE TABLE ticket_payment (
    ticket_payment_guid uuid DEFAULT uuid_generate_v4 () NOT NULL,
    ticket_guid uuid NOT NULL,
    icbc_import_guid uuid NOT NULL,
    ticket_outcome_code character varying(16) NOT NULL,
    paid_amount numeric(10, 2),
    paid_date date,
    fine_amount numeric(10, 2) NOT NULL,
    outstanding_amount numeric(10, 2) NOT NULL,
    create_user_id character varying(32) NOT NULL,
    create_utc_timestamp timestamp without time zone NOT NULL DEFAULT now(),
    update_user_id character varying(32),
    update_utc_timestamp timestamp without time zone,
    CONSTRAINT ticket_payment_pk
      PRIMARY KEY (ticket_payment_guid),
    CONSTRAINT ticket_payment_ticket_fk
      FOREIGN KEY (ticket_guid)
      REFERENCES ticket (ticket_guid),
    CONSTRAINT ticket_payment_icbc_import_fk
      FOREIGN KEY (icbc_import_guid)
      REFERENCES icbc_import (icbc_import_guid),
    CONSTRAINT ticket_payment_ticket_outcome_code_fk
      FOREIGN KEY (ticket_outcome_code)
      REFERENCES ticket_outcome_code (ticket_outcome_code)
);

COMMENT ON TABLE ticket_payment IS 'Contains a record of each time an ICBC import changed the status, paid amount or paid date of a violation ticket.';

COMMENT ON COLUMN ticket_payment.ticket_payment_guid IS 'The system-generated unique identifier for the ticket payment record.';

COMMENT ON COLUMN ticket_payment.ticket_guid IS 'The unique identifier of the violation ticket that was updated.';

COMMENT ON COLUMN ticket_payment.icbc_import_guid IS 'The unique identifier of the ICBC import that updated the violation ticket.';

COMMENT ON COLUMN ticket_payment.ticket_outcome_code IS 'The status the ICBC import set on the violation ticket.';

COMMENT ON COLUMN ticket_payment.paid_amount IS 'The total amount paid on the violation ticket as of the report date of the ICBC import.';

COMMENT ON COLUMN ticket_payment.paid_date IS 'The payment date the ICBC import set on the violation ticket.';

COMMENT ON COLUMN ticket_payment.fine_amount IS 'The fine amount of the violation ticket as reported in the ICBC import.';

COMMENT ON COLUMN ticket_payment.outstanding_amount IS 'The amount outstanding on the violation ticket as reported in the ICBC import.';

COMMENT ON COLUMN ticket_payment.create_user_id IS 'The id of the user that created the ticket payment record.';

COMMENT ON COLUMN ticket_payment.create_utc_timestamp IS 'The timestamp when the ticket payment record was created. The timestamp is stored in UTC with no Offset.';

COMMENT ON COLUMN ticket_payment.update_user_id IS 'The id of the user that updated the ticket payment record.';

COMMENT ON COLUMN ticket_payment.update_utc_timestamp IS 'The timestamp when the ticket payment record was updated. The timestamp is stored in UTC with no Offset.';
