import { Complaint } from "../complaint-type";

// Subset of the CHEFS readSubmission response used by NatSuite.
export interface ChefsSubmissionResponse {
  submission: {
    id: string;
    formVersionId: string;
    confirmationId: string;
    draft: boolean;
    createdAt: string;
    submission: {
      data: ChefsSubmissionData;
    };
  };
}

export interface ChefsMapFeature {
  type: string;
  coordinates: {
    lat: number;
    lng: number;
  };
}

export interface ChefsMap {
  features: ChefsMapFeature[];
  selectedBaseLayer?: string;
}

export interface ChefsFile {
  storage: string;
  size: number;
  originalName: string;
  data: {
    id: string;
  };
}

export interface ChefsAttachment {
  id: string;
  name: string;
  size: number;
}

// Raw form data from CHEFS: the Complaint fields plus CHEFS-only components that the transforms convert.
export interface ChefsSubmissionData extends Complaint {
  incidentLocation?: ChefsMap;
  cos_caller_name_first?: string;
  cos_caller_name_last?: string;
  witness_details?: string;
  transportation_details?: string;
  previously_reported_ind?: string;
  agency_reported_txt?: string;
  whenDidYouReportIt?: string;
  doYouHaveAFileOrReferenceNumber?: string;
  chefs_confirmation_id?: string;
  chefs_submission_id?: string;
  violation_type_label?: string;
  violation_type_1?: string;
  attachments?: ChefsAttachment[];
}
