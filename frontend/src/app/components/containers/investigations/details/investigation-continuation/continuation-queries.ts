import { gql } from "graphql-request";

export const GET_REPORTS = gql`
  query GetActivityNotes($investigationGuid: String!, $activityNoteCode: String) {
    getActivityNotes(investigationGuid: $investigationGuid, activityNoteCode: $activityNoteCode) {
      activityNoteGuid
      activityNoteCode
      investigationGuid
      contentJson
      contentText
      actionedDate
      actionedTime
      reportedTimestamp
      actionedAppUserGuidRef
      reportedAppUserGuidRef
      editedTimestamp
      editedAppUserGuidRef
    }
  }
`;
