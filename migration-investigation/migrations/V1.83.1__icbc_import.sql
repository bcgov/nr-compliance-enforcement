CREATE TABLE icbc_import (
    icbc_import_guid uuid DEFAULT uuid_generate_v4 () NOT NULL,
    filename character varying(256) NOT NULL,
    file_hash character varying(64) NOT NULL,
    report_date date NOT NULL,
    row_count integer NOT NULL,
    update_count integer NOT NULL,
    unchanged_count integer NOT NULL,
    not_found_count integer NOT NULL,
    other_agency_count integer NOT NULL,
    warnings_json jsonb NOT NULL,
    create_user_id character varying(32) NOT NULL,
    create_utc_timestamp timestamp without time zone NOT NULL DEFAULT now(),
    update_user_id character varying(32),
    update_utc_timestamp timestamp without time zone,
    CONSTRAINT icbc_import_pk
      PRIMARY KEY (icbc_import_guid)
);

COMMENT ON TABLE icbc_import IS 'Contains a record of each ICBC ticket file imported to update the status, paid amount and paid date of violation tickets.';

COMMENT ON COLUMN icbc_import.icbc_import_guid IS 'The system-generated unique identifier for the ICBC import record.';

COMMENT ON COLUMN icbc_import.filename IS 'The name of the ICBC ticket file that was imported.';

COMMENT ON COLUMN icbc_import.file_hash IS 'The SHA-256 hash of the content of the ICBC ticket file, used to identify a file that has already been imported.';

COMMENT ON COLUMN icbc_import.report_date IS 'The report date from the header of the ICBC ticket file.';

COMMENT ON COLUMN icbc_import.row_count IS 'The number of ticket rows in the ICBC ticket file, excluding the header.';

COMMENT ON COLUMN icbc_import.update_count IS 'The number of rows that updated a violation ticket.';

COMMENT ON COLUMN icbc_import.unchanged_count IS 'The number of rows that matched a violation ticket that was already up to date.';

COMMENT ON COLUMN icbc_import.not_found_count IS 'The number of rows that did not match a violation ticket.';

COMMENT ON COLUMN icbc_import.other_agency_count IS 'The number of rows that belong to another agency and were skipped.';

COMMENT ON COLUMN icbc_import.warnings_json IS 'The warnings raised while importing the ICBC ticket file in JSONB format.';

COMMENT ON COLUMN icbc_import.create_user_id IS 'The id of the user that imported the ICBC ticket file.';

COMMENT ON COLUMN icbc_import.create_utc_timestamp IS 'The timestamp when the ICBC ticket file was imported. The timestamp is stored in UTC with no Offset.';

COMMENT ON COLUMN icbc_import.update_user_id IS 'The id of the user that updated the ICBC import record.';

COMMENT ON COLUMN icbc_import.update_utc_timestamp IS 'The timestamp when the ICBC import record was updated. The timestamp is stored in UTC with no Offset.';

CREATE TABLE icbc_import_h (
    h_icbc_import_guid uuid DEFAULT public.uuid_generate_v4 () NOT NULL PRIMARY KEY,
    target_row_id uuid NOT NULL,
    operation_type character(1) NOT NULL,
    operation_user_id character varying(32) DEFAULT CURRENT_USER NOT NULL,
    operation_executed_at timestamp without time zone DEFAULT now() NOT NULL,
    data_after_executed_operation jsonb
);

COMMENT ON TABLE icbc_import_h IS 'History table for icbc_import table.';

COMMENT ON COLUMN icbc_import_h.h_icbc_import_guid IS 'Primary key. System generated unique identifier for an ICBC import history record.';

COMMENT ON COLUMN icbc_import_h.target_row_id IS 'The unique key for the ICBC import that has been created or modified.';

COMMENT ON COLUMN icbc_import_h.operation_type IS 'The operation performed: I = Insert, U = Update, D = Delete.';

COMMENT ON COLUMN icbc_import_h.operation_user_id IS 'The id of the user that created or modified the data in the ICBC import table. Defaults to the logged in user if not passed in by the application.';

COMMENT ON COLUMN icbc_import_h.operation_executed_at IS 'The timestamp when the data in the ICBC import table was created or modified. The timestamp is stored in UTC with no offset.';

COMMENT ON COLUMN icbc_import_h.data_after_executed_operation IS 'A JSON representation of the row in the table after the operation was completed successfully. This implies that the latest row in the audit table will always match with the current row in the live table.';

CREATE TRIGGER icbc_import_history_trigger
BEFORE INSERT OR UPDATE OR DELETE ON investigation.icbc_import
FOR EACH ROW EXECUTE FUNCTION investigation.audit_history('icbc_import_h', 'icbc_import_guid');
