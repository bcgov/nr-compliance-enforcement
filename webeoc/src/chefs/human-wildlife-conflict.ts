import { ChefsSubmissionData } from "src/types/chefs/chefs-submission-type";

// Human wildlife conflict reports aren't added to NatSuite; they are emailed to the ECC instead.
const HUMAN_WILDLIFE_CONFLICT_VALUE = "Wildlife";

export const isHumanWildlifeConflict = (data: ChefsSubmissionData): boolean =>
  data.violation_type_1?.trim() === HUMAN_WILDLIFE_CONFLICT_VALUE;
