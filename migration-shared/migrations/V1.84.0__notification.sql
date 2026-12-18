CREATE TABLE subscription (
    subscription_guid uuid DEFAULT uuid_generate_v4 () NOT NULL,
    app_user_guid uuid NOT NULL,
    target_entity_type_code character varying(16) NOT NULL,
    target_id character varying(64) NOT NULL,
    active_ind boolean NOT NULL DEFAULT true,
    create_user_id character varying(32) NOT NULL,
    create_utc_timestamp timestamp without time zone NOT NULL DEFAULT now(),
    update_user_id character varying(32),
    update_utc_timestamp timestamp without time zone,
    CONSTRAINT subscription_pk
      PRIMARY KEY (subscription_guid),
    CONSTRAINT subscription_app_user_fk
      FOREIGN KEY (app_user_guid)
      REFERENCES app_user (app_user_guid),
    CONSTRAINT subscription_target_entity_type_code_fk
      FOREIGN KEY (target_entity_type_code)
      REFERENCES event_entity_type_code (event_entity_type_code)
);

COMMENT ON TABLE subscription IS 'Subscribes a user to an entity so that the user is notified of events on it. For example an investigation.';
COMMENT ON COLUMN subscription.subscription_guid IS 'The system-generated unique identifier for the subscription record.';
COMMENT ON COLUMN subscription.app_user_guid IS 'The unique identifier of the user subscribed to the entity.';
COMMENT ON COLUMN subscription.target_entity_type_code IS 'Foreign Key: Human readable code representing the entity type of the subscribed entity. Matched against event.target_entity_type_code.';
COMMENT ON COLUMN subscription.target_id IS 'Identifier of the subscribed entity. Matched against event.target_id. For example an investigation: investigation.investigation.investigation_guid';
COMMENT ON COLUMN subscription.active_ind IS 'A boolean indicator to determine if the subscription is active.';
COMMENT ON COLUMN subscription.create_user_id IS 'The id of the user that created the subscription.';
COMMENT ON COLUMN subscription.create_utc_timestamp IS 'The timestamp when the subscription was created. The timestamp is stored in UTC with no Offset.';
COMMENT ON COLUMN subscription.update_user_id IS 'The id of the user that updated the subscription.';
COMMENT ON COLUMN subscription.update_utc_timestamp IS 'The timestamp when the subscription was updated. The timestamp is stored in UTC with no Offset.';

CREATE TABLE subscription_h (
    h_subscription_guid uuid DEFAULT uuid_generate_v4 () NOT NULL,
    target_row_id uuid NOT NULL,
    operation_type character(1) NOT NULL,
    operation_user_id character varying(32) DEFAULT CURRENT_USER NOT NULL,
    operation_executed_at timestamp without time zone DEFAULT now () NOT NULL,
    data_after_executed_operation jsonb
);

ALTER TABLE subscription_h
ADD CONSTRAINT pk_h_subscription
PRIMARY KEY (h_subscription_guid);

CREATE TRIGGER subscription_history_trigger
BEFORE INSERT OR DELETE OR UPDATE
ON subscription
FOR EACH ROW
EXECUTE FUNCTION audit_history (
  'subscription_h',
  'subscription_guid'
);

COMMENT ON TABLE subscription_h IS 'Stores the audit history for subscription records.';
COMMENT ON COLUMN subscription_h.h_subscription_guid IS 'The system-generated unique identifier for the subscription history record.';
COMMENT ON COLUMN subscription_h.target_row_id IS 'The unique identifier of the subscription record affected by the operation.';
COMMENT ON COLUMN subscription_h.operation_type IS 'The type of database operation executed on the subscription record. For example I = Insert, U = Update, D = Delete.';
COMMENT ON COLUMN subscription_h.operation_user_id IS 'The id of the user that executed the operation.';
COMMENT ON COLUMN subscription_h.operation_executed_at IS 'The timestamp when the operation was executed. The timestamp is stored in UTC with no Offset.';
COMMENT ON COLUMN subscription_h.data_after_executed_operation IS 'A JSON representation of the subscription record after the operation was executed.';

CREATE UNIQUE INDEX subscription_active_unique
ON subscription (target_entity_type_code, target_id, app_user_guid)
WHERE active_ind = true;

CREATE TABLE notification (
    notification_guid uuid DEFAULT uuid_generate_v4 () NOT NULL,
    app_user_guid uuid NOT NULL,
    event_guid uuid NOT NULL,
    unread_ind boolean NOT NULL DEFAULT true,
    saved_ind boolean NOT NULL DEFAULT false,
    hidden_ind boolean NOT NULL DEFAULT false,
    create_user_id character varying(32) NOT NULL,
    create_utc_timestamp timestamp without time zone NOT NULL DEFAULT now(),
    update_user_id character varying(32),
    update_utc_timestamp timestamp without time zone,
    CONSTRAINT notification_pk
      PRIMARY KEY (notification_guid),
    CONSTRAINT notification_app_user_fk
      FOREIGN KEY (app_user_guid)
      REFERENCES app_user (app_user_guid),
    CONSTRAINT notification_event_fk
      FOREIGN KEY (event_guid)
      REFERENCES event (event_guid),
    CONSTRAINT notification_event_app_user_unique
      UNIQUE (event_guid, app_user_guid)
);

COMMENT ON TABLE notification IS 'Notifies a user of an event.';
COMMENT ON COLUMN notification.notification_guid IS 'The system-generated unique identifier for the notification record.';
COMMENT ON COLUMN notification.app_user_guid IS 'The unique identifier of the user that receives the notification.';
COMMENT ON COLUMN notification.event_guid IS 'Foreign Key: The unique identifier of the event the user is notified of.';
COMMENT ON COLUMN notification.unread_ind IS 'A boolean indicator that is true until the user has viewed the notification.';
COMMENT ON COLUMN notification.saved_ind IS 'A boolean indicator that is true when the user has saved the notification. A saved notification is not deleted when it is 30 days old.';
COMMENT ON COLUMN notification.hidden_ind IS 'A boolean indicator that is true when the user has hidden the notification. A hidden notification is not listed.';
COMMENT ON COLUMN notification.create_user_id IS 'The id of the user that created the notification.';
COMMENT ON COLUMN notification.create_utc_timestamp IS 'The timestamp when the notification was created. The timestamp is stored in UTC with no Offset.';
COMMENT ON COLUMN notification.update_user_id IS 'The id of the user that updated the notification.';
COMMENT ON COLUMN notification.update_utc_timestamp IS 'The timestamp when the notification was updated. The timestamp is stored in UTC with no Offset.';

CREATE INDEX idx_notification_app_user_guid
ON notification (app_user_guid);

ALTER TABLE event ADD COLUMN notified_utc_timestamp timestamp without time zone;

COMMENT ON COLUMN event.notified_utc_timestamp IS 'The timestamp when notifications were generated for the event. Null until notifications are generated. The timestamp is stored in UTC with no Offset.';

UPDATE event SET notified_utc_timestamp = now();

CREATE INDEX idx_event_create_utc_timestamp
ON event (create_utc_timestamp)
WHERE notified_utc_timestamp IS NULL;
