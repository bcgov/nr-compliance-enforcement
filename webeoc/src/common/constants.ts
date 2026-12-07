export const STAGING_API_ENDPOINT_CREATES = "staging-complaint/webeoc-complaint";
export const STAGING_API_ENDPOINT_UPDATES = "staging-complaint/webeoc-complaint-update";
export const NATS_DURABLE_COMPLAINTS = `${process.env.WEBEOC_STREAM_NAME}`;
export const CHEFS_DURABLE_FORMS = `${process.env.CHEFS_STREAM_NAME}-${process.env.CHEFS_DURABLE_FORM_ID}`;

export const STREAMS = {
  COMPLAINTS: `${process.env.WEBEOC_STREAM_NAME}-complaints`,
  ACTIONS_TAKEN: `${process.env.WEBEOC_STREAM_NAME}-actions`,
  CHEFS: `${process.env.CHEFS_STREAM_NAME}`,
};

export const OPERATIONS = {
  COMPLAINT: "Complaint(s)",
  COMPLAINT_UPDATE: "Complaint Update(s)",
  ACTION_TAKEN: "Action(s) Taken",
  ACTION_TAKEN_UPDATE: "Action Taken Update(s)",
};

export const STREAM_TOPICS = {
  COMPLAINTS: `${process.env.WEBEOC_STREAM_NAME}.new_complaints`,
  STAGING_COMPLAINTS: `${process.env.WEBEOC_STREAM_NAME}.new_staging_complaints`,
  COMPLAINT_UPDATE: `${process.env.WEBEOC_STREAM_NAME}.updated_complaints`,
  STAGING_COMPLAINT_UPDATE: `${process.env.WEBEOC_STREAM_NAME}.new_staging_complaint_update`,
  STAGE_ACTION_TAKEN: `${process.env.WEBEOC_STREAM_NAME}.stage-action-taken`,
  STAGE_UPDATE_ACTION_TAKEN: `${process.env.WEBEOC_STREAM_NAME}.stage-update-action-taken`,
  ACTION_TAKEN: `${process.env.WEBEOC_STREAM_NAME}.action-taken`,
  UPDATE_ACTION_TAKEN: `${process.env.WEBEOC_STREAM_NAME}.update-action-taken`,
  CHEFS_SUBMISSIONS_CREATED: `PUBLIC.forms.submission.created.${process.env.CHEFS_FORM_ID}`,
};

export const STAGING_APIS = {
  ACTION_TAKEN: "complaint/staging/action-taken",
  UPDATE_ACTION_TAKEN: "complaint/staging/action-taken-update",
};

export const PROCESSING_APIS = {
  ACTION_TAKEN: "complaint/process/action-taken",
  UPDATE_ACTION_TAKEN: "complaint/process/action-taken-update",
};

// NatSuite backend endpoints for CHEFS submissions that aren't staged as complaints.
export const CHEFS_NOTIFICATION_APIS = {
  HWC_COMPLAINT: "email/chefs-hwc-complaint",
};

export const CHEFS_APIS = {
  SUBMISSIONS: "submissions",
};

export const CHEFS_MAX_DELIVER = 5; // stop redelivering a CHEFS message after this many attempts
