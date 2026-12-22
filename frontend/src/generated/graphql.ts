import { GraphQLClient, type RequestOptions } from "graphql-request";
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends " $fragmentName" | "__typename" ? T[P] : never };
type GraphQLClientRequestHeaders = RequestOptions["requestHeaders"];
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  Date: { input: any; output: any };
  DateTime: { input: any; output: any };
  JSON: { input: any; output: any };
  JSONObject: { input: any; output: any };
  Point: { input: any; output: any };
};

export type ActivityNote = {
  __typename?: "ActivityNote";
  actionedAppUserGuidRef?: Maybe<Scalars["String"]["output"]>;
  actionedDate?: Maybe<Scalars["DateTime"]["output"]>;
  actionedTime?: Maybe<Scalars["DateTime"]["output"]>;
  activityNoteCode?: Maybe<Scalars["String"]["output"]>;
  activityNoteGuid?: Maybe<Scalars["String"]["output"]>;
  contentJson?: Maybe<Scalars["String"]["output"]>;
  contentText?: Maybe<Scalars["String"]["output"]>;
  editedAppUserGuidRef?: Maybe<Scalars["String"]["output"]>;
  editedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  investigationGuid?: Maybe<Scalars["String"]["output"]>;
  reportedAppUserGuidRef?: Maybe<Scalars["String"]["output"]>;
  reportedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
};

export type ActivityNoteInput = {
  actionedAppUserGuidRef?: InputMaybe<Scalars["String"]["input"]>;
  actionedDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  actionedTime?: InputMaybe<Scalars["DateTime"]["input"]>;
  activityNoteCode?: InputMaybe<Scalars["String"]["input"]>;
  activityNoteGuid?: InputMaybe<Scalars["String"]["input"]>;
  contentJson?: InputMaybe<Scalars["String"]["input"]>;
  contentText?: InputMaybe<Scalars["String"]["input"]>;
  editedAppUserGuidRef?: InputMaybe<Scalars["String"]["input"]>;
  editedTimestamp?: InputMaybe<Scalars["DateTime"]["input"]>;
  investigationGuid?: InputMaybe<Scalars["String"]["input"]>;
  reportedAppUserGuidRef?: InputMaybe<Scalars["String"]["input"]>;
  reportedTimestamp?: InputMaybe<Scalars["DateTime"]["input"]>;
  taskGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type Address = {
  __typename?: "Address";
  address?: Maybe<Scalars["String"]["output"]>;
  addressGuid?: Maybe<Scalars["String"]["output"]>;
  addressName?: Maybe<Scalars["String"]["output"]>;
  city?: Maybe<Scalars["String"]["output"]>;
  contactMethods?: Maybe<Array<Maybe<ContactMethod>>>;
  country?: Maybe<Scalars["String"]["output"]>;
  displayInInvestigation?: Maybe<Scalars["Boolean"]["output"]>;
  isPrimary?: Maybe<Scalars["Boolean"]["output"]>;
  postalCode?: Maybe<Scalars["String"]["output"]>;
  province?: Maybe<Scalars["String"]["output"]>;
};

export type AddressInput = {
  address?: InputMaybe<Scalars["String"]["input"]>;
  addressGuid?: InputMaybe<Scalars["String"]["input"]>;
  addressName: Scalars["String"]["input"];
  city?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<ContactMethodInput>>>;
  country?: InputMaybe<Scalars["String"]["input"]>;
  displayInInvestigation?: InputMaybe<Scalars["Boolean"]["input"]>;
  isPrimary?: InputMaybe<Scalars["Boolean"]["input"]>;
  postalCode?: InputMaybe<Scalars["String"]["input"]>;
  province?: InputMaybe<Scalars["String"]["input"]>;
};

export type AddressMatchInput = {
  address?: InputMaybe<Scalars["String"]["input"]>;
  city?: InputMaybe<Scalars["String"]["input"]>;
  country?: InputMaybe<Scalars["String"]["input"]>;
  postalCode?: InputMaybe<Scalars["String"]["input"]>;
  province?: InputMaybe<Scalars["String"]["input"]>;
};

export type AddressUpdateInput = {
  address?: InputMaybe<Scalars["String"]["input"]>;
  addressGuid?: InputMaybe<Scalars["String"]["input"]>;
  addressName: Scalars["String"]["input"];
  city?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<ContactMethodInput>>>;
  country?: InputMaybe<Scalars["String"]["input"]>;
  displayInInvestigation?: InputMaybe<Scalars["Boolean"]["input"]>;
  isPrimary?: InputMaybe<Scalars["Boolean"]["input"]>;
  postalCode?: InputMaybe<Scalars["String"]["input"]>;
  province?: InputMaybe<Scalars["String"]["input"]>;
};

export type AdministrativePenaltyStatusCode = {
  __typename?: "AdministrativePenaltyStatusCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  administrativePenaltyStatusCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type AgeCode = {
  __typename?: "AgeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  ageCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type AgencyCode = {
  __typename?: "AgencyCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  agencyCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Alias = {
  __typename?: "Alias";
  aliasGuid?: Maybe<Scalars["String"]["output"]>;
  name?: Maybe<Scalars["String"]["output"]>;
};

export type AliasInput = {
  name: Scalars["String"]["input"];
};

export type AliasMatchInput = {
  name?: InputMaybe<Scalars["String"]["input"]>;
};

export type AliasUpdateInput = {
  aliasGuid?: InputMaybe<Scalars["String"]["input"]>;
  name: Scalars["String"]["input"];
};

export enum AnimalInformationDisplayType {
  /** Hidden: not visible. */
  H = "H",
  /** Mandatory: always visible and required. */
  M = "M",
  /** Optional: visible but not required. */
  O = "O",
}

export type AppUser = {
  __typename?: "AppUser";
  agencyCode?: Maybe<Scalars["String"]["output"]>;
  appUserGuid?: Maybe<Scalars["String"]["output"]>;
  authUserGuid?: Maybe<Scalars["String"]["output"]>;
  comsEnrolledIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  deactivateIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  firstName?: Maybe<Scalars["String"]["output"]>;
  lastName?: Maybe<Scalars["String"]["output"]>;
  officeGuid?: Maybe<Scalars["String"]["output"]>;
  parkAreaGuid?: Maybe<Scalars["String"]["output"]>;
  userId?: Maybe<Scalars["String"]["output"]>;
};

export type AppUserActivityXref = {
  __typename?: "AppUserActivityXref";
  appUserActivityXrefGuid: Scalars["String"]["output"];
  appUserGuid: Scalars["String"]["output"];
};

export type AppUserTeamXref = {
  __typename?: "AppUserTeamXref";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  appUserGuid?: Maybe<Scalars["String"]["output"]>;
  appUserTeamXrefGuid?: Maybe<Scalars["String"]["output"]>;
  teamGuid?: Maybe<Scalars["String"]["output"]>;
};

export type ApproximateAgeCode = {
  __typename?: "ApproximateAgeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  approximateAgeCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Assessment = {
  __typename?: "Assessment";
  actionJustificationActiveIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  actionJustificationCode?: Maybe<Scalars["String"]["output"]>;
  actionJustificationLongDescription?: Maybe<Scalars["String"]["output"]>;
  actionJustificationShortDescription?: Maybe<Scalars["String"]["output"]>;
  actionNotRequired?: Maybe<Scalars["Boolean"]["output"]>;
  actions?: Maybe<Array<Maybe<CaseFileAction>>>;
  attended?: Maybe<Scalars["Boolean"]["output"]>;
  cat1Actions?: Maybe<Array<Maybe<CaseFileAction>>>;
  categoryLevel?: Maybe<KeyValuePair>;
  comments?: Maybe<Scalars["String"]["output"]>;
  conflictHistory?: Maybe<KeyValuePair>;
  contactedComplainant?: Maybe<Scalars["Boolean"]["output"]>;
  id?: Maybe<Scalars["String"]["output"]>;
  locationType?: Maybe<KeyValuePair>;
  outcomeAgencyCode?: Maybe<Scalars["String"]["output"]>;
};

export type AssessmentActionInput = {
  actionCode: Scalars["String"]["input"];
  activeIndicator: Scalars["Boolean"]["input"];
  actor: Scalars["String"]["input"];
  date: Scalars["DateTime"]["input"];
  isLegacy?: InputMaybe<Scalars["Boolean"]["input"]>;
};

export type AssessmentInput = {
  actionCloseComplaint?: InputMaybe<Scalars["Boolean"]["input"]>;
  actionJustificationCode?: InputMaybe<Scalars["String"]["input"]>;
  actionLinkedComplaintIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  actionNotRequired: Scalars["Boolean"]["input"];
  actions: Array<InputMaybe<AssessmentActionInput>>;
  attended?: InputMaybe<Scalars["Boolean"]["input"]>;
  cat1Actions?: InputMaybe<Array<InputMaybe<AssessmentActionInput>>>;
  categoryLevel?: InputMaybe<KeyValuePairInput>;
  comments?: InputMaybe<Scalars["String"]["input"]>;
  conflictHistory?: InputMaybe<KeyValuePairInput>;
  contactedComplainant?: InputMaybe<Scalars["Boolean"]["input"]>;
  id?: InputMaybe<Scalars["String"]["input"]>;
  locationType?: InputMaybe<KeyValuePairInput>;
};

export type BuildCode = {
  __typename?: "BuildCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  buildCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Business = {
  __typename?: "Business";
  aliases?: Maybe<Array<Maybe<Alias>>>;
  businessGuid?: Maybe<Scalars["String"]["output"]>;
  businessIdentifiers?: Maybe<Array<Maybe<BusinessIdentifier>>>;
  contactPeople?: Maybe<Array<Maybe<BusinessPerson>>>;
  name?: Maybe<Scalars["String"]["output"]>;
  safetyConcernIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  safetyConcernReason?: Maybe<Scalars["String"]["output"]>;
};

export type BusinessIdentifier = {
  __typename?: "BusinessIdentifier";
  businessIdentifierGuid?: Maybe<Scalars["String"]["output"]>;
  identifierCode: Scalars["String"]["output"];
  identifierValue: Scalars["String"]["output"];
};

export type BusinessIdentifierCode = {
  __typename?: "BusinessIdentifierCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  businessIdentifierCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type BusinessIdentifierInput = {
  businessGuid?: InputMaybe<Scalars["String"]["input"]>;
  identifierCode: Scalars["String"]["input"];
  identifierValue: Scalars["String"]["input"];
};

export type BusinessIdentifierMatchInput = {
  identifierCode: Scalars["String"]["input"];
  identifierValue?: InputMaybe<Scalars["String"]["input"]>;
};

export type BusinessIdentifierUpdateInput = {
  businessGuid?: InputMaybe<Scalars["String"]["input"]>;
  businessIdentifierGuid?: InputMaybe<Scalars["String"]["input"]>;
  identifierCode: Scalars["String"]["input"];
  identifierValue: Scalars["String"]["input"];
};

export type BusinessInput = {
  aliases?: InputMaybe<Array<InputMaybe<AliasInput>>>;
  businessIdentifiers?: InputMaybe<Array<InputMaybe<BusinessIdentifierInput>>>;
  contactPeople?: InputMaybe<Array<InputMaybe<BusinessPersonInput>>>;
  name: Scalars["String"]["input"];
  safetyConcernIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  safetyConcernReason?: InputMaybe<Scalars["String"]["input"]>;
};

export type BusinessMatchInput = {
  businessIdentifiers?: InputMaybe<Array<BusinessIdentifierMatchInput>>;
  contactPeople?: InputMaybe<Array<BusinessPersonMatchInput>>;
  name?: InputMaybe<Scalars["String"]["input"]>;
};

export type BusinessPerson = {
  __typename?: "BusinessPerson";
  associatedAddresses?: Maybe<Array<Maybe<BusinessPersonAddress>>>;
  business?: Maybe<Business>;
  businessPersonXrefGuid?: Maybe<Scalars["String"]["output"]>;
  contactMethods?: Maybe<Array<Maybe<ContactMethod>>>;
  displayInInvestigation?: Maybe<Scalars["Boolean"]["output"]>;
  isPrimary?: Maybe<Scalars["Boolean"]["output"]>;
  person?: Maybe<Person>;
  title?: Maybe<Scalars["String"]["output"]>;
};

export type BusinessPersonAddress = {
  __typename?: "BusinessPersonAddress";
  activeInd: Scalars["Boolean"]["output"];
  address: Address;
  businessPerson: BusinessPerson;
  businessPersonAddressXrefGuid: Scalars["String"]["output"];
};

export type BusinessPersonInput = {
  business?: InputMaybe<BusinessInput>;
  businessPersonXrefGuid?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<ContactMethodInput>>>;
  displayInInvestigation?: InputMaybe<Scalars["Boolean"]["input"]>;
  isPrimary?: InputMaybe<Scalars["Boolean"]["input"]>;
  officeAddressGuids?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
  person?: InputMaybe<PersonInput>;
  title?: InputMaybe<Scalars["String"]["input"]>;
};

export type BusinessPersonMatchInput = {
  contactMethods?: InputMaybe<Array<ContactMethodMatchInput>>;
  firstName?: InputMaybe<Scalars["String"]["input"]>;
  lastName?: InputMaybe<Scalars["String"]["input"]>;
};

export type BusinessPersonUpdateInput = {
  business?: InputMaybe<BusinessUpdateInput>;
  businessPersonXrefGuid?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<ContactMethodInput>>>;
  displayInInvestigation?: InputMaybe<Scalars["Boolean"]["input"]>;
  isPrimary?: InputMaybe<Scalars["Boolean"]["input"]>;
  officeAddressGuids?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
  person?: InputMaybe<PersonUpdateInput>;
  title?: InputMaybe<Scalars["String"]["input"]>;
};

export type BusinessUpdateInput = {
  aliases?: InputMaybe<Array<InputMaybe<AliasUpdateInput>>>;
  businessGuid?: InputMaybe<Scalars["String"]["input"]>;
  businessIdentifiers?: InputMaybe<Array<InputMaybe<BusinessIdentifierUpdateInput>>>;
  contactPeople?: InputMaybe<Array<InputMaybe<BusinessPersonUpdateInput>>>;
  name?: InputMaybe<Scalars["String"]["input"]>;
  safetyConcernIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  safetyConcernReason?: InputMaybe<Scalars["String"]["input"]>;
};

export type CaseActivity = {
  __typename?: "CaseActivity";
  activityIdentifier?: Maybe<Scalars["String"]["output"]>;
  activityType?: Maybe<CaseActivityTypeCode>;
  caseActivityGuid?: Maybe<Scalars["String"]["output"]>;
  caseFileGuid?: Maybe<Scalars["String"]["output"]>;
  effectiveDate?: Maybe<Scalars["DateTime"]["output"]>;
  expiryDate?: Maybe<Scalars["DateTime"]["output"]>;
};

export type CaseActivityCreateInput = {
  activityIdentifier: Scalars["String"]["input"];
  activityType: Scalars["String"]["input"];
  caseFileGuid: Scalars["String"]["input"];
  eventContent?: InputMaybe<Scalars["JSONObject"]["input"]>;
};

export type CaseActivityRemoveInput = {
  activityIdentifier: Scalars["String"]["input"];
  caseFileGuid: Scalars["String"]["input"];
};

export type CaseActivityTypeCode = {
  __typename?: "CaseActivityTypeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  caseActivityTypeCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type CaseFile = {
  __typename?: "CaseFile";
  activities?: Maybe<Array<Maybe<CaseActivity>>>;
  caseIdentifier?: Maybe<Scalars["String"]["output"]>;
  createdByAppUserGuid?: Maybe<Scalars["String"]["output"]>;
  description?: Maybe<Scalars["String"]["output"]>;
  leadAgency?: Maybe<AgencyCode>;
  name?: Maybe<Scalars["String"]["output"]>;
  openedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  updatedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
};

export type CaseFileAction = {
  __typename?: "CaseFileAction";
  actionCode: Scalars["String"]["output"];
  actionId: Scalars["String"]["output"];
  actionTime?: Maybe<Scalars["DateTime"]["output"]>;
  actionTypeCode: Scalars["String"]["output"];
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  actor: Scalars["String"]["output"];
  date: Scalars["DateTime"]["output"];
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  isLegacy?: Maybe<Scalars["Boolean"]["output"]>;
  longDescription: Scalars["String"]["output"];
  shortDescription: Scalars["String"]["output"];
};

export type CaseFileCreateInput = {
  activityIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  activityType?: InputMaybe<Scalars["String"]["input"]>;
  createdByAppUserGuid: Scalars["String"]["input"];
  description?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency: Scalars["String"]["input"];
};

export type CaseFileFilters = {
  activityGuids?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
  endDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  leadAgency?: InputMaybe<Scalars["String"]["input"]>;
  search?: InputMaybe<Scalars["String"]["input"]>;
  sortBy?: InputMaybe<Scalars["String"]["input"]>;
  sortOrder?: InputMaybe<Scalars["String"]["input"]>;
  startDate?: InputMaybe<Scalars["DateTime"]["input"]>;
};

export type CaseFileResult = {
  __typename?: "CaseFileResult";
  items: Array<CaseFile>;
  pageInfo: PageInfo;
};

export type CaseFileUpdateInput = {
  description?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency?: InputMaybe<Scalars["String"]["input"]>;
  name?: InputMaybe<Scalars["String"]["input"]>;
};

export type CaseLocationCode = {
  __typename?: "CaseLocationCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  caseLocationCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type ComplaintOutcome = {
  __typename?: "ComplaintOutcome";
  assessment?: Maybe<Array<Maybe<Assessment>>>;
  authorization?: Maybe<PermitSite>;
  complaintId?: Maybe<Scalars["String"]["output"]>;
  complaintOutcomeGuid?: Maybe<Scalars["String"]["output"]>;
  decision?: Maybe<Decision>;
  equipment?: Maybe<Array<Maybe<EquipmentDetails>>>;
  isReviewRequired?: Maybe<Scalars["Boolean"]["output"]>;
  notes?: Maybe<Array<Maybe<Note>>>;
  prevention?: Maybe<Array<Maybe<Prevention>>>;
  reviewComplete?: Maybe<CaseFileAction>;
  subject?: Maybe<Array<Maybe<Wildlife>>>;
};

export type ComplexionCode = {
  __typename?: "ComplexionCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  complexionCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Configuration = {
  __typename?: "Configuration";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  configurationCode?: Maybe<Scalars["String"]["output"]>;
  configurationValue?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
};

export type ConflictHistoryCode = {
  __typename?: "ConflictHistoryCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  conflictHistoryCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type ContactMethod = {
  __typename?: "ContactMethod";
  contactMethodGuid: Scalars["String"]["output"];
  isPrimary: Scalars["Boolean"]["output"];
  typeCode: Scalars["String"]["output"];
  typeDescription: Scalars["String"]["output"];
  value: Scalars["String"]["output"];
};

export type ContactMethodInput = {
  contactMethodGuid?: InputMaybe<Scalars["String"]["input"]>;
  isPrimary: Scalars["Boolean"]["input"];
  typeCode: Scalars["String"]["input"];
  value: Scalars["String"]["input"];
};

export type ContactMethodMatchInput = {
  typeCode: Scalars["String"]["input"];
  value?: InputMaybe<Scalars["String"]["input"]>;
};

export type Contravention = {
  __typename?: "Contravention";
  community: Scalars["String"]["output"];
  contraventionIdentifier: Scalars["String"]["output"];
  date?: Maybe<Scalars["DateTime"]["output"]>;
  investigationIdentifier: Scalars["String"]["output"];
  investigationParty?: Maybe<Array<Maybe<InvestigationParty>>>;
  isActive: Scalars["Boolean"]["output"];
  legislationIdentifierRef: Scalars["String"]["output"];
  quantity?: Maybe<Scalars["Int"]["output"]>;
  speciesCode?: Maybe<Scalars["String"]["output"]>;
  speciesOtherText?: Maybe<Scalars["String"]["output"]>;
  wildlifeManagementUnitCode?: Maybe<Scalars["String"]["output"]>;
};

export type ContraventionStats = {
  __typename?: "ContraventionStats";
  count: Scalars["Int"]["output"];
  earliest?: Maybe<Scalars["String"]["output"]>;
  latest?: Maybe<Scalars["String"]["output"]>;
};

export type CosGeoOrgUnit = {
  __typename?: "CosGeoOrgUnit";
  administrativeOfficeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  areaCode?: Maybe<Scalars["String"]["output"]>;
  areaName?: Maybe<Scalars["String"]["output"]>;
  officeLocationCode?: Maybe<Scalars["String"]["output"]>;
  officeLocationName?: Maybe<Scalars["String"]["output"]>;
  regionCode?: Maybe<Scalars["String"]["output"]>;
  regionName?: Maybe<Scalars["String"]["output"]>;
  zoneCode?: Maybe<Scalars["String"]["output"]>;
  zoneName?: Maybe<Scalars["String"]["output"]>;
};

export type Country = {
  __typename?: "Country";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  countryCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type CountrySubdivision = {
  __typename?: "CountrySubdivision";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  countryCode?: Maybe<Scalars["String"]["output"]>;
  countrySubdivisionCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type CourtProsecutionStatusCode = {
  __typename?: "CourtProsecutionStatusCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  courtProsecutionStatusCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type CreateAppUserInput = {
  agencyCode?: InputMaybe<Scalars["String"]["input"]>;
  authUserGuid?: InputMaybe<Scalars["String"]["input"]>;
  comsEnrolledIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  deactivateIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  firstName: Scalars["String"]["input"];
  lastName: Scalars["String"]["input"];
  officeGuid?: InputMaybe<Scalars["String"]["input"]>;
  parkAreaGuid?: InputMaybe<Scalars["String"]["input"]>;
  userId?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateAppUserTeamXrefInput = {
  activeIndicator: Scalars["Boolean"]["input"];
  appUserGuid: Scalars["String"]["input"];
  teamGuid: Scalars["String"]["input"];
};

export type CreateAssessmentInput = {
  assessment: AssessmentInput;
  complaintId?: InputMaybe<Scalars["String"]["input"]>;
  complaintOutcomeGuid?: InputMaybe<Scalars["String"]["input"]>;
  createUserId: Scalars["String"]["input"];
  outcomeAgencyCode: Scalars["String"]["input"];
};

export type CreateAttachmentReferenceInput = {
  createdAt: Scalars["DateTime"]["input"];
  fileName: Scalars["String"]["input"];
  objectId: Scalars["String"]["input"];
  thumbObjectId?: InputMaybe<Scalars["String"]["input"]>;
  thumbVersion?: InputMaybe<Scalars["String"]["input"]>;
  version: Scalars["String"]["input"];
};

export type CreateAuthorizationOutcomeInput = {
  complaintId: Scalars["String"]["input"];
  createUserId: Scalars["String"]["input"];
  input: PermitSiteInput;
  outcomeAgencyCode: Scalars["String"]["input"];
};

export type CreateDecisionInput = {
  actor?: InputMaybe<Scalars["String"]["input"]>;
  complaintId?: InputMaybe<Scalars["String"]["input"]>;
  createUserId?: InputMaybe<Scalars["String"]["input"]>;
  decision?: InputMaybe<DecisionInput>;
  outcomeAgencyCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateEnforcementActionInput = {
  administrativePenaltyStatusCode?: InputMaybe<Scalars["String"]["input"]>;
  appUserIdentifier: Scalars["String"]["input"];
  appealHearingDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  approvalInd?: InputMaybe<Scalars["Boolean"]["input"]>;
  comment?: InputMaybe<Scalars["String"]["input"]>;
  contraventionIdentifier: Scalars["String"]["input"];
  contraventionNumber?: InputMaybe<Scalars["Int"]["input"]>;
  courtProsecutionStatusCode?: InputMaybe<Scalars["String"]["input"]>;
  dateIssued: Scalars["DateTime"]["input"];
  dateServed?: InputMaybe<Scalars["DateTime"]["input"]>;
  decisionDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  effectiveDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  endDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  enforcementActionCode: Scalars["String"]["input"];
  fineAmount?: InputMaybe<Scalars["Float"]["input"]>;
  hearingDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  issuingOfficerIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  noticeOfCancellationNumber?: InputMaybe<Scalars["String"]["input"]>;
  orderStatusCode?: InputMaybe<Scalars["String"]["input"]>;
  orderTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  paidAmount?: InputMaybe<Scalars["Float"]["input"]>;
  paidDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  partyIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  remediationRequired?: InputMaybe<Scalars["Boolean"]["input"]>;
  sanctionStatusCode?: InputMaybe<Scalars["String"]["input"]>;
  sanctionTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  ticketNumber?: InputMaybe<Scalars["String"]["input"]>;
  ticketOutcomeCode?: InputMaybe<Scalars["String"]["input"]>;
  ticketTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  warningNumber?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateEquipmentInput = {
  complaintId: Scalars["String"]["input"];
  createUserId: Scalars["String"]["input"];
  equipment: Array<InputMaybe<EquipmentDetailsInput>>;
  outcomeAgencyCode: Scalars["String"]["input"];
};

export type CreateInspectionBusinessInput = {
  businessReference?: InputMaybe<Scalars["String"]["input"]>;
  name: Scalars["String"]["input"];
};

export type CreateInspectionInput = {
  caseIdentifier: Scalars["String"]["input"];
  community?: InputMaybe<Scalars["String"]["input"]>;
  createdByAppUserGuid: Scalars["String"]["input"];
  description?: InputMaybe<Scalars["String"]["input"]>;
  inspectionStatus?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency: Scalars["String"]["input"];
  locationAddress?: InputMaybe<Scalars["String"]["input"]>;
  locationDescription?: InputMaybe<Scalars["String"]["input"]>;
  locationGeometry?: InputMaybe<Scalars["Point"]["input"]>;
};

export type CreateInspectionPartyInput = {
  business?: InputMaybe<CreateInspectionBusinessInput>;
  partyAssociationRole?: InputMaybe<Scalars["String"]["input"]>;
  partyReference?: InputMaybe<Scalars["String"]["input"]>;
  partyTypeCode: Scalars["String"]["input"];
  person?: InputMaybe<CreateInspectionPersonInput>;
};

export type CreateInspectionPersonInput = {
  firstName: Scalars["String"]["input"];
  lastName: Scalars["String"]["input"];
  middleNames?: InputMaybe<Scalars["String"]["input"]>;
  personReference?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateInvestigationAddressInput = {
  address?: InputMaybe<Scalars["String"]["input"]>;
  addressGuid?: InputMaybe<Scalars["String"]["input"]>;
  addressName: Scalars["String"]["input"];
  addressReference?: InputMaybe<Scalars["String"]["input"]>;
  city?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<CreateInvestigationContactMethodInput>>>;
  country?: InputMaybe<Scalars["String"]["input"]>;
  displayInInvestigation?: InputMaybe<Scalars["Boolean"]["input"]>;
  isPrimary?: InputMaybe<Scalars["Boolean"]["input"]>;
  postalCode?: InputMaybe<Scalars["String"]["input"]>;
  province?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateInvestigationAliasInput = {
  aliasReference?: InputMaybe<Scalars["String"]["input"]>;
  name: Scalars["String"]["input"];
};

export type CreateInvestigationBusinessContactInput = {
  businessPersonXrefReference?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<CreateInvestigationContactMethodInput>>>;
  displayInInvestigation?: InputMaybe<Scalars["Boolean"]["input"]>;
  isPrimary?: InputMaybe<Scalars["Boolean"]["input"]>;
  officeAddressGuids?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
  person: CreateInvestigationPersonInput;
  title?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateInvestigationBusinessIdentifierInput = {
  businessGuid?: InputMaybe<Scalars["String"]["input"]>;
  businessIdentifierReference?: InputMaybe<Scalars["String"]["input"]>;
  identifierCode: Scalars["String"]["input"];
  identifierValue: Scalars["String"]["input"];
};

export type CreateInvestigationBusinessInput = {
  addresses?: InputMaybe<Array<InputMaybe<CreateInvestigationAddressInput>>>;
  aliases?: InputMaybe<Array<InputMaybe<CreateInvestigationAliasInput>>>;
  businessIdentifiers?: InputMaybe<Array<InputMaybe<CreateInvestigationBusinessIdentifierInput>>>;
  businessReference?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<CreateInvestigationContactMethodInput>>>;
  contactPeople?: InputMaybe<Array<InputMaybe<CreateInvestigationBusinessContactInput>>>;
  name?: InputMaybe<Scalars["String"]["input"]>;
  safetyConcernIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  safetyConcernReason?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateInvestigationContactMethodInput = {
  contactMethodGuid?: InputMaybe<Scalars["String"]["input"]>;
  contactMethodReference?: InputMaybe<Scalars["String"]["input"]>;
  isPrimary: Scalars["Boolean"]["input"];
  typeCode: Scalars["String"]["input"];
  value: Scalars["String"]["input"];
};

export type CreateInvestigationInput = {
  adminSupportGuids?: InputMaybe<Array<Scalars["String"]["input"]>>;
  caseIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  community?: InputMaybe<Scalars["String"]["input"]>;
  complaintIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  createdByAppUserGuid: Scalars["String"]["input"];
  description?: InputMaybe<Scalars["String"]["input"]>;
  discoveryDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  discoveryTime?: InputMaybe<Scalars["DateTime"]["input"]>;
  fileCoordinatorGuid?: InputMaybe<Scalars["String"]["input"]>;
  investigationSourceCode?: InputMaybe<Scalars["String"]["input"]>;
  investigationStatus?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency: Scalars["String"]["input"];
  locationAddress?: InputMaybe<Scalars["String"]["input"]>;
  locationDescription?: InputMaybe<Scalars["String"]["input"]>;
  locationGeometry?: InputMaybe<Scalars["Point"]["input"]>;
  primaryInvestigatorGuid?: InputMaybe<Scalars["String"]["input"]>;
  supervisorGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateInvestigationPartyExternalIdInput = {
  externalIdCode: Scalars["String"]["input"];
  externalIdValue: Scalars["String"]["input"];
  partyExternalIdReference?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateInvestigationPartyInput = {
  addresses?: InputMaybe<Array<InputMaybe<CreateInvestigationAddressInput>>>;
  aliases?: InputMaybe<Array<InputMaybe<CreateInvestigationAliasInput>>>;
  attachmentReferences?: InputMaybe<Array<InputMaybe<CreateAttachmentReferenceInput>>>;
  business?: InputMaybe<CreateInvestigationBusinessInput>;
  contactMethods?: InputMaybe<Array<InputMaybe<CreateInvestigationContactMethodInput>>>;
  externalIds?: InputMaybe<Array<InputMaybe<CreateInvestigationPartyExternalIdInput>>>;
  partyAssociationRole?: InputMaybe<Scalars["String"]["input"]>;
  partyReference?: InputMaybe<Scalars["String"]["input"]>;
  partyTypeCode: Scalars["String"]["input"];
  person?: InputMaybe<CreateInvestigationPersonInput>;
};

export type CreateInvestigationPersonInput = {
  additionalDescriptors?: InputMaybe<Scalars["String"]["input"]>;
  additionalHairDescriptors?: InputMaybe<Scalars["String"]["input"]>;
  approximateAgeCode?: InputMaybe<Scalars["String"]["input"]>;
  buildCode?: InputMaybe<Scalars["String"]["input"]>;
  comments?: InputMaybe<Scalars["String"]["input"]>;
  complexionCode?: InputMaybe<Scalars["String"]["input"]>;
  dateOfBirth?: InputMaybe<Scalars["DateTime"]["input"]>;
  driversLicenseClass?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountryCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountrySubdivisionCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseNumber?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourCode?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourOther?: InputMaybe<Scalars["String"]["input"]>;
  facialHairIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  facialHairStyleCodes?: InputMaybe<Array<InputMaybe<InvestigationPersonFacialHairStyleCodeRefInput>>>;
  firstName: Scalars["String"]["input"];
  genderCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourOther?: InputMaybe<Scalars["String"]["input"]>;
  hairLengthCode?: InputMaybe<Scalars["String"]["input"]>;
  heightInCm?: InputMaybe<Scalars["Float"]["input"]>;
  lastName: Scalars["String"]["input"];
  middleNames?: InputMaybe<Scalars["String"]["input"]>;
  personReference?: InputMaybe<Scalars["String"]["input"]>;
  safetyConcernIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  safetyConcernReason?: InputMaybe<Scalars["String"]["input"]>;
  sexCode?: InputMaybe<Scalars["String"]["input"]>;
  tattooDescription?: InputMaybe<Scalars["String"]["input"]>;
  tattooIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  weightInKg?: InputMaybe<Scalars["Float"]["input"]>;
};

export type CreateLegislationSourceInput = {
  acronym?: InputMaybe<Scalars["String"]["input"]>;
  agencyCode: Scalars["String"]["input"];
  animalInformationDisplayType?: InputMaybe<AnimalInformationDisplayType>;
  effectiveDate?: InputMaybe<Scalars["String"]["input"]>;
  longDescription?: InputMaybe<Scalars["String"]["input"]>;
  regulationsSourceUrl?: InputMaybe<Scalars["String"]["input"]>;
  shortDescription: Scalars["String"]["input"];
  sourceType?: InputMaybe<Scalars["String"]["input"]>;
  sourceUrl: Scalars["String"]["input"];
};

export type CreateNoteInput = {
  actor: Scalars["String"]["input"];
  complaintId: Scalars["String"]["input"];
  createUserId: Scalars["String"]["input"];
  note: Scalars["String"]["input"];
  outcomeAgencyCode: Scalars["String"]["input"];
};

export type CreateOfficeInput = {
  agencyCode: Scalars["String"]["input"];
  geoOrganizationUnitCode: Scalars["String"]["input"];
};

export type CreatePreventionInput = {
  complaintId?: InputMaybe<Scalars["String"]["input"]>;
  complaintOutcomeGuid?: InputMaybe<Scalars["String"]["input"]>;
  createUserId: Scalars["String"]["input"];
  outcomeAgencyCode: Scalars["String"]["input"];
  prevention: PreventionInput;
};

export type CreateUpdateContraventionInput = {
  community: Scalars["String"]["input"];
  date?: InputMaybe<Scalars["DateTime"]["input"]>;
  investigationGuid: Scalars["String"]["input"];
  investigationPartyGuids?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
  legislationReference: Scalars["String"]["input"];
  quantity?: InputMaybe<Scalars["Int"]["input"]>;
  selectedPartyGuid?: InputMaybe<Scalars["String"]["input"]>;
  speciesCode?: InputMaybe<Scalars["String"]["input"]>;
  speciesOtherText?: InputMaybe<Scalars["String"]["input"]>;
  wildlifeManagementUnitCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateUpdateExhibitInput = {
  appUserIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  collectedAppUserGuidRef?: InputMaybe<Scalars["String"]["input"]>;
  description?: InputMaybe<Scalars["String"]["input"]>;
  exhibitGuid?: InputMaybe<Scalars["String"]["input"]>;
  intakeDate: Scalars["DateTime"]["input"];
  intakeTime?: InputMaybe<Scalars["DateTime"]["input"]>;
  investigationGuid?: InputMaybe<Scalars["String"]["input"]>;
  locationOfIntake?: InputMaybe<Scalars["String"]["input"]>;
  propertyTagNumber?: InputMaybe<Scalars["String"]["input"]>;
  propertyType?: InputMaybe<Scalars["String"]["input"]>;
  quantity?: InputMaybe<Scalars["Int"]["input"]>;
  seizedFromPartyGuid?: InputMaybe<Scalars["String"]["input"]>;
  taskGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateUpdateTaskInput = {
  appUserIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  assignedUserIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  description?: InputMaybe<Scalars["String"]["input"]>;
  dueDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  investigationIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  subject?: InputMaybe<Scalars["String"]["input"]>;
  taskCategoryTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  taskIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  taskStatusCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type CreateWildlifeInput = {
  complaintId: Scalars["String"]["input"];
  createUserId: Scalars["String"]["input"];
  outcomeAgencyCode: Scalars["String"]["input"];
  wildlife: WildlifeInput;
};

export type DeactivateInvestigationAttachmentReferenceInput = {
  investigationPartyGuid: Scalars["String"]["input"];
  objectId: Scalars["String"]["input"];
};

export type Decision = {
  __typename?: "Decision";
  actionTaken?: Maybe<Scalars["String"]["output"]>;
  actionTakenDate?: Maybe<Scalars["DateTime"]["output"]>;
  actionTakenLongDescription?: Maybe<Scalars["String"]["output"]>;
  assignedTo?: Maybe<Scalars["String"]["output"]>;
  discharge?: Maybe<Scalars["String"]["output"]>;
  dischargeLongDescription?: Maybe<Scalars["String"]["output"]>;
  id?: Maybe<Scalars["String"]["output"]>;
  inspectionNumber?: Maybe<Scalars["String"]["output"]>;
  ipmAuthCategory?: Maybe<Scalars["String"]["output"]>;
  ipmAuthCategoryLongDescription?: Maybe<Scalars["String"]["output"]>;
  leadAgency?: Maybe<Scalars["String"]["output"]>;
  leadAgencyLongDescription?: Maybe<Scalars["String"]["output"]>;
  nonCompliance?: Maybe<Scalars["String"]["output"]>;
  nonComplianceLongDescription?: Maybe<Scalars["String"]["output"]>;
  rationale?: Maybe<Scalars["String"]["output"]>;
  schedule?: Maybe<Scalars["String"]["output"]>;
  scheduleLongDescription?: Maybe<Scalars["String"]["output"]>;
  sector?: Maybe<Scalars["String"]["output"]>;
  sectorLongDescription?: Maybe<Scalars["String"]["output"]>;
};

export type DecisionInput = {
  actionTaken?: InputMaybe<Scalars["String"]["input"]>;
  actionTakenDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  assignedTo?: InputMaybe<Scalars["String"]["input"]>;
  discharge?: InputMaybe<Scalars["String"]["input"]>;
  id?: InputMaybe<Scalars["String"]["input"]>;
  inspectionNumber?: InputMaybe<Scalars["String"]["input"]>;
  ipmAuthCategory?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency?: InputMaybe<Scalars["String"]["input"]>;
  nonCompliance?: InputMaybe<Scalars["String"]["input"]>;
  rationale?: InputMaybe<Scalars["String"]["input"]>;
  schedule?: InputMaybe<Scalars["String"]["input"]>;
  sector?: InputMaybe<Scalars["String"]["input"]>;
};

export type DeleteAuthorizationOutcomeInput = {
  complaintOutcomeGuid: Scalars["String"]["input"];
  id: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
};

export type DeleteEquipmentInput = {
  id: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
};

export type DeleteNoteInput = {
  actor: Scalars["String"]["input"];
  complaintOutcomeGuid: Scalars["String"]["input"];
  id: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
};

export type DeletePreventionInput = {
  complaintId: Scalars["String"]["input"];
  id: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
};

export type DeleteWildlifeInput = {
  actor: Scalars["String"]["input"];
  complaintOutcomeGuid: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
  wildlifeId: Scalars["String"]["input"];
};

export type DiaryDate = {
  __typename?: "DiaryDate";
  addedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  addedUserGuid?: Maybe<Scalars["String"]["output"]>;
  description?: Maybe<Scalars["String"]["output"]>;
  diaryDateGuid?: Maybe<Scalars["String"]["output"]>;
  dueDate?: Maybe<Scalars["Date"]["output"]>;
  investigationGuid?: Maybe<Scalars["String"]["output"]>;
  taskGuid?: Maybe<Scalars["String"]["output"]>;
  updatedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  updatedUserGuid?: Maybe<Scalars["String"]["output"]>;
};

export type DiaryDateInput = {
  description?: InputMaybe<Scalars["String"]["input"]>;
  diaryDateGuid?: InputMaybe<Scalars["String"]["input"]>;
  dueDate: Scalars["DateTime"]["input"];
  investigationGuid: Scalars["String"]["input"];
  taskGuid?: InputMaybe<Scalars["String"]["input"]>;
  userGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type DischargeCode = {
  __typename?: "DischargeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  dischargeCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Drug = {
  __typename?: "Drug";
  additionalComments?: Maybe<Scalars["String"]["output"]>;
  amountUsed?: Maybe<Scalars["String"]["output"]>;
  drug?: Maybe<Scalars["String"]["output"]>;
  drugDescription?: Maybe<Scalars["String"]["output"]>;
  id?: Maybe<Scalars["String"]["output"]>;
  injectionMethod?: Maybe<Scalars["String"]["output"]>;
  injectionMethodDescription?: Maybe<Scalars["String"]["output"]>;
  order?: Maybe<Scalars["Int"]["output"]>;
  remainingUse?: Maybe<Scalars["String"]["output"]>;
  remainingUseDescription?: Maybe<Scalars["String"]["output"]>;
  vial?: Maybe<Scalars["String"]["output"]>;
};

export type DrugCode = {
  __typename?: "DrugCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  drugCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type DrugInput = {
  additionalComments?: InputMaybe<Scalars["String"]["input"]>;
  amountUsed: Scalars["String"]["input"];
  drug: Scalars["String"]["input"];
  id?: InputMaybe<Scalars["String"]["input"]>;
  injectionMethod: Scalars["String"]["input"];
  order?: InputMaybe<Scalars["Int"]["input"]>;
  remainingUse?: InputMaybe<Scalars["String"]["input"]>;
  vial: Scalars["String"]["input"];
};

export type DrugMethodCode = {
  __typename?: "DrugMethodCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  drugMethodCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type DrugRemainingOutcomeCode = {
  __typename?: "DrugRemainingOutcomeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  drugRemainingOutcomeCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type EarCode = {
  __typename?: "EarCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  earCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type EarTag = {
  __typename?: "EarTag";
  ear?: Maybe<Scalars["String"]["output"]>;
  earDescription?: Maybe<Scalars["String"]["output"]>;
  id?: Maybe<Scalars["String"]["output"]>;
  identifier?: Maybe<Scalars["String"]["output"]>;
  order?: Maybe<Scalars["Int"]["output"]>;
};

export type EarTagInput = {
  ear: Scalars["String"]["input"];
  id?: InputMaybe<Scalars["String"]["input"]>;
  identifier: Scalars["String"]["input"];
  order?: InputMaybe<Scalars["Int"]["input"]>;
};

export type EnforcementAction = {
  __typename?: "EnforcementAction";
  activeIndicator: Scalars["Boolean"]["output"];
  administrativePenaltyStatusCode?: Maybe<Scalars["String"]["output"]>;
  appUserIdentifier: Scalars["String"]["output"];
  appealHearingDate?: Maybe<Scalars["DateTime"]["output"]>;
  approvalInd?: Maybe<Scalars["Boolean"]["output"]>;
  comment?: Maybe<Scalars["String"]["output"]>;
  contraventionPartyXrefIdentifier: Scalars["String"]["output"];
  courtProsecutionStatusCode?: Maybe<Scalars["String"]["output"]>;
  dateIssued: Scalars["DateTime"]["output"];
  dateServed?: Maybe<Scalars["DateTime"]["output"]>;
  decisionDate?: Maybe<Scalars["DateTime"]["output"]>;
  effectiveDate?: Maybe<Scalars["DateTime"]["output"]>;
  endDate?: Maybe<Scalars["DateTime"]["output"]>;
  enforcementActionCode: EnforcementActionCode;
  enforcementActionIdentifier: Scalars["String"]["output"];
  hearingDate?: Maybe<Scalars["DateTime"]["output"]>;
  issuingOfficerIdentifier?: Maybe<Scalars["String"]["output"]>;
  orderStatusCode?: Maybe<Scalars["String"]["output"]>;
  orderTypeCode?: Maybe<Scalars["String"]["output"]>;
  remediationRequired?: Maybe<Scalars["Boolean"]["output"]>;
  sanctionStatusCode?: Maybe<Scalars["String"]["output"]>;
  sanctionTypeCode?: Maybe<Scalars["String"]["output"]>;
  ticket?: Maybe<Ticket>;
  warningNumber?: Maybe<Scalars["String"]["output"]>;
};

export type EnforcementActionCode = {
  __typename?: "EnforcementActionCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  agencyCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  enforcementActionCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  noEnforcementActionIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type EquipmentActionInput = {
  actionCode?: InputMaybe<Scalars["String"]["input"]>;
  actionGuid?: InputMaybe<Scalars["String"]["input"]>;
  activeIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  actor?: InputMaybe<Scalars["String"]["input"]>;
  date?: InputMaybe<Scalars["DateTime"]["input"]>;
};

export type EquipmentCode = {
  __typename?: "EquipmentCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  equipmentCode?: Maybe<Scalars["String"]["output"]>;
  hasQuantityIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  isTrapIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type EquipmentDetails = {
  __typename?: "EquipmentDetails";
  actions?: Maybe<Array<Maybe<CaseFileAction>>>;
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  address?: Maybe<Scalars["String"]["output"]>;
  createDate?: Maybe<Scalars["DateTime"]["output"]>;
  id?: Maybe<Scalars["String"]["output"]>;
  quantity?: Maybe<Scalars["Int"]["output"]>;
  typeCode?: Maybe<Scalars["String"]["output"]>;
  typeDescription?: Maybe<Scalars["String"]["output"]>;
  wasAnimalCaptured?: Maybe<Scalars["String"]["output"]>;
  xCoordinate?: Maybe<Scalars["String"]["output"]>;
  yCoordinate?: Maybe<Scalars["String"]["output"]>;
};

export type EquipmentDetailsInput = {
  actions: Array<InputMaybe<EquipmentActionInput>>;
  activeIndicator: Scalars["Boolean"]["input"];
  address?: InputMaybe<Scalars["String"]["input"]>;
  id?: InputMaybe<Scalars["String"]["input"]>;
  quantity?: InputMaybe<Scalars["Int"]["input"]>;
  typeCode: Scalars["String"]["input"];
  wasAnimalCaptured?: InputMaybe<Scalars["String"]["input"]>;
  xCoordinate?: InputMaybe<Scalars["String"]["input"]>;
  yCoordinate?: InputMaybe<Scalars["String"]["input"]>;
};

export type EquipmentStatusCode = {
  __typename?: "EquipmentStatusCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  equipmentStatusCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Event = {
  __typename?: "Event";
  actorEntityTypeCode: EventEntityTypeCode;
  actorId: Scalars["String"]["output"];
  content?: Maybe<Scalars["JSONObject"]["output"]>;
  eventGuid: Scalars["String"]["output"];
  eventVerbTypeCode: EventVerbTypeCode;
  publishedTimestamp: Scalars["DateTime"]["output"];
  sourceEntityTypeCode?: Maybe<EventEntityTypeCode>;
  sourceId?: Maybe<Scalars["String"]["output"]>;
  targetEntityTypeCode: EventEntityTypeCode;
  targetId: Scalars["String"]["output"];
};

export type EventCreateInput = {
  actorEntityTypeCode: Scalars["String"]["input"];
  actorId: Scalars["String"]["input"];
  content?: InputMaybe<Scalars["JSONObject"]["input"]>;
  eventVerbTypeCode: Scalars["String"]["input"];
  sourceEntityTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  sourceId?: InputMaybe<Scalars["String"]["input"]>;
  targetEntityTypeCode: Scalars["String"]["input"];
  targetId: Scalars["String"]["input"];
};

export type EventEntityTypeCode = {
  __typename?: "EventEntityTypeCode";
  activeInd: Scalars["Boolean"]["output"];
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  eventEntityTypeCode: Scalars["String"]["output"];
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription: Scalars["String"]["output"];
};

export type EventFilters = {
  actorId?: InputMaybe<Scalars["String"]["input"]>;
  endDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  eventVerbTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  sortBy?: InputMaybe<Scalars["String"]["input"]>;
  sortOrder?: InputMaybe<Scalars["String"]["input"]>;
  sourceId?: InputMaybe<Scalars["String"]["input"]>;
  startDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  targetId?: InputMaybe<Scalars["String"]["input"]>;
};

export type EventResult = {
  __typename?: "EventResult";
  items: Array<Event>;
  pageInfo: PageInfo;
};

export type EventVerbTypeCode = {
  __typename?: "EventVerbTypeCode";
  activeInd: Scalars["Boolean"]["output"];
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  eventVerbTypeCode: Scalars["String"]["output"];
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription: Scalars["String"]["output"];
};

export type Exhibit = {
  __typename?: "Exhibit";
  activeIndicator: Scalars["Boolean"]["output"];
  collectedAppUserGuidRef: Scalars["String"]["output"];
  createdDate: Scalars["DateTime"]["output"];
  description: Scalars["String"]["output"];
  exhibitDisplayNumber: Scalars["String"]["output"];
  exhibitGuid: Scalars["String"]["output"];
  exhibitNumber: Scalars["String"]["output"];
  intakeDate: Scalars["DateTime"]["output"];
  intakeTime?: Maybe<Scalars["DateTime"]["output"]>;
  investigationGuid: Scalars["String"]["output"];
  locationOfIntake?: Maybe<Scalars["String"]["output"]>;
  propertyTagNumber: Scalars["String"]["output"];
  propertyType: Scalars["String"]["output"];
  quantity?: Maybe<Scalars["Int"]["output"]>;
  seizedFromAddress?: Maybe<Scalars["String"]["output"]>;
  seizedFromFirstName?: Maybe<Scalars["String"]["output"]>;
  seizedFromLastName?: Maybe<Scalars["String"]["output"]>;
  seizedFromParty?: Maybe<InvestigationParty>;
  seizedFromPhoneNumber?: Maybe<Scalars["String"]["output"]>;
  taskGuid: Scalars["String"]["output"];
  updatedDate?: Maybe<Scalars["DateTime"]["output"]>;
};

export type ExhibitFilters = {
  intakeEndDate?: InputMaybe<Scalars["String"]["input"]>;
  intakeStartDate?: InputMaybe<Scalars["String"]["input"]>;
  investigationGuid: Scalars["String"]["input"];
  officerFilter?: InputMaybe<Scalars["String"]["input"]>;
  propertyTypeFilter?: InputMaybe<Scalars["String"]["input"]>;
  search?: InputMaybe<Scalars["String"]["input"]>;
  sortBy?: InputMaybe<Scalars["String"]["input"]>;
  sortOrder?: InputMaybe<Scalars["String"]["input"]>;
  taskFilter?: InputMaybe<Scalars["String"]["input"]>;
};

export type ExhibitResult = {
  __typename?: "ExhibitResult";
  items: Array<Exhibit>;
  pageInfo: PageInfo;
};

export type EyeColourCode = {
  __typename?: "EyeColourCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  eyeColourCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type FacialHairStyleCode = {
  __typename?: "FacialHairStyleCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  facialHairStyleCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type GenderCode = {
  __typename?: "GenderCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  genderCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type GeoOrgUnitTypeCode = {
  __typename?: "GeoOrgUnitTypeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  geoOrgUnitTypeCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type GeoOrganizationUnitCode = {
  __typename?: "GeoOrganizationUnitCode";
  administrativeOfficeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  effectiveDate?: Maybe<Scalars["DateTime"]["output"]>;
  expiryDate?: Maybe<Scalars["DateTime"]["output"]>;
  geoOrgUnitTypeCode?: Maybe<Scalars["String"]["output"]>;
  geoOrganizationUnitCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type HWCROutcomeActionedByCode = {
  __typename?: "HWCROutcomeActionedByCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  hwcrOutcomeActionedByCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type HWCROutcomeCode = {
  __typename?: "HWCROutcomeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  hwcrOutcomeCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type HairColourCode = {
  __typename?: "HairColourCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  hairColourCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type HairLengthCode = {
  __typename?: "HairLengthCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  hairLengthCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type IPMAuthCategoryCodeType = {
  __typename?: "IPMAuthCategoryCodeType";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  ipmAuthCategoryCode: Scalars["String"]["output"];
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type IcbcImport = {
  __typename?: "IcbcImport";
  createUserId?: Maybe<Scalars["String"]["output"]>;
  createUtcTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  fileHash: Scalars["String"]["output"];
  fileName: Scalars["String"]["output"];
  icbcImportGuid?: Maybe<Scalars["String"]["output"]>;
  isAlreadyImported?: Maybe<Scalars["Boolean"]["output"]>;
  lastReportDate?: Maybe<Scalars["Date"]["output"]>;
  notFoundCount: Scalars["Int"]["output"];
  otherAgencyCount: Scalars["Int"]["output"];
  reportDate: Scalars["Date"]["output"];
  rowCount: Scalars["Int"]["output"];
  unchangedCount: Scalars["Int"]["output"];
  updateCount: Scalars["Int"]["output"];
  warnings: Array<IcbcImportWarning>;
};

export type IcbcImportInput = {
  fileContent: Scalars["String"]["input"];
  fileName: Scalars["String"]["input"];
};

export type IcbcImportWarning = {
  __typename?: "IcbcImportWarning";
  contraventionNumber?: Maybe<Scalars["Int"]["output"]>;
  detail?: Maybe<Scalars["String"]["output"]>;
  investigationGuid?: Maybe<Scalars["String"]["output"]>;
  investigationName?: Maybe<Scalars["String"]["output"]>;
  lineNumber?: Maybe<Scalars["Int"]["output"]>;
  message: Scalars["String"]["output"];
  ticketNumber?: Maybe<Scalars["String"]["output"]>;
};

export type ImageUpdateInput = {
  fileName: Scalars["String"]["input"];
  verb: Scalars["String"]["input"];
};

export type InactionJustificationType = {
  __typename?: "InactionJustificationType";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  inactionJustificationCode: Scalars["String"]["output"];
  longDescription?: Maybe<Scalars["String"]["output"]>;
  outcomeAgencyCode: Scalars["String"]["output"];
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Inspection = {
  __typename?: "Inspection";
  community?: Maybe<Scalars["String"]["output"]>;
  createdByAppUserGuid?: Maybe<Scalars["String"]["output"]>;
  description?: Maybe<Scalars["String"]["output"]>;
  inspectionGuid?: Maybe<Scalars["String"]["output"]>;
  inspectionStatus?: Maybe<InspectionStatusCode>;
  leadAgency?: Maybe<Scalars["String"]["output"]>;
  locationAddress?: Maybe<Scalars["String"]["output"]>;
  locationDescription?: Maybe<Scalars["String"]["output"]>;
  locationGeometry?: Maybe<Scalars["Point"]["output"]>;
  name?: Maybe<Scalars["String"]["output"]>;
  openedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  parties?: Maybe<Array<Maybe<InspectionParty>>>;
  updatedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
};

export type InspectionBusiness = {
  __typename?: "InspectionBusiness";
  businessGuid: Scalars["String"]["output"];
  businessReference?: Maybe<Scalars["String"]["output"]>;
  name: Scalars["String"]["output"];
  partyGuid: Scalars["String"]["output"];
};

export type InspectionFilters = {
  endDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  inspectionStatus?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency?: InputMaybe<Scalars["String"]["input"]>;
  search?: InputMaybe<Scalars["String"]["input"]>;
  sortBy?: InputMaybe<Scalars["String"]["input"]>;
  sortOrder?: InputMaybe<Scalars["String"]["input"]>;
  startDate?: InputMaybe<Scalars["DateTime"]["input"]>;
};

export type InspectionParty = {
  __typename?: "InspectionParty";
  business?: Maybe<InspectionBusiness>;
  inspectionGuid: Scalars["String"]["output"];
  partyAssociationRole?: Maybe<Scalars["String"]["output"]>;
  partyIdentifier: Scalars["String"]["output"];
  partyReference?: Maybe<Scalars["String"]["output"]>;
  partyTypeCode: Scalars["String"]["output"];
  person?: Maybe<InspectionPerson>;
};

export type InspectionPerson = {
  __typename?: "InspectionPerson";
  firstName: Scalars["String"]["output"];
  lastName: Scalars["String"]["output"];
  middleNames?: Maybe<Scalars["String"]["output"]>;
  partyGuid: Scalars["String"]["output"];
  personGuid: Scalars["String"]["output"];
  personReference?: Maybe<Scalars["String"]["output"]>;
};

export type InspectionResult = {
  __typename?: "InspectionResult";
  items: Array<Inspection>;
  pageInfo: PageInfo;
};

export type InspectionSearchMapParameters = {
  bbox?: InputMaybe<Scalars["String"]["input"]>;
  filters?: InputMaybe<InspectionFilters>;
  zoom: Scalars["Int"]["input"];
};

export type InspectionStatusCode = {
  __typename?: "InspectionStatusCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  inspectionStatusCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Investigation = {
  __typename?: "Investigation";
  adminSupportGuids?: Maybe<Array<Scalars["String"]["output"]>>;
  caseIdentifier?: Maybe<Scalars["String"]["output"]>;
  collaborators?: Maybe<Array<Maybe<AppUserActivityXref>>>;
  community?: Maybe<Scalars["String"]["output"]>;
  contraventions?: Maybe<Array<Maybe<Contravention>>>;
  createdByAppUserGuid?: Maybe<Scalars["String"]["output"]>;
  description?: Maybe<Scalars["String"]["output"]>;
  discoveryDate?: Maybe<Scalars["DateTime"]["output"]>;
  discoveryTime?: Maybe<Scalars["DateTime"]["output"]>;
  fileCoordinatorGuid?: Maybe<Scalars["String"]["output"]>;
  investigationGuid?: Maybe<Scalars["String"]["output"]>;
  investigationSourceCode?: Maybe<Scalars["String"]["output"]>;
  investigationStatus?: Maybe<InvestigationStatusCode>;
  leadAgency?: Maybe<Scalars["String"]["output"]>;
  locationAddress?: Maybe<Scalars["String"]["output"]>;
  locationDescription?: Maybe<Scalars["String"]["output"]>;
  locationGeometry?: Maybe<Scalars["Point"]["output"]>;
  name?: Maybe<Scalars["String"]["output"]>;
  openedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  parties?: Maybe<Array<Maybe<InvestigationParty>>>;
  primaryInvestigatorGuid?: Maybe<Scalars["String"]["output"]>;
  supervisorGuid?: Maybe<Scalars["String"]["output"]>;
  tasks?: Maybe<Array<Maybe<Task>>>;
  updatedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
};

export type InvestigationAddress = {
  __typename?: "InvestigationAddress";
  address?: Maybe<Scalars["String"]["output"]>;
  addressGuid?: Maybe<Scalars["String"]["output"]>;
  addressName?: Maybe<Scalars["String"]["output"]>;
  city?: Maybe<Scalars["String"]["output"]>;
  contactMethods?: Maybe<Array<Maybe<InvestigationContactMethod>>>;
  country?: Maybe<Scalars["String"]["output"]>;
  displayInInvestigation?: Maybe<Scalars["Boolean"]["output"]>;
  isPrimary?: Maybe<Scalars["Boolean"]["output"]>;
  postalCode?: Maybe<Scalars["String"]["output"]>;
  province?: Maybe<Scalars["String"]["output"]>;
};

export type InvestigationAlias = {
  __typename?: "InvestigationAlias";
  aliasGuid: Scalars["String"]["output"];
  name: Scalars["String"]["output"];
};

export type InvestigationAssignees = {
  __typename?: "InvestigationAssignees";
  adminSupports: Array<Scalars["String"]["output"]>;
  fileCoordinators: Array<Scalars["String"]["output"]>;
  primaryInvestigators: Array<Scalars["String"]["output"]>;
  supervisors: Array<Scalars["String"]["output"]>;
};

export type InvestigationAttachmentReference = {
  __typename?: "InvestigationAttachmentReference";
  activeInd: Scalars["Boolean"]["output"];
  createdAt: Scalars["DateTime"]["output"];
  fileName: Scalars["String"]["output"];
  objectId: Scalars["String"]["output"];
  thumbObjectId?: Maybe<Scalars["String"]["output"]>;
  thumbVersion?: Maybe<Scalars["String"]["output"]>;
  version: Scalars["String"]["output"];
};

export type InvestigationBusiness = {
  __typename?: "InvestigationBusiness";
  addresses?: Maybe<Array<Maybe<InvestigationAddress>>>;
  aliases?: Maybe<Array<Maybe<InvestigationAlias>>>;
  businessGuid: Scalars["String"]["output"];
  businessIdentifiers?: Maybe<Array<Maybe<InvestigationBusinessIdentifier>>>;
  businessReference?: Maybe<Scalars["String"]["output"]>;
  contactMethods?: Maybe<Array<Maybe<InvestigationContactMethod>>>;
  contactPeople?: Maybe<Array<Maybe<InvestigationBusinessPerson>>>;
  name?: Maybe<Scalars["String"]["output"]>;
  partyGuid: Scalars["String"]["output"];
  safetyConcernIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  safetyConcernReason?: Maybe<Scalars["String"]["output"]>;
};

export type InvestigationBusinessIdentifier = {
  __typename?: "InvestigationBusinessIdentifier";
  businessIdentifierGuid?: Maybe<Scalars["String"]["output"]>;
  businessIdentifierReference?: Maybe<Scalars["String"]["output"]>;
  identifierCode: Scalars["String"]["output"];
  identifierValue: Scalars["String"]["output"];
};

export type InvestigationBusinessPerson = {
  __typename?: "InvestigationBusinessPerson";
  associatedAddresses?: Maybe<Array<Maybe<InvestigationBusinessPersonAddress>>>;
  business?: Maybe<InvestigationBusiness>;
  businessPersonXrefGuid?: Maybe<Scalars["String"]["output"]>;
  contactMethods?: Maybe<Array<Maybe<InvestigationContactMethod>>>;
  displayInInvestigation?: Maybe<Scalars["Boolean"]["output"]>;
  isPrimary?: Maybe<Scalars["Boolean"]["output"]>;
  person?: Maybe<InvestigationPerson>;
  title?: Maybe<Scalars["String"]["output"]>;
};

export type InvestigationBusinessPersonAddress = {
  __typename?: "InvestigationBusinessPersonAddress";
  activeInd: Scalars["Boolean"]["output"];
  address: InvestigationAddress;
  businessPerson: InvestigationBusinessPerson;
  businessPersonAddressXrefGuid: Scalars["String"]["output"];
};

export type InvestigationCloseEligibility = {
  __typename?: "InvestigationCloseEligibility";
  contraventionsWithoutDecisionCount: Scalars["Int"]["output"];
  isEligible: Scalars["Boolean"]["output"];
  openTaskCount: Scalars["Int"]["output"];
};

export type InvestigationContactMethod = {
  __typename?: "InvestigationContactMethod";
  contactMethodGuid: Scalars["String"]["output"];
  isPrimary: Scalars["Boolean"]["output"];
  typeCode: Scalars["String"]["output"];
  value: Scalars["String"]["output"];
};

export type InvestigationFilters = {
  act?: InputMaybe<Scalars["String"]["input"]>;
  adminSupport?: InputMaybe<Scalars["String"]["input"]>;
  community?: InputMaybe<Scalars["String"]["input"]>;
  decision?: InputMaybe<Scalars["String"]["input"]>;
  endDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  fileCoordinator?: InputMaybe<Scalars["String"]["input"]>;
  investigationSource?: InputMaybe<Scalars["String"]["input"]>;
  investigationStatus?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency?: InputMaybe<Scalars["String"]["input"]>;
  noEnforcementAction?: InputMaybe<Scalars["Boolean"]["input"]>;
  primaryInvestigator?: InputMaybe<Scalars["String"]["input"]>;
  region?: InputMaybe<Scalars["String"]["input"]>;
  regulation?: InputMaybe<Scalars["String"]["input"]>;
  search?: InputMaybe<Scalars["String"]["input"]>;
  sortBy?: InputMaybe<Scalars["String"]["input"]>;
  sortOrder?: InputMaybe<Scalars["String"]["input"]>;
  startDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  supervisor?: InputMaybe<Scalars["String"]["input"]>;
  zone?: InputMaybe<Scalars["String"]["input"]>;
};

export type InvestigationParty = {
  __typename?: "InvestigationParty";
  addresses?: Maybe<Array<Maybe<InvestigationAddress>>>;
  aliases?: Maybe<Array<Maybe<InvestigationAlias>>>;
  attachmentReferences?: Maybe<Array<Maybe<InvestigationAttachmentReference>>>;
  business?: Maybe<InvestigationBusiness>;
  contactMethods?: Maybe<Array<Maybe<InvestigationContactMethod>>>;
  enforcementActions?: Maybe<Array<Maybe<EnforcementAction>>>;
  externalIds?: Maybe<Array<Maybe<InvestigationPartyExternalId>>>;
  investigationGuid: Scalars["String"]["output"];
  isUpToDate?: Maybe<Scalars["Boolean"]["output"]>;
  partyAssociationRole?: Maybe<Scalars["String"]["output"]>;
  partyIdentifier: Scalars["String"]["output"];
  partyReference?: Maybe<Scalars["String"]["output"]>;
  partyTypeCode: Scalars["String"]["output"];
  person?: Maybe<InvestigationPerson>;
  placeholderName?: Maybe<Scalars["String"]["output"]>;
};

export type InvestigationPartyExternalId = {
  __typename?: "InvestigationPartyExternalId";
  externalIdCode: Scalars["String"]["output"];
  externalIdValue: Scalars["String"]["output"];
  partyExternalIdGuid: Scalars["String"]["output"];
};

export type InvestigationPerson = {
  __typename?: "InvestigationPerson";
  additionalDescriptors?: Maybe<Scalars["String"]["output"]>;
  additionalHairDescriptors?: Maybe<Scalars["String"]["output"]>;
  approximateAgeCode?: Maybe<Scalars["String"]["output"]>;
  buildCode?: Maybe<Scalars["String"]["output"]>;
  comments?: Maybe<Scalars["String"]["output"]>;
  complexionCode?: Maybe<Scalars["String"]["output"]>;
  dateOfBirth?: Maybe<Scalars["DateTime"]["output"]>;
  driversLicenseClass?: Maybe<Scalars["String"]["output"]>;
  driversLicenseCountryCode?: Maybe<Scalars["String"]["output"]>;
  driversLicenseCountrySubdivisionCode?: Maybe<Scalars["String"]["output"]>;
  driversLicenseNumber?: Maybe<Scalars["String"]["output"]>;
  eyeColourCode?: Maybe<Scalars["String"]["output"]>;
  eyeColourOther?: Maybe<Scalars["String"]["output"]>;
  facialHairIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  facialHairStyleCodes?: Maybe<Array<Maybe<InvestigationPersonFacialHairStyleCodeRef>>>;
  firstName: Scalars["String"]["output"];
  genderCode?: Maybe<Scalars["String"]["output"]>;
  hairColourCode?: Maybe<Scalars["String"]["output"]>;
  hairColourOther?: Maybe<Scalars["String"]["output"]>;
  hairLengthCode?: Maybe<Scalars["String"]["output"]>;
  heightInCm?: Maybe<Scalars["Float"]["output"]>;
  lastName: Scalars["String"]["output"];
  middleNames?: Maybe<Scalars["String"]["output"]>;
  partyGuid: Scalars["String"]["output"];
  personGuid: Scalars["String"]["output"];
  personReference?: Maybe<Scalars["String"]["output"]>;
  safetyConcernIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  safetyConcernReason?: Maybe<Scalars["String"]["output"]>;
  sexCode?: Maybe<Scalars["String"]["output"]>;
  tattooDescription?: Maybe<Scalars["String"]["output"]>;
  tattooIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  weightInKg?: Maybe<Scalars["Float"]["output"]>;
};

export type InvestigationPersonFacialHairStyleCodeRef = {
  __typename?: "InvestigationPersonFacialHairStyleCodeRef";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  facialHairStyleCode?: Maybe<Scalars["String"]["output"]>;
  personFacialHairStyleCodeReference?: Maybe<Scalars["String"]["output"]>;
  personFacialStyleHairCodeGuid?: Maybe<Scalars["String"]["output"]>;
  personGuid?: Maybe<Scalars["String"]["output"]>;
};

export type InvestigationPersonFacialHairStyleCodeRefInput = {
  activeIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  facialHairStyleCode?: InputMaybe<Scalars["String"]["input"]>;
  personFacialHairStyleCodeReference?: InputMaybe<Scalars["String"]["input"]>;
  personFacialStyleHairCodeGuid?: InputMaybe<Scalars["String"]["input"]>;
  personGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type InvestigationResult = {
  __typename?: "InvestigationResult";
  items: Array<Investigation>;
  pageInfo: PageInfo;
};

export type InvestigationSearchMapParameters = {
  bbox?: InputMaybe<Scalars["String"]["input"]>;
  filters?: InputMaybe<InvestigationFilters>;
  zoom: Scalars["Int"]["input"];
};

export type InvestigationSourceCode = {
  __typename?: "InvestigationSourceCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  investigationSourceCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type InvestigationStatusCode = {
  __typename?: "InvestigationStatusCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  investigationStatusCode?: Maybe<Scalars["String"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type KeyValuePair = {
  __typename?: "KeyValuePair";
  key?: Maybe<Scalars["String"]["output"]>;
  value?: Maybe<Scalars["String"]["output"]>;
};

export type KeyValuePairInput = {
  key?: InputMaybe<Scalars["String"]["input"]>;
  value?: InputMaybe<Scalars["String"]["input"]>;
};

export type Legislation = {
  __typename?: "Legislation";
  alternateText?: Maybe<Scalars["String"]["output"]>;
  ancestors?: Maybe<Array<Maybe<Legislation>>>;
  animalInformationDisplayType?: Maybe<AnimalInformationDisplayType>;
  citation?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  fullCitation?: Maybe<Scalars["String"]["output"]>;
  isEnabled: Scalars["Boolean"]["output"];
  legislationGuid?: Maybe<Scalars["String"]["output"]>;
  legislationSourceGuid?: Maybe<Scalars["String"]["output"]>;
  legislationText?: Maybe<Scalars["String"]["output"]>;
  legislationTypeCode?: Maybe<Scalars["String"]["output"]>;
  parentGuid?: Maybe<Scalars["String"]["output"]>;
  sectionTitle?: Maybe<Scalars["String"]["output"]>;
  sourceAcronym?: Maybe<Scalars["String"]["output"]>;
  sourceType?: Maybe<Scalars["String"]["output"]>;
  sourceUrl?: Maybe<Scalars["String"]["output"]>;
  versionEffectiveDate?: Maybe<Scalars["String"]["output"]>;
};

export type LegislationSource = {
  __typename?: "LegislationSource";
  acronym?: Maybe<Scalars["String"]["output"]>;
  activeInd: Scalars["Boolean"]["output"];
  agencyCode: Scalars["String"]["output"];
  animalInformationDisplayType: AnimalInformationDisplayType;
  createUserId?: Maybe<Scalars["String"]["output"]>;
  createUtcTimestamp?: Maybe<Scalars["String"]["output"]>;
  externalKey?: Maybe<Scalars["String"]["output"]>;
  legislationSourceGuid: Scalars["String"]["output"];
  longDescription?: Maybe<Scalars["String"]["output"]>;
  parentLegislationSourceGuid?: Maybe<Scalars["String"]["output"]>;
  regulationsSourceUrl?: Maybe<Scalars["String"]["output"]>;
  shortDescription: Scalars["String"]["output"];
  sourceType: Scalars["String"]["output"];
  sourceUrl?: Maybe<Scalars["String"]["output"]>;
};

export type LegislationType = {
  __typename?: "LegislationType";
  activeInd: Scalars["Boolean"]["output"];
  displayOrder: Scalars["Int"]["output"];
  legislationTypeCode: Scalars["String"]["output"];
  longDescription: Scalars["String"]["output"];
  shortDescription: Scalars["String"]["output"];
};

export type LegislationVersion = {
  __typename?: "LegislationVersion";
  createUserId?: Maybe<Scalars["String"]["output"]>;
  createUtcTimestamp?: Maybe<Scalars["String"]["output"]>;
  effectiveDate: Scalars["String"]["output"];
  importStatus: Scalars["String"]["output"];
  lastImportLog?: Maybe<Scalars["String"]["output"]>;
  lastImportTimestamp?: Maybe<Scalars["String"]["output"]>;
  legislationSourceGuid: Scalars["String"]["output"];
  legislationVersionGuid: Scalars["String"]["output"];
  parentLegislationVersionGuid?: Maybe<Scalars["String"]["output"]>;
  sourceEffectiveDate?: Maybe<Scalars["String"]["output"]>;
  sourceUrl?: Maybe<Scalars["String"]["output"]>;
};

export type Mutation = {
  __typename?: "Mutation";
  addCollaboratorToInvestigation: Investigation;
  addPartyToInspection: Inspection;
  addPartyToInvestigation: Array<InvestigationParty>;
  addPartyToInvestigationFromSharedParty: InvestigationParty;
  createAppUser?: Maybe<AppUser>;
  createAppUserTeamXref?: Maybe<AppUserTeamXref>;
  createAssessment: ComplaintOutcome;
  createAuthorizationOutcome: ComplaintOutcome;
  createCaseActivity: CaseActivity;
  createCaseFile: CaseFile;
  createContravention: Investigation;
  createDecision: ComplaintOutcome;
  createEnforcementAction: EnforcementAction;
  createEquipment: ComplaintOutcome;
  createEvent: Event;
  createExhibit: Exhibit;
  createIcbcImport: IcbcImport;
  createInspection: Inspection;
  createInvestigation: Investigation;
  createLegislationSource: LegislationSource;
  createLegislationVersion: LegislationVersion;
  createNote: ComplaintOutcome;
  createOffice?: Maybe<Office>;
  createPark: Park;
  createParkArea: ParkArea;
  createParty: Party;
  createPerson: Person;
  createPrevention: ComplaintOutcome;
  createReview: ComplaintOutcome;
  createTask: Task;
  createWildlife: ComplaintOutcome;
  deactivateInvestigationAttachmentReference: InvestigationAttachmentReference;
  deleteActivityNote: Scalars["Boolean"]["output"];
  deleteAppUserTeamXref?: Maybe<Scalars["Boolean"]["output"]>;
  deleteAuthorizationOutcome: ComplaintOutcome;
  deleteDiaryDate: Scalars["Boolean"]["output"];
  deleteDiaryDatesByTask: Scalars["Boolean"]["output"];
  deleteEquipment: Scalars["Boolean"]["output"];
  deleteLegislationSource: Scalars["Boolean"]["output"];
  deleteLegislationVersion: Scalars["Boolean"]["output"];
  deleteNote: ComplaintOutcome;
  deleteNotifications: Scalars["Int"]["output"];
  deletePark: Park;
  deleteParkArea: ParkArea;
  deletePerson: Person;
  deletePrevention: ComplaintOutcome;
  deleteWildlife: ComplaintOutcome;
  editPartyRoleInInvestigation: Investigation;
  recordInvestigationPartyImageChanges: Scalars["Boolean"]["output"];
  generateNotifications: Scalars["Int"]["output"];
  removeCaseActivity: CaseActivity;
  removeCollaboratorFromInvestigation: Investigation;
  removeContravention: Investigation;
  removeEnforcementAction: EnforcementAction;
  removeExhibit: Exhibit;
  removePartyFromInspection: Inspection;
  removePartyFromInvestigation: Investigation;
  removeTask: Task;
  replacePartyOnInvestigation: InvestigationParty;
  replacePartyOnInvestigationFromSharedParty: InvestigationParty;
  resetLegislationVersion: Scalars["Boolean"]["output"];
  saveActivityNote: ActivityNote;
  saveDiaryDate: DiaryDate;
  updateAppUser?: Maybe<AppUser>;
  updateAppUserTeamXref?: Maybe<AppUserTeamXref>;
  updateAssessment: ComplaintOutcome;
  updateAuthorizationOutcome: ComplaintOutcome;
  updateCaseFile: CaseFile;
  updateContravention: Investigation;
  updateDecision: ComplaintOutcome;
  updateEnforcementAction: EnforcementAction;
  updateEquipment: ComplaintOutcome;
  updateExhibit: Exhibit;
  updateInspection: Inspection;
  updateInvestigation: Investigation;
  updateInvestigationParty: Investigation;
  updateInvestigationPartyFromSharedParty: Investigation;
  updateInvestigationTimestamp: Investigation;
  updateLegislationConfiguration: Scalars["Boolean"]["output"];
  updateLegislationSource: LegislationSource;
  updateLegislationVersion: LegislationVersion;
  updateNote: ComplaintOutcome;
  updateNotification: Notification;
  updateNotificationsViewed: Scalars["Int"]["output"];
  updateOffice?: Maybe<Office>;
  updatePark: Park;
  updateParkArea: ParkArea;
  updateParty: Party;
  updatePerson: Person;
  updatePrevention: ComplaintOutcome;
  updateReview: ComplaintOutcome;
  updateSubscription: Scalars["Boolean"]["output"];
  updateTask: Task;
  updateTaskTimestamp: Task;
  updateWildlife: ComplaintOutcome;
};

export type MutationaddCollaboratorToInvestigationArgs = {
  appUserGuid: Scalars["String"]["input"];
  investigationGuid: Scalars["String"]["input"];
};

export type MutationaddPartyToInspectionArgs = {
  input: Array<InputMaybe<CreateInspectionPartyInput>>;
  inspectionGuid: Scalars["String"]["input"];
};

export type MutationaddPartyToInvestigationArgs = {
  input: Array<InputMaybe<CreateInvestigationPartyInput>>;
  investigationGuid: Scalars["String"]["input"];
};

export type MutationaddPartyToInvestigationFromSharedPartyArgs = {
  attachmentReferences?: InputMaybe<Array<InputMaybe<CreateAttachmentReferenceInput>>>;
  investigationGuid: Scalars["String"]["input"];
  partyAssociationRole: Scalars["String"]["input"];
  partyReference: Scalars["String"]["input"];
};

export type MutationcreateAppUserArgs = {
  input: CreateAppUserInput;
};

export type MutationcreateAppUserTeamXrefArgs = {
  input: CreateAppUserTeamXrefInput;
};

export type MutationcreateAssessmentArgs = {
  input: CreateAssessmentInput;
};

export type MutationcreateAuthorizationOutcomeArgs = {
  input: CreateAuthorizationOutcomeInput;
};

export type MutationcreateCaseActivityArgs = {
  input: CaseActivityCreateInput;
};

export type MutationcreateCaseFileArgs = {
  input: CaseFileCreateInput;
};

export type MutationcreateContraventionArgs = {
  input: CreateUpdateContraventionInput;
};

export type MutationcreateDecisionArgs = {
  input: CreateDecisionInput;
};

export type MutationcreateEnforcementActionArgs = {
  input: CreateEnforcementActionInput;
};

export type MutationcreateEquipmentArgs = {
  createEquipmentInput: CreateEquipmentInput;
};

export type MutationcreateEventArgs = {
  input: EventCreateInput;
};

export type MutationcreateExhibitArgs = {
  input: CreateUpdateExhibitInput;
};

export type MutationcreateIcbcImportArgs = {
  input: IcbcImportInput;
};

export type MutationcreateInspectionArgs = {
  input: CreateInspectionInput;
};

export type MutationcreateInvestigationArgs = {
  input: CreateInvestigationInput;
};

export type MutationcreateLegislationSourceArgs = {
  input: CreateLegislationSourceInput;
};

export type MutationcreateLegislationVersionArgs = {
  effectiveDate?: InputMaybe<Scalars["String"]["input"]>;
  legislationSourceGuid: Scalars["String"]["input"];
};

export type MutationcreateNoteArgs = {
  input: CreateNoteInput;
};

export type MutationcreateOfficeArgs = {
  input: CreateOfficeInput;
};

export type MutationcreateParkArgs = {
  input: ParkInput;
};

export type MutationcreateParkAreaArgs = {
  input: ParkAreaInput;
};

export type MutationcreatePartyArgs = {
  input: PartyCreateInput;
};

export type MutationcreatePersonArgs = {
  input: PersonInput;
};

export type MutationcreatePreventionArgs = {
  input: CreatePreventionInput;
};

export type MutationcreateReviewArgs = {
  reviewInput: ReviewInput;
};

export type MutationcreateTaskArgs = {
  input: CreateUpdateTaskInput;
};

export type MutationcreateWildlifeArgs = {
  input: CreateWildlifeInput;
};

export type MutationdeactivateInvestigationAttachmentReferenceArgs = {
  input: DeactivateInvestigationAttachmentReferenceInput;
};

export type MutationdeleteActivityNoteArgs = {
  activityNoteGuid: Scalars["String"]["input"];
};

export type MutationdeleteAppUserTeamXrefArgs = {
  appUserTeamXrefGuid: Scalars["String"]["input"];
};

export type MutationdeleteAuthorizationOutcomeArgs = {
  input: DeleteAuthorizationOutcomeInput;
};

export type MutationdeleteDiaryDateArgs = {
  diaryDateGuid: Scalars["String"]["input"];
};

export type MutationdeleteDiaryDatesByTaskArgs = {
  taskGuid: Scalars["String"]["input"];
};

export type MutationdeleteEquipmentArgs = {
  deleteEquipmentInput: DeleteEquipmentInput;
};

export type MutationdeleteLegislationSourceArgs = {
  legislationSourceGuid: Scalars["String"]["input"];
};

export type MutationdeleteLegislationVersionArgs = {
  legislationVersionGuid: Scalars["String"]["input"];
};

export type MutationdeleteNoteArgs = {
  input: DeleteNoteInput;
};

export type MutationdeleteParkArgs = {
  personGuid: Scalars["String"]["input"];
};

export type MutationdeleteParkAreaArgs = {
  parkAreaGuid: Scalars["String"]["input"];
};

export type MutationdeletePersonArgs = {
  personGuid: Scalars["String"]["input"];
};

export type MutationdeletePreventionArgs = {
  input: DeletePreventionInput;
};

export type MutationdeleteWildlifeArgs = {
  input: DeleteWildlifeInput;
};

export type MutationeditPartyRoleInInvestigationArgs = {
  investigationGuid: Scalars["String"]["input"];
  partyAssociationRole: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
};

export type MutationrecordInvestigationPartyImageChangesArgs = {
  images: Array<ImageUpdateInput>;
  investigationGuid: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
};

export type MutationremoveCaseActivityArgs = {
  input: CaseActivityRemoveInput;
};

export type MutationremoveCollaboratorFromInvestigationArgs = {
  appUserActivityXrefGuid: Scalars["String"]["input"];
  investigationGuid: Scalars["String"]["input"];
};

export type MutationremoveContraventionArgs = {
  contraventionGuid: Scalars["String"]["input"];
  investigationGuid: Scalars["String"]["input"];
  partyGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type MutationremoveEnforcementActionArgs = {
  enforcementActionId: Scalars["String"]["input"];
};

export type MutationremoveExhibitArgs = {
  exhibitGuid: Scalars["String"]["input"];
};

export type MutationremovePartyFromInspectionArgs = {
  inspectionGuid: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
};

export type MutationremovePartyFromInvestigationArgs = {
  investigationGuid: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
};

export type MutationremoveTaskArgs = {
  taskId: Scalars["String"]["input"];
};

export type MutationreplacePartyOnInvestigationArgs = {
  input: CreateInvestigationPartyInput;
  investigationGuid: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
};

export type MutationreplacePartyOnInvestigationFromSharedPartyArgs = {
  attachmentReferences?: InputMaybe<Array<InputMaybe<CreateAttachmentReferenceInput>>>;
  investigationGuid: Scalars["String"]["input"];
  partyAssociationRole: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
  partyReference: Scalars["String"]["input"];
};

export type MutationresetLegislationVersionArgs = {
  legislationVersionGuid: Scalars["String"]["input"];
};

export type MutationsaveActivityNoteArgs = {
  input: ActivityNoteInput;
};

export type MutationsaveDiaryDateArgs = {
  input: DiaryDateInput;
};

export type MutationupdateAppUserArgs = {
  appUserGuid: Scalars["String"]["input"];
  input: UpdateAppUserInput;
};

export type MutationupdateAppUserTeamXrefArgs = {
  appUserGuid: Scalars["String"]["input"];
  input: UpdateAppUserTeamXrefInput;
};

export type MutationupdateAssessmentArgs = {
  input: UpdateAssessmentInput;
};

export type MutationupdateAuthorizationOutcomeArgs = {
  input: UpdateAuthorizationOutcomeInput;
};

export type MutationupdateCaseFileArgs = {
  caseIdentifier: Scalars["String"]["input"];
  input: CaseFileUpdateInput;
};

export type MutationupdateContraventionArgs = {
  contraventionGuid: Scalars["String"]["input"];
  input: CreateUpdateContraventionInput;
};

export type MutationupdateDecisionArgs = {
  input: UpdateDecisionInput;
};

export type MutationupdateEnforcementActionArgs = {
  input: UpdateEnforcementActionInput;
};

export type MutationupdateEquipmentArgs = {
  updateEquipmentInput: UpdateEquipmentInput;
};

export type MutationupdateExhibitArgs = {
  input: CreateUpdateExhibitInput;
};

export type MutationupdateInspectionArgs = {
  input: UpdateInspectionInput;
  inspectionGuid: Scalars["String"]["input"];
};

export type MutationupdateInvestigationArgs = {
  input: UpdateInvestigationInput;
  investigationGuid: Scalars["String"]["input"];
};

export type MutationupdateInvestigationPartyArgs = {
  input: UpdateInvestigationPartyInput;
  investigationGuid: Scalars["String"]["input"];
};

export type MutationupdateInvestigationPartyFromSharedPartyArgs = {
  attachmentReferences?: InputMaybe<Array<InputMaybe<CreateAttachmentReferenceInput>>>;
  investigationGuid: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
};

export type MutationupdateInvestigationTimestampArgs = {
  investigationGuid: Scalars["String"]["input"];
};

export type MutationupdateLegislationConfigurationArgs = {
  input: Array<UpdateLegislationConfigurationInput>;
};

export type MutationupdateLegislationSourceArgs = {
  input: UpdateLegislationSourceInput;
};

export type MutationupdateLegislationVersionArgs = {
  effectiveDate: Scalars["String"]["input"];
  legislationVersionGuid: Scalars["String"]["input"];
};

export type MutationupdateNoteArgs = {
  input: UpdateNoteInput;
};

export type MutationupdateNotificationArgs = {
  input: UpdateNotificationInput;
};

export type MutationupdateNotificationsViewedArgs = {
  notificationGuids: Array<Scalars["String"]["input"]>;
};

export type MutationupdateOfficeArgs = {
  input: UpdateOfficeInput;
  officeGuid: Scalars["String"]["input"];
};

export type MutationupdateParkArgs = {
  input: ParkInput;
  personGuid: Scalars["String"]["input"];
};

export type MutationupdateParkAreaArgs = {
  input: ParkAreaInput;
  parkAreaGuid: Scalars["String"]["input"];
};

export type MutationupdatePartyArgs = {
  input: PartyUpdateInput;
  partyIdentifier: Scalars["String"]["input"];
};

export type MutationupdatePersonArgs = {
  input: PersonInput;
  personGuid: Scalars["String"]["input"];
};

export type MutationupdatePreventionArgs = {
  input: UpdatePreventionInput;
};

export type MutationupdateReviewArgs = {
  reviewInput: ReviewInput;
};

export type MutationupdateSubscriptionArgs = {
  activeIndicator: Scalars["Boolean"]["input"];
  targetEntityTypeCode: Scalars["String"]["input"];
  targetId: Scalars["String"]["input"];
};

export type MutationupdateTaskArgs = {
  input: CreateUpdateTaskInput;
};

export type MutationupdateTaskTimestampArgs = {
  taskId: Scalars["String"]["input"];
};

export type MutationupdateWildlifeArgs = {
  input: UpdateWildlifeInput;
};

export type NonComplianceCode = {
  __typename?: "NonComplianceCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  nonComplianceCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type Note = {
  __typename?: "Note";
  actions?: Maybe<Array<Maybe<CaseFileAction>>>;
  id?: Maybe<Scalars["String"]["output"]>;
  note?: Maybe<Scalars["String"]["output"]>;
  outcomeAgencyCode?: Maybe<Scalars["String"]["output"]>;
};

export type Notification = {
  __typename?: "Notification";
  event: Event;
  isSaved: Scalars["Boolean"]["output"];
  isUnread: Scalars["Boolean"]["output"];
  notificationGuid: Scalars["String"]["output"];
};

export type NotificationFilters = {
  savedIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  targetEntityTypeCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type NotificationResult = {
  __typename?: "NotificationResult";
  items: Array<Notification>;
  pageInfo: PageInfo;
};

export type Office = {
  __typename?: "Office";
  agencyCode?: Maybe<Scalars["String"]["output"]>;
  appUsers?: Maybe<Array<Maybe<AppUser>>>;
  cosGeoOrgUnit?: Maybe<CosGeoOrgUnit>;
  geoOrganizationUnitCode?: Maybe<Scalars["String"]["output"]>;
  officeGuid?: Maybe<Scalars["String"]["output"]>;
};

export type OrderStatusCode = {
  __typename?: "OrderStatusCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  orderStatusCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type OrderTypeCode = {
  __typename?: "OrderTypeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  orderTypeCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type OutcomeAgencyCode = {
  __typename?: "OutcomeAgencyCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  outcomeAgencyCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type PageInfo = {
  __typename?: "PageInfo";
  currentPage: Scalars["Int"]["output"];
  hasNextPage: Scalars["Boolean"]["output"];
  hasPreviousPage: Scalars["Boolean"]["output"];
  pageSize: Scalars["Int"]["output"];
  totalCount: Scalars["Int"]["output"];
  totalPages: Scalars["Int"]["output"];
};

export type Park = {
  __typename?: "Park";
  externalId?: Maybe<Scalars["String"]["output"]>;
  legalName?: Maybe<Scalars["String"]["output"]>;
  name?: Maybe<Scalars["String"]["output"]>;
  parkAreas?: Maybe<Array<Maybe<ParkArea>>>;
  parkGuid?: Maybe<Scalars["String"]["output"]>;
};

export type ParkArea = {
  __typename?: "ParkArea";
  name?: Maybe<Scalars["String"]["output"]>;
  parkAreaGuid?: Maybe<Scalars["String"]["output"]>;
  regionName?: Maybe<Scalars["String"]["output"]>;
};

export type ParkAreaInput = {
  parkAreaGuid: Scalars["String"]["input"];
};

export type ParkInput = {
  externalId: Scalars["String"]["input"];
  legalName?: InputMaybe<Scalars["String"]["input"]>;
  name: Scalars["String"]["input"];
  parkAreas?: InputMaybe<Array<ParkAreaInput>>;
};

export type Party = {
  __typename?: "Party";
  addresses?: Maybe<Array<Maybe<Address>>>;
  aliases?: Maybe<Array<Maybe<Alias>>>;
  business?: Maybe<Business>;
  contactMethods?: Maybe<Array<Maybe<ContactMethod>>>;
  createdByUserGuid?: Maybe<Scalars["String"]["output"]>;
  createdDateTime?: Maybe<Scalars["DateTime"]["output"]>;
  externalIds?: Maybe<Array<Maybe<PartyExternalId>>>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  partyIdentifier?: Maybe<Scalars["String"]["output"]>;
  partyTypeCode?: Maybe<Scalars["String"]["output"]>;
  person?: Maybe<Person>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  updatedDateTime?: Maybe<Scalars["DateTime"]["output"]>;
};

export type PartyAssociationRole = {
  __typename?: "PartyAssociationRole";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  caseActivityTypeCode?: Maybe<Scalars["String"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  partyAssociationRole?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type PartyCreateInput = {
  addresses?: InputMaybe<Array<InputMaybe<AddressInput>>>;
  aliases?: InputMaybe<Array<InputMaybe<AliasInput>>>;
  business?: InputMaybe<BusinessInput>;
  contactMethods?: InputMaybe<Array<InputMaybe<ContactMethodInput>>>;
  externalIds?: InputMaybe<Array<InputMaybe<PartyExternalIdInput>>>;
  longDescription?: InputMaybe<Scalars["String"]["input"]>;
  partyTypeCode: Scalars["String"]["input"];
  person?: InputMaybe<PersonInput>;
  shortDescription?: InputMaybe<Scalars["String"]["input"]>;
};

export type PartyExternalId = {
  __typename?: "PartyExternalId";
  externalIdCode: Scalars["String"]["output"];
  externalIdValue: Scalars["String"]["output"];
  partyExternalIdGuid?: Maybe<Scalars["String"]["output"]>;
  partyGuid?: Maybe<Scalars["String"]["output"]>;
};

export type PartyExternalIdCode = {
  __typename?: "PartyExternalIdCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  partyExternalIdCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type PartyExternalIdInput = {
  externalIdCode: Scalars["String"]["input"];
  externalIdValue: Scalars["String"]["input"];
  partyExternalIdGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type PartyExternalIdMatchInput = {
  externalIdCode: Scalars["String"]["input"];
  externalIdValue?: InputMaybe<Scalars["String"]["input"]>;
};

export type PartyExternalIdUpdateInput = {
  externalIdCode: Scalars["String"]["input"];
  externalIdValue: Scalars["String"]["input"];
  partyExternalIdGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type PartyFilters = {
  partyTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  search?: InputMaybe<Scalars["String"]["input"]>;
  sortBy?: InputMaybe<Scalars["String"]["input"]>;
  sortOrder?: InputMaybe<Scalars["String"]["input"]>;
};

export type PartyHistoryCaseActivity = {
  __typename?: "PartyHistoryCaseActivity";
  activityIdentifier?: Maybe<Scalars["String"]["output"]>;
};

export type PartyHistoryCaseFile = {
  __typename?: "PartyHistoryCaseFile";
  activities?: Maybe<Array<Maybe<PartyHistoryCaseActivity>>>;
  caseIdentifier?: Maybe<Scalars["String"]["output"]>;
  leadAgency?: Maybe<AgencyCode>;
  name?: Maybe<Scalars["String"]["output"]>;
};

export type PartyHistoryContravention = {
  __typename?: "PartyHistoryContravention";
  contraventionIdentifier: Scalars["String"]["output"];
  date?: Maybe<Scalars["DateTime"]["output"]>;
  investigationParty?: Maybe<Array<Maybe<PartyHistoryContraventionParty>>>;
  legislationIdentifierRef: Scalars["String"]["output"];
};

export type PartyHistoryContraventionParty = {
  __typename?: "PartyHistoryContraventionParty";
  enforcementActions?: Maybe<Array<Maybe<PartyHistoryEnforcementAction>>>;
  partyReference?: Maybe<Scalars["String"]["output"]>;
};

export type PartyHistoryEnforcementAction = {
  __typename?: "PartyHistoryEnforcementAction";
  enforcementActionCode: EnforcementActionCode;
  enforcementActionIdentifier: Scalars["String"]["output"];
  ticket?: Maybe<PartyHistoryTicket>;
};

export type PartyHistoryInspection = {
  __typename?: "PartyHistoryInspection";
  description?: Maybe<Scalars["String"]["output"]>;
  inspectionGuid?: Maybe<Scalars["String"]["output"]>;
  inspectionStatus?: Maybe<InspectionStatusCode>;
  leadAgency?: Maybe<Scalars["String"]["output"]>;
  locationAddress?: Maybe<Scalars["String"]["output"]>;
  locationDescription?: Maybe<Scalars["String"]["output"]>;
  locationGeometry?: Maybe<Scalars["Point"]["output"]>;
  name?: Maybe<Scalars["String"]["output"]>;
  openedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  updatedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
};

export type PartyHistoryInvestigation = {
  __typename?: "PartyHistoryInvestigation";
  contraventions?: Maybe<Array<Maybe<PartyHistoryContravention>>>;
  description?: Maybe<Scalars["String"]["output"]>;
  investigationGuid?: Maybe<Scalars["String"]["output"]>;
  investigationStatus?: Maybe<InvestigationStatusCode>;
  leadAgency?: Maybe<Scalars["String"]["output"]>;
  locationAddress?: Maybe<Scalars["String"]["output"]>;
  locationDescription?: Maybe<Scalars["String"]["output"]>;
  locationGeometry?: Maybe<Scalars["Point"]["output"]>;
  name?: Maybe<Scalars["String"]["output"]>;
  openedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
  primaryInvestigatorGuid?: Maybe<Scalars["String"]["output"]>;
  supervisorGuid?: Maybe<Scalars["String"]["output"]>;
  updatedTimestamp?: Maybe<Scalars["DateTime"]["output"]>;
};

export type PartyHistoryTicket = {
  __typename?: "PartyHistoryTicket";
  ticketOutcomeCode: Scalars["String"]["output"];
};

export type PartyMatchInput = {
  addresses?: InputMaybe<Array<AddressMatchInput>>;
  aliases?: InputMaybe<Array<AliasMatchInput>>;
  business?: InputMaybe<BusinessMatchInput>;
  contactMethods?: InputMaybe<Array<ContactMethodMatchInput>>;
  externalIds?: InputMaybe<Array<PartyExternalIdMatchInput>>;
  partyTypeCode: Scalars["String"]["input"];
  person?: InputMaybe<PersonMatchInput>;
};

export type PartyMatchResult = {
  __typename?: "PartyMatchResult";
  matchedFields: Array<PartyMatchedField>;
  party: Party;
  score: Scalars["Int"]["output"];
};

export type PartyMatchedField = {
  __typename?: "PartyMatchedField";
  exact: Scalars["Boolean"]["output"];
  field: Scalars["String"]["output"];
  points: Scalars["Int"]["output"];
};

export type PartyResult = {
  __typename?: "PartyResult";
  items: Array<Party>;
  pageInfo: PageInfo;
};

export type PartyTypeCode = {
  __typename?: "PartyTypeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  partyTypeCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type PartyUniqueFieldCheckInput = {
  businessIdentifierValue?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountryCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountrySubdivisionCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseNumber?: InputMaybe<Scalars["String"]["input"]>;
  externalIds?: InputMaybe<Array<PartyExternalIdInput>>;
};

export type PartyUniqueFieldConflict = {
  __typename?: "PartyUniqueFieldConflict";
  fieldCode: Scalars["String"]["output"];
  shortDescription: Scalars["String"]["output"];
  value: Scalars["String"]["output"];
};

export type PartyUpdateInput = {
  addresses?: InputMaybe<Array<InputMaybe<AddressUpdateInput>>>;
  aliases?: InputMaybe<Array<InputMaybe<AliasUpdateInput>>>;
  business?: InputMaybe<BusinessUpdateInput>;
  contactMethods?: InputMaybe<Array<InputMaybe<ContactMethodInput>>>;
  externalIds?: InputMaybe<Array<InputMaybe<PartyExternalIdUpdateInput>>>;
  images?: InputMaybe<Array<InputMaybe<ImageUpdateInput>>>;
  longDescription?: InputMaybe<Scalars["String"]["input"]>;
  partyTypeCode: Scalars["String"]["input"];
  person?: InputMaybe<PersonUpdateInput>;
  shortDescription?: InputMaybe<Scalars["String"]["input"]>;
};

export type PermitSite = {
  __typename?: "PermitSite";
  id?: Maybe<Scalars["String"]["output"]>;
  type?: Maybe<Scalars["String"]["output"]>;
  value?: Maybe<Scalars["String"]["output"]>;
};

export type PermitSiteInput = {
  id?: InputMaybe<Scalars["String"]["input"]>;
  type: Scalars["String"]["input"];
  value: Scalars["String"]["input"];
};

export type Person = {
  __typename?: "Person";
  additionalDescriptors?: Maybe<Scalars["String"]["output"]>;
  additionalHairDescriptors?: Maybe<Scalars["String"]["output"]>;
  approximateAgeCode?: Maybe<Scalars["String"]["output"]>;
  buildCode?: Maybe<Scalars["String"]["output"]>;
  comments?: Maybe<Scalars["String"]["output"]>;
  complexionCode?: Maybe<Scalars["String"]["output"]>;
  dateOfBirth?: Maybe<Scalars["DateTime"]["output"]>;
  driversLicenseClass?: Maybe<Scalars["String"]["output"]>;
  driversLicenseCountryCode?: Maybe<Scalars["String"]["output"]>;
  driversLicenseCountrySubdivisionCode?: Maybe<Scalars["String"]["output"]>;
  driversLicenseNumber?: Maybe<Scalars["String"]["output"]>;
  eyeColourCode?: Maybe<Scalars["String"]["output"]>;
  eyeColourOther?: Maybe<Scalars["String"]["output"]>;
  facialHairIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  facialHairStyleCodes?: Maybe<Array<Maybe<PersonFacialHairStyleCode>>>;
  firstName?: Maybe<Scalars["String"]["output"]>;
  genderCode?: Maybe<Scalars["String"]["output"]>;
  hairColourCode?: Maybe<Scalars["String"]["output"]>;
  hairColourOther?: Maybe<Scalars["String"]["output"]>;
  hairLengthCode?: Maybe<Scalars["String"]["output"]>;
  heightInCm?: Maybe<Scalars["Float"]["output"]>;
  lastName?: Maybe<Scalars["String"]["output"]>;
  middleNames?: Maybe<Scalars["String"]["output"]>;
  personGuid?: Maybe<Scalars["String"]["output"]>;
  safetyConcernIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  safetyConcernReason?: Maybe<Scalars["String"]["output"]>;
  sexCode?: Maybe<Scalars["String"]["output"]>;
  tattooDescription?: Maybe<Scalars["String"]["output"]>;
  tattooIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  weightInKg?: Maybe<Scalars["Float"]["output"]>;
};

export type PersonFacialHairStyleCode = {
  __typename?: "PersonFacialHairStyleCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  facialHairStyleCode?: Maybe<Scalars["String"]["output"]>;
  personFacialStyleHairCodeGuid?: Maybe<Scalars["String"]["output"]>;
  personGuid?: Maybe<Scalars["String"]["output"]>;
};

export type PersonFacialHairStyleCodeInput = {
  activeIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  facialHairStyleCode?: InputMaybe<Scalars["String"]["input"]>;
  personFacialStyleHairCodeGuid?: InputMaybe<Scalars["String"]["input"]>;
  personGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type PersonInput = {
  additionalDescriptors?: InputMaybe<Scalars["String"]["input"]>;
  additionalHairDescriptors?: InputMaybe<Scalars["String"]["input"]>;
  aliases?: InputMaybe<Array<InputMaybe<AliasInput>>>;
  approximateAgeCode?: InputMaybe<Scalars["String"]["input"]>;
  buildCode?: InputMaybe<Scalars["String"]["input"]>;
  comments?: InputMaybe<Scalars["String"]["input"]>;
  complexionCode?: InputMaybe<Scalars["String"]["input"]>;
  dateOfBirth?: InputMaybe<Scalars["DateTime"]["input"]>;
  driversLicenseClass?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountryCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountrySubdivisionCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseNumber?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourCode?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourOther?: InputMaybe<Scalars["String"]["input"]>;
  facialHairIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  facialHairStyleCodes?: InputMaybe<Array<InputMaybe<PersonFacialHairStyleCodeInput>>>;
  firstName: Scalars["String"]["input"];
  genderCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourOther?: InputMaybe<Scalars["String"]["input"]>;
  hairLengthCode?: InputMaybe<Scalars["String"]["input"]>;
  heightInCm?: InputMaybe<Scalars["Float"]["input"]>;
  lastName: Scalars["String"]["input"];
  middleNames?: InputMaybe<Scalars["String"]["input"]>;
  safetyConcernIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  safetyConcernReason?: InputMaybe<Scalars["String"]["input"]>;
  sexCode?: InputMaybe<Scalars["String"]["input"]>;
  tattooDescription?: InputMaybe<Scalars["String"]["input"]>;
  tattooIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  weightInKg?: InputMaybe<Scalars["Float"]["input"]>;
};

export type PersonMatchInput = {
  approximateAgeCode?: InputMaybe<Scalars["String"]["input"]>;
  buildCode?: InputMaybe<Scalars["String"]["input"]>;
  complexionCode?: InputMaybe<Scalars["String"]["input"]>;
  dateOfBirth?: InputMaybe<Scalars["DateTime"]["input"]>;
  driversLicenseNumber?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourCode?: InputMaybe<Scalars["String"]["input"]>;
  facialHairIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  firstName?: InputMaybe<Scalars["String"]["input"]>;
  genderCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourCode?: InputMaybe<Scalars["String"]["input"]>;
  hairLengthCode?: InputMaybe<Scalars["String"]["input"]>;
  heightInCm?: InputMaybe<Scalars["Float"]["input"]>;
  lastName?: InputMaybe<Scalars["String"]["input"]>;
  middleNames?: InputMaybe<Scalars["String"]["input"]>;
  sexCode?: InputMaybe<Scalars["String"]["input"]>;
  tattooIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  weightInKg?: InputMaybe<Scalars["Float"]["input"]>;
};

export type PersonUpdateInput = {
  additionalDescriptors?: InputMaybe<Scalars["String"]["input"]>;
  additionalHairDescriptors?: InputMaybe<Scalars["String"]["input"]>;
  aliases?: InputMaybe<Array<InputMaybe<AliasInput>>>;
  approximateAgeCode?: InputMaybe<Scalars["String"]["input"]>;
  buildCode?: InputMaybe<Scalars["String"]["input"]>;
  comments?: InputMaybe<Scalars["String"]["input"]>;
  complexionCode?: InputMaybe<Scalars["String"]["input"]>;
  dateOfBirth?: InputMaybe<Scalars["DateTime"]["input"]>;
  driversLicenseClass?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountryCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountrySubdivisionCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseNumber?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourCode?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourOther?: InputMaybe<Scalars["String"]["input"]>;
  facialHairIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  facialHairStyleCodes?: InputMaybe<Array<InputMaybe<PersonFacialHairStyleCodeInput>>>;
  firstName: Scalars["String"]["input"];
  genderCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourOther?: InputMaybe<Scalars["String"]["input"]>;
  hairLengthCode?: InputMaybe<Scalars["String"]["input"]>;
  heightInCm?: InputMaybe<Scalars["Float"]["input"]>;
  lastName: Scalars["String"]["input"];
  middleNames?: InputMaybe<Scalars["String"]["input"]>;
  personGuid: Scalars["String"]["input"];
  safetyConcernIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  safetyConcernReason?: InputMaybe<Scalars["String"]["input"]>;
  sexCode?: InputMaybe<Scalars["String"]["input"]>;
  tattooDescription?: InputMaybe<Scalars["String"]["input"]>;
  tattooIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  weightInKg?: InputMaybe<Scalars["Float"]["input"]>;
};

export type Prevention = {
  __typename?: "Prevention";
  actions?: Maybe<Array<Maybe<CaseFileAction>>>;
  id?: Maybe<Scalars["String"]["output"]>;
  outcomeAgencyCode?: Maybe<Scalars["String"]["output"]>;
  wacnAmount?: Maybe<Scalars["Int"]["output"]>;
};

export type PreventionActionInput = {
  actionCode: Scalars["String"]["input"];
  activeIndicator: Scalars["Boolean"]["input"];
  actor: Scalars["String"]["input"];
  date: Scalars["DateTime"]["input"];
};

export type PreventionInput = {
  actions: Array<InputMaybe<PreventionActionInput>>;
  id?: InputMaybe<Scalars["String"]["input"]>;
  wacnAmount?: InputMaybe<Scalars["Int"]["input"]>;
};

export type Query = {
  __typename?: "Query";
  CEEBDecisionActions: Array<Maybe<CaseFileAction>>;
  HWCRAssessmentActions: Array<Maybe<CaseFileAction>>;
  HWCRAssessmentCat1Actions: Array<Maybe<CaseFileAction>>;
  HWCRPreventionActions: Array<Maybe<CaseFileAction>>;
  InspectionParties: Array<Maybe<InspectionParty>>;
  InvestigationParties: Array<Maybe<InvestigationParty>>;
  administrativePenaltyStatusCodes: Array<Maybe<AdministrativePenaltyStatusCode>>;
  ageCodes: Array<Maybe<AgeCode>>;
  agencyCodes: Array<Maybe<AgencyCode>>;
  appUser?: Maybe<AppUser>;
  appUserTeamXref?: Maybe<AppUserTeamXref>;
  appUserTeamXrefs: Array<Maybe<AppUserTeamXref>>;
  appUsers: Array<Maybe<AppUser>>;
  appUsersByGuids: Array<Maybe<AppUser>>;
  approximateAgeCodes: Array<Maybe<ApproximateAgeCode>>;
  buildCodes: Array<Maybe<BuildCode>>;
  caseFile?: Maybe<CaseFile>;
  caseFiles: Array<CaseFile>;
  caseFilesByActivityIds: Array<CaseFile>;
  caseLocationCodes: Array<Maybe<CaseLocationCode>>;
  checkCaseNameExists: Scalars["Boolean"]["output"];
  checkInspectionNameExists: Scalars["Boolean"]["output"];
  checkInvestigationNameExists: Scalars["Boolean"]["output"];
  checkPartyUniqueFields: Array<PartyUniqueFieldConflict>;
  complexionCodes: Array<Maybe<ComplexionCode>>;
  configurationCodes: Array<Maybe<Configuration>>;
  conflictHistoryCodes: Array<Maybe<ConflictHistoryCode>>;
  cosGeoOrgUnits: Array<Maybe<CosGeoOrgUnit>>;
  countries: Array<Maybe<Country>>;
  countrySubdivisions: Array<Maybe<CountrySubdivision>>;
  courtProsecutionStatusCodes: Array<Maybe<CourtProsecutionStatusCode>>;
  diaryDates?: Maybe<Array<DiaryDate>>;
  diaryDatesByTask?: Maybe<Array<DiaryDate>>;
  dischargeCodes: Array<Maybe<DischargeCode>>;
  drugCodes: Array<Maybe<DrugCode>>;
  drugMethodCodes: Array<Maybe<DrugMethodCode>>;
  drugRemainingOutcomeCodes: Array<Maybe<DrugRemainingOutcomeCode>>;
  earCodes: Array<Maybe<EarCode>>;
  enforcementAction?: Maybe<EnforcementAction>;
  enforcementActionCodes: Array<Maybe<EnforcementActionCode>>;
  enforcementActions: Array<Maybe<EnforcementAction>>;
  equipmentCodes: Array<Maybe<EquipmentCode>>;
  equipmentStatusCodes: Array<Maybe<EquipmentStatusCode>>;
  exhibitCollectors: Array<Scalars["String"]["output"]>;
  eyeColourCodes: Array<Maybe<EyeColourCode>>;
  facialHairStyleCodes: Array<Maybe<FacialHairStyleCode>>;
  genderCodes: Array<Maybe<GenderCode>>;
  geoOrgUnitTypeCodes: Array<Maybe<GeoOrgUnitTypeCode>>;
  geoOrganizationUnitCodes: Array<Maybe<GeoOrganizationUnitCode>>;
  getActivityNote?: Maybe<ActivityNote>;
  getActivityNotes?: Maybe<Array<ActivityNote>>;
  getActivityNotesByTask?: Maybe<Array<ActivityNote>>;
  getComplaintIdsLinkedToCase?: Maybe<Array<Maybe<Scalars["String"]["output"]>>>;
  getComplaintOutcome?: Maybe<ComplaintOutcome>;
  getComplaintOutcomeByComplaintId?: Maybe<ComplaintOutcome>;
  getComplaintOutcomesByComplaintId?: Maybe<Array<Maybe<ComplaintOutcome>>>;
  getComplaintOutcomesBySearchString?: Maybe<Array<Maybe<ComplaintOutcome>>>;
  getExhibit?: Maybe<Exhibit>;
  getExhibitsByTask: Array<Maybe<Exhibit>>;
  getInspection?: Maybe<Inspection>;
  getInspections?: Maybe<Array<Maybe<Inspection>>>;
  getInspectionsByParty?: Maybe<Array<Maybe<Inspection>>>;
  getInvestigation?: Maybe<Investigation>;
  getInvestigations?: Maybe<Array<Maybe<Investigation>>>;
  getInvestigationsByParty?: Maybe<Array<Maybe<Investigation>>>;
  getLeadsByActionTaken?: Maybe<Array<Maybe<Scalars["String"]["output"]>>>;
  getLeadsByEquipment?: Maybe<Array<Maybe<Scalars["String"]["output"]>>>;
  getLeadsByOutcomeAnimal?: Maybe<Array<Maybe<Scalars["String"]["output"]>>>;
  getParksByArea?: Maybe<Array<Maybe<Park>>>;
  hairColourCodes: Array<Maybe<HairColourCode>>;
  hairLengthCodes: Array<Maybe<HairLengthCode>>;
  hwcrOutcomeActionedByCodes: Array<Maybe<HWCROutcomeActionedByCode>>;
  hwcrOutcomeCodes: Array<Maybe<HWCROutcomeCode>>;
  icbcImportValidation: IcbcImport;
  icbcImports: Array<Maybe<IcbcImport>>;
  inactionJustificationCodes: Array<Maybe<InactionJustificationType>>;
  investigationAssignees: InvestigationAssignees;
  investigationCloseEligibility: InvestigationCloseEligibility;
  investigationSourceCodes: Array<Maybe<InvestigationSourceCode>>;
  ipmAuthCategoryCodes: Array<Maybe<IPMAuthCategoryCodeType>>;
  isSubscribed: Scalars["Boolean"]["output"];
  legislation?: Maybe<Legislation>;
  legislationSource?: Maybe<LegislationSource>;
  legislationSources: Array<Maybe<LegislationSource>>;
  legislationTypeCodes: Array<Maybe<LegislationType>>;
  legislationVersionContraventionStats: ContraventionStats;
  legislationVersions: Array<Maybe<LegislationVersion>>;
  legislations: Array<Maybe<Legislation>>;
  matchParty: Array<PartyMatchResult>;
  nonComplianceCodes: Array<Maybe<NonComplianceCode>>;
  office?: Maybe<Office>;
  offices: Array<Maybe<Office>>;
  officesByZone: Array<Maybe<Office>>;
  orderStatusCodes: Array<Maybe<OrderStatusCode>>;
  orderTypeCodes: Array<Maybe<OrderTypeCode>>;
  outcomeAgencyCodes: Array<Maybe<OutcomeAgencyCode>>;
  park?: Maybe<Park>;
  parkArea?: Maybe<ParkArea>;
  parkAreas: Array<Maybe<ParkArea>>;
  parks?: Maybe<Array<Maybe<Park>>>;
  party?: Maybe<Party>;
  partyAssociationRoles: Array<Maybe<PartyAssociationRole>>;
  partyExternalIdCodes: Array<Maybe<PartyExternalIdCode>>;
  partyHistoryCaseFiles?: Maybe<Array<Maybe<PartyHistoryCaseFile>>>;
  partyHistoryInspections?: Maybe<Array<Maybe<PartyHistoryInspection>>>;
  partyHistoryInvestigations?: Maybe<Array<Maybe<PartyHistoryInvestigation>>>;
  partyTypeCodes: Array<Maybe<PartyTypeCode>>;
  people?: Maybe<Array<Maybe<Person>>>;
  person?: Maybe<Person>;
  referencedLegislationGuids: Array<Maybe<Scalars["String"]["output"]>>;
  regulationVersions: Array<Maybe<LegislationVersion>>;
  sanctionStatusCodes: Array<Maybe<SanctionStatusCode>>;
  sanctionTypeCodes: Array<Maybe<SanctionTypeCode>>;
  scheduleCodes: Array<Maybe<ScheduleCode>>;
  scheduleSectorXrefs: Array<Maybe<ScheduleSectorXref>>;
  searchActivityNotes?: Maybe<Array<ActivityNote>>;
  searchAppUsers: Array<Maybe<AppUser>>;
  searchCaseFiles: CaseFileResult;
  searchCosGeoOrgUnitsByNames: Array<Maybe<CosGeoOrgUnit>>;
  searchEvents: EventResult;
  searchExhibitsByInvestigation: ExhibitResult;
  searchInspections: InspectionResult;
  searchInspectionsMap: SearchMapResults;
  searchInvestigations: InvestigationResult;
  searchInvestigationsMap: SearchMapResults;
  searchNotifications: NotificationResult;
  searchParties: PartyResult;
  sectorCodes: Array<Maybe<SectorCode>>;
  sexCodes: Array<Maybe<SexCode>>;
  speciesCodes: Array<Maybe<SpeciesCode>>;
  task?: Maybe<Task>;
  taskCategoryTypeCodes: Array<Maybe<TaskCategoryTypeCode>>;
  taskStatusCodes: Array<Maybe<TaskStatusCode>>;
  tasks: Array<Maybe<Task>>;
  team?: Maybe<Team>;
  teamCodes: Array<Maybe<TeamCode>>;
  teams: Array<Maybe<Team>>;
  threatLevelCodes: Array<Maybe<ThreatLevelCode>>;
  ticketOutcomeCodes: Array<Maybe<TicketOutcomeCode>>;
  ticketTypeCodes: Array<Maybe<TicketTypeCode>>;
  unreadNotificationCount: Scalars["Int"]["output"];
  wildlifeManagementUnitCodes: Array<Maybe<wildlifeManagementUnitCode>>;
};

export type QueryInspectionPartiesArgs = {
  partyRefId: Scalars["String"]["input"];
};

export type QueryInvestigationPartiesArgs = {
  partyRefId: Scalars["String"]["input"];
};

export type QueryappUserArgs = {
  appUserGuid?: InputMaybe<Scalars["String"]["input"]>;
  authUserGuid?: InputMaybe<Scalars["String"]["input"]>;
  userId?: InputMaybe<Scalars["String"]["input"]>;
};

export type QueryappUserTeamXrefArgs = {
  appUserGuid: Scalars["String"]["input"];
};

export type QueryappUsersArgs = {
  agencyCode?: InputMaybe<Scalars["String"]["input"]>;
  officeGuids?: InputMaybe<Array<Scalars["String"]["input"]>>;
};

export type QueryappUsersByGuidsArgs = {
  appUserGuids?: InputMaybe<Array<Scalars["String"]["input"]>>;
  authUserGuids?: InputMaybe<Array<Scalars["String"]["input"]>>;
};

export type QuerycaseFileArgs = {
  caseIdentifier: Scalars["String"]["input"];
};

export type QuerycaseFilesArgs = {
  caseIdentifiers: Array<Scalars["String"]["input"]>;
};

export type QuerycaseFilesByActivityIdsArgs = {
  activityIdentifiers: Array<Scalars["String"]["input"]>;
};

export type QuerycheckCaseNameExistsArgs = {
  excludeCaseIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency: Scalars["String"]["input"];
  name: Scalars["String"]["input"];
};

export type QuerycheckInspectionNameExistsArgs = {
  excludeInspectionGuid?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency: Scalars["String"]["input"];
  name: Scalars["String"]["input"];
};

export type QuerycheckInvestigationNameExistsArgs = {
  excludeInvestigationGuid?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency: Scalars["String"]["input"];
  name: Scalars["String"]["input"];
};

export type QuerycheckPartyUniqueFieldsArgs = {
  excludePartyIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  input: PartyUniqueFieldCheckInput;
};

export type QueryconfigurationCodesArgs = {
  configurationCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerycosGeoOrgUnitsArgs = {
  distinctOfficeLocations?: InputMaybe<Scalars["Boolean"]["input"]>;
  regionCode?: InputMaybe<Scalars["String"]["input"]>;
  zoneCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerydiaryDatesArgs = {
  investigationGuid: Scalars["String"]["input"];
};

export type QuerydiaryDatesByTaskArgs = {
  taskGuid: Scalars["String"]["input"];
};

export type QueryenforcementActionArgs = {
  enforcementActionId: Scalars["String"]["input"];
};

export type QueryenforcementActionsArgs = {
  contraventionIdentifier: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
};

export type QueryexhibitCollectorsArgs = {
  investigationGuid: Scalars["String"]["input"];
};

export type QuerygetActivityNoteArgs = {
  activityNoteGuid: Scalars["String"]["input"];
};

export type QuerygetActivityNotesArgs = {
  activityNoteCode?: InputMaybe<Scalars["String"]["input"]>;
  investigationGuid: Scalars["String"]["input"];
};

export type QuerygetActivityNotesByTaskArgs = {
  taskGuid: Scalars["String"]["input"];
};

export type QuerygetComplaintOutcomeArgs = {
  complaintOutcomeGuid: Scalars["String"]["input"];
};

export type QuerygetComplaintOutcomeByComplaintIdArgs = {
  complaintId: Scalars["String"]["input"];
};

export type QuerygetComplaintOutcomesByComplaintIdArgs = {
  complaintIds: Array<Scalars["String"]["input"]>;
};

export type QuerygetComplaintOutcomesBySearchStringArgs = {
  complaintType: Scalars["String"]["input"];
  searchString: Scalars["String"]["input"];
};

export type QuerygetExhibitArgs = {
  exhibitGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerygetExhibitsByTaskArgs = {
  taskId?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerygetInspectionArgs = {
  inspectionGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerygetInspectionsArgs = {
  ids?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
};

export type QuerygetInspectionsByPartyArgs = {
  partyId?: InputMaybe<Scalars["String"]["input"]>;
  partyType?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerygetInvestigationArgs = {
  investigationGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerygetInvestigationsArgs = {
  ids?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
};

export type QuerygetInvestigationsByPartyArgs = {
  partyId?: InputMaybe<Scalars["String"]["input"]>;
  partyType?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerygetLeadsByActionTakenArgs = {
  actionCode: Scalars["String"]["input"];
};

export type QuerygetLeadsByEquipmentArgs = {
  equipmentCodes?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
  equipmentStatus: Scalars["String"]["input"];
};

export type QuerygetLeadsByOutcomeAnimalArgs = {
  endDate: Scalars["String"]["input"];
  outcomeActionedByCode: Scalars["String"]["input"];
  outcomeAnimalCode: Scalars["String"]["input"];
  startDate: Scalars["String"]["input"];
};

export type QuerygetParksByAreaArgs = {
  parkAreaGuid: Scalars["String"]["input"];
};

export type QueryicbcImportValidationArgs = {
  input: IcbcImportInput;
};

export type QueryinactionJustificationCodesArgs = {
  outcomeAgencyCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type QueryinvestigationAssigneesArgs = {
  leadAgency: Scalars["String"]["input"];
};

export type QueryinvestigationCloseEligibilityArgs = {
  investigationGuid: Scalars["ID"]["input"];
};

export type QueryisSubscribedArgs = {
  targetEntityTypeCode: Scalars["String"]["input"];
  targetId: Scalars["String"]["input"];
};

export type QuerylegislationArgs = {
  includeAncestors?: InputMaybe<Scalars["Boolean"]["input"]>;
  legislationGuid: Scalars["String"]["input"];
};

export type QuerylegislationSourceArgs = {
  legislationSourceGuid: Scalars["String"]["input"];
};

export type QuerylegislationVersionContraventionStatsArgs = {
  legislationVersionGuid: Scalars["String"]["input"];
};

export type QuerylegislationVersionsArgs = {
  legislationSourceGuid: Scalars["String"]["input"];
};

export type QuerylegislationsArgs = {
  agencyCode: Scalars["String"]["input"];
  ancestorGuid?: InputMaybe<Scalars["String"]["input"]>;
  excludeRegulations?: InputMaybe<Scalars["Boolean"]["input"]>;
  legislationSourceGuid?: InputMaybe<Scalars["String"]["input"]>;
  legislationTypeCodes?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
  legislationVersionGuid?: InputMaybe<Scalars["String"]["input"]>;
  offenseDate?: InputMaybe<Scalars["String"]["input"]>;
  onlyActive?: InputMaybe<Scalars["Boolean"]["input"]>;
};

export type QuerymatchPartyArgs = {
  input: PartyMatchInput;
};

export type QueryofficeArgs = {
  agencyCode?: InputMaybe<Scalars["String"]["input"]>;
  geoOrganizationUnitCode?: InputMaybe<Scalars["String"]["input"]>;
  officeGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type QueryofficesArgs = {
  agencyCode?: InputMaybe<Scalars["String"]["input"]>;
  geoOrganizationUnitCodes?: InputMaybe<Array<Scalars["String"]["input"]>>;
};

export type QueryofficesByZoneArgs = {
  zoneCode: Scalars["String"]["input"];
};

export type QueryparkArgs = {
  parkGuid: Scalars["String"]["input"];
};

export type QueryparkAreaArgs = {
  parkAreaGuid: Scalars["String"]["input"];
};

export type QueryparksArgs = {
  search?: InputMaybe<Scalars["String"]["input"]>;
  skip?: InputMaybe<Scalars["Int"]["input"]>;
  take?: InputMaybe<Scalars["Int"]["input"]>;
};

export type QuerypartyArgs = {
  partyIdentifier: Scalars["String"]["input"];
};

export type QuerypartyHistoryCaseFilesArgs = {
  partyId: Scalars["String"]["input"];
  partyType: Scalars["String"]["input"];
};

export type QuerypartyHistoryInspectionsArgs = {
  partyId: Scalars["String"]["input"];
  partyType: Scalars["String"]["input"];
};

export type QuerypartyHistoryInvestigationsArgs = {
  partyId: Scalars["String"]["input"];
  partyType: Scalars["String"]["input"];
};

export type QuerypersonArgs = {
  personGuid: Scalars["String"]["input"];
};

export type QueryreferencedLegislationGuidsArgs = {
  legislationVersionGuid: Scalars["String"]["input"];
};

export type QueryregulationVersionsArgs = {
  actVersionGuid: Scalars["String"]["input"];
};

export type QuerysearchActivityNotesArgs = {
  searchString: Scalars["String"]["input"];
};

export type QuerysearchAppUsersArgs = {
  searchTerm: Scalars["String"]["input"];
};

export type QuerysearchCaseFilesArgs = {
  filters?: InputMaybe<CaseFileFilters>;
  page?: InputMaybe<Scalars["Int"]["input"]>;
  pageSize?: InputMaybe<Scalars["Int"]["input"]>;
};

export type QuerysearchCosGeoOrgUnitsByNamesArgs = {
  areaName?: InputMaybe<Scalars["String"]["input"]>;
  distinctOfficeLocations?: InputMaybe<Scalars["Boolean"]["input"]>;
  officeLocationName?: InputMaybe<Scalars["String"]["input"]>;
  regionName?: InputMaybe<Scalars["String"]["input"]>;
  zoneName?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerysearchEventsArgs = {
  filters?: InputMaybe<EventFilters>;
  page?: InputMaybe<Scalars["Int"]["input"]>;
  pageSize?: InputMaybe<Scalars["Int"]["input"]>;
};

export type QuerysearchExhibitsByInvestigationArgs = {
  filters: ExhibitFilters;
  page?: InputMaybe<Scalars["Int"]["input"]>;
  pageSize?: InputMaybe<Scalars["Int"]["input"]>;
};

export type QuerysearchInspectionsArgs = {
  filters?: InputMaybe<InspectionFilters>;
  page?: InputMaybe<Scalars["Int"]["input"]>;
  pageSize?: InputMaybe<Scalars["Int"]["input"]>;
};

export type QuerysearchInspectionsMapArgs = {
  model: InspectionSearchMapParameters;
};

export type QuerysearchInvestigationsArgs = {
  filters?: InputMaybe<InvestigationFilters>;
  page?: InputMaybe<Scalars["Int"]["input"]>;
  pageSize?: InputMaybe<Scalars["Int"]["input"]>;
};

export type QuerysearchInvestigationsMapArgs = {
  model: InvestigationSearchMapParameters;
};

export type QuerysearchNotificationsArgs = {
  filters?: InputMaybe<NotificationFilters>;
  page?: InputMaybe<Scalars["Int"]["input"]>;
  pageSize?: InputMaybe<Scalars["Int"]["input"]>;
};

export type QuerysearchPartiesArgs = {
  filters?: InputMaybe<PartyFilters>;
  page?: InputMaybe<Scalars["Int"]["input"]>;
  pageSize?: InputMaybe<Scalars["Int"]["input"]>;
};

export type QuerytaskArgs = {
  taskId?: InputMaybe<Scalars["String"]["input"]>;
};

export type QuerytasksArgs = {
  investigationId?: InputMaybe<Scalars["String"]["input"]>;
};

export type QueryteamArgs = {
  teamGuid: Scalars["String"]["input"];
};

export type QueryteamsArgs = {
  agencyCode?: InputMaybe<Scalars["String"]["input"]>;
  teamCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type QueryunreadNotificationCountArgs = {
  filters?: InputMaybe<NotificationFilters>;
};

export type ReviewActionInput = {
  actionCode: Scalars["String"]["input"];
  actionId?: InputMaybe<Scalars["String"]["input"]>;
  activeIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  actor: Scalars["String"]["input"];
  date: Scalars["DateTime"]["input"];
};

export type ReviewInput = {
  complaintId: Scalars["String"]["input"];
  complaintOutcomeGuid?: InputMaybe<Scalars["String"]["input"]>;
  isReviewRequired: Scalars["Boolean"]["input"];
  outcomeAgencyCode: Scalars["String"]["input"];
  reviewComplete?: InputMaybe<ReviewActionInput>;
  userId: Scalars["String"]["input"];
};

export type SanctionStatusCode = {
  __typename?: "SanctionStatusCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  sanctionStatusCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type SanctionTypeCode = {
  __typename?: "SanctionTypeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  sanctionTypeCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type ScheduleCode = {
  __typename?: "ScheduleCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  scheduleCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type ScheduleSectorXref = {
  __typename?: "ScheduleSectorXref";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  scheduleCode?: Maybe<Scalars["String"]["output"]>;
  sectorCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type SearchMapResults = {
  __typename?: "SearchMapResults";
  center?: Maybe<Array<Maybe<Scalars["Float"]["output"]>>>;
  clusters?: Maybe<Scalars["JSON"]["output"]>;
  mappedCount?: Maybe<Scalars["Int"]["output"]>;
  unmappedCount?: Maybe<Scalars["Int"]["output"]>;
  zoom?: Maybe<Scalars["Int"]["output"]>;
};

export type SectorCode = {
  __typename?: "SectorCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  sectorCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type SexCode = {
  __typename?: "SexCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  sexCode?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
};

export type SpeciesCode = {
  __typename?: "SpeciesCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOnComplaintIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  largeCarnivoreIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  speciesCode?: Maybe<Scalars["String"]["output"]>;
};

export type Task = {
  __typename?: "Task";
  activeIndicator: Scalars["Boolean"]["output"];
  assignedUserIdentifier?: Maybe<Scalars["String"]["output"]>;
  createdByUserIdentifier: Scalars["String"]["output"];
  createdDate: Scalars["DateTime"]["output"];
  description?: Maybe<Scalars["String"]["output"]>;
  dueDate: Scalars["DateTime"]["output"];
  investigationIdentifier: Scalars["String"]["output"];
  investigationLabel?: Maybe<Scalars["String"]["output"]>;
  subject: Scalars["String"]["output"];
  taskCategoryTypeCode: Scalars["String"]["output"];
  taskIdentifier: Scalars["String"]["output"];
  taskNumber: Scalars["Int"]["output"];
  taskStatusCode: Scalars["String"]["output"];
  updatedDate?: Maybe<Scalars["DateTime"]["output"]>;
};

export type TaskCategoryTypeCode = {
  __typename?: "TaskCategoryTypeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  taskCategoryTypeCode?: Maybe<Scalars["String"]["output"]>;
};

export type TaskStatusCode = {
  __typename?: "TaskStatusCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  taskStatusCode?: Maybe<Scalars["String"]["output"]>;
};

export type Team = {
  __typename?: "Team";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  agencyCode?: Maybe<Scalars["String"]["output"]>;
  teamCode?: Maybe<Scalars["String"]["output"]>;
  teamGuid?: Maybe<Scalars["String"]["output"]>;
};

export type TeamCode = {
  __typename?: "TeamCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  teamCode?: Maybe<Scalars["String"]["output"]>;
};

export type ThreatLevelCode = {
  __typename?: "ThreatLevelCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  threatLevelCode?: Maybe<Scalars["String"]["output"]>;
};

export type Ticket = {
  __typename?: "Ticket";
  activeIndicator: Scalars["Boolean"]["output"];
  appealHearingDate?: Maybe<Scalars["Date"]["output"]>;
  contraventionNumber: Scalars["Int"]["output"];
  enforcementActionIdentifier: Scalars["String"]["output"];
  fineAmount: Scalars["Float"]["output"];
  noticeOfCancellationNumber?: Maybe<Scalars["String"]["output"]>;
  paidAmount?: Maybe<Scalars["Float"]["output"]>;
  paidDate?: Maybe<Scalars["Date"]["output"]>;
  ticketIdentifier: Scalars["String"]["output"];
  ticketNumber: Scalars["String"]["output"];
  ticketOutcomeCode: Scalars["String"]["output"];
  ticketTypeCode?: Maybe<Scalars["String"]["output"]>;
};

export type TicketOutcomeCode = {
  __typename?: "TicketOutcomeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  ticketOutcomeCode?: Maybe<Scalars["String"]["output"]>;
};

export type TicketTypeCode = {
  __typename?: "TicketTypeCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  ticketTypeCode?: Maybe<Scalars["String"]["output"]>;
};

export type UpdateAppUserInput = {
  agencyCode?: InputMaybe<Scalars["String"]["input"]>;
  authUserGuid?: InputMaybe<Scalars["String"]["input"]>;
  comsEnrolledIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  deactivateIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  firstName?: InputMaybe<Scalars["String"]["input"]>;
  lastName?: InputMaybe<Scalars["String"]["input"]>;
  officeGuid?: InputMaybe<Scalars["String"]["input"]>;
  parkAreaGuid?: InputMaybe<Scalars["String"]["input"]>;
  userId?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateAppUserTeamXrefInput = {
  activeIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  teamGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateAssessmentInput = {
  assessment: AssessmentInput;
  complaintId?: InputMaybe<Scalars["String"]["input"]>;
  complaintOutcomeGuid: Scalars["String"]["input"];
  outcomeAgencyCode: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
};

export type UpdateAuthorizationOutcomeInput = {
  complaintOutcomeGuid?: InputMaybe<Scalars["String"]["input"]>;
  input?: InputMaybe<PermitSiteInput>;
  outcomeAgencyCode?: InputMaybe<Scalars["String"]["input"]>;
  updateUserId?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateDecisionInput = {
  actor?: InputMaybe<Scalars["String"]["input"]>;
  complaintOutcomeGuid?: InputMaybe<Scalars["String"]["input"]>;
  decision?: InputMaybe<DecisionInput>;
  outcomeAgencyCode?: InputMaybe<Scalars["String"]["input"]>;
  updateUserId?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateEnforcementActionInput = {
  administrativePenaltyStatusCode?: InputMaybe<Scalars["String"]["input"]>;
  appUserIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  appealHearingDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  approvalInd?: InputMaybe<Scalars["Boolean"]["input"]>;
  comment?: InputMaybe<Scalars["String"]["input"]>;
  contraventionNumber?: InputMaybe<Scalars["Int"]["input"]>;
  courtProsecutionStatusCode?: InputMaybe<Scalars["String"]["input"]>;
  dateIssued?: InputMaybe<Scalars["DateTime"]["input"]>;
  dateServed?: InputMaybe<Scalars["DateTime"]["input"]>;
  decisionDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  effectiveDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  endDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  enforcementActionCode?: InputMaybe<Scalars["String"]["input"]>;
  enforcementActionIdentifier: Scalars["String"]["input"];
  fineAmount?: InputMaybe<Scalars["Float"]["input"]>;
  hearingDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  issuingOfficerIdentifier?: InputMaybe<Scalars["String"]["input"]>;
  noticeOfCancellationNumber?: InputMaybe<Scalars["String"]["input"]>;
  orderStatusCode?: InputMaybe<Scalars["String"]["input"]>;
  orderTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  paidAmount?: InputMaybe<Scalars["Float"]["input"]>;
  paidDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  remediationRequired?: InputMaybe<Scalars["Boolean"]["input"]>;
  sanctionStatusCode?: InputMaybe<Scalars["String"]["input"]>;
  sanctionTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  ticketNumber?: InputMaybe<Scalars["String"]["input"]>;
  ticketOutcomeCode?: InputMaybe<Scalars["String"]["input"]>;
  ticketTypeCode?: InputMaybe<Scalars["String"]["input"]>;
  warningNumber?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateEquipmentInput = {
  complaintId: Scalars["String"]["input"];
  equipment: Array<InputMaybe<EquipmentDetailsInput>>;
  outcomeAgencyCode: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
};

export type UpdateInspectionInput = {
  community?: InputMaybe<Scalars["String"]["input"]>;
  description?: InputMaybe<Scalars["String"]["input"]>;
  inspectionStatus?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency?: InputMaybe<Scalars["String"]["input"]>;
  locationAddress?: InputMaybe<Scalars["String"]["input"]>;
  locationDescription?: InputMaybe<Scalars["String"]["input"]>;
  locationGeometry?: InputMaybe<Scalars["Point"]["input"]>;
};

export type UpdateInvestigationAddressInput = {
  address?: InputMaybe<Scalars["String"]["input"]>;
  addressGuid?: InputMaybe<Scalars["String"]["input"]>;
  addressName: Scalars["String"]["input"];
  city?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<UpdateInvestigationContactMethodInput>>>;
  country?: InputMaybe<Scalars["String"]["input"]>;
  displayInInvestigation?: InputMaybe<Scalars["Boolean"]["input"]>;
  isPrimary?: InputMaybe<Scalars["Boolean"]["input"]>;
  postalCode?: InputMaybe<Scalars["String"]["input"]>;
  province?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateInvestigationAliasInput = {
  aliasGuid?: InputMaybe<Scalars["String"]["input"]>;
  name: Scalars["String"]["input"];
};

export type UpdateInvestigationBusinessContactInput = {
  businessPersonXrefGuid?: InputMaybe<Scalars["String"]["input"]>;
  contactMethods?: InputMaybe<Array<InputMaybe<UpdateInvestigationContactMethodInput>>>;
  displayInInvestigation?: InputMaybe<Scalars["Boolean"]["input"]>;
  isPrimary?: InputMaybe<Scalars["Boolean"]["input"]>;
  officeAddressGuids?: InputMaybe<Array<InputMaybe<Scalars["String"]["input"]>>>;
  person?: InputMaybe<UpdateInvestigationPersonInput>;
  title?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateInvestigationBusinessIdentifierInput = {
  businessIdentifierGuid?: InputMaybe<Scalars["String"]["input"]>;
  businessIdentifierReference?: InputMaybe<Scalars["String"]["input"]>;
  identifierCode: Scalars["String"]["input"];
  identifierValue: Scalars["String"]["input"];
};

export type UpdateInvestigationBusinessInput = {
  addresses?: InputMaybe<Array<InputMaybe<UpdateInvestigationAddressInput>>>;
  aliases?: InputMaybe<Array<InputMaybe<UpdateInvestigationAliasInput>>>;
  businessIdentifiers?: InputMaybe<Array<InputMaybe<UpdateInvestigationBusinessIdentifierInput>>>;
  contactMethods?: InputMaybe<Array<InputMaybe<UpdateInvestigationContactMethodInput>>>;
  contactPeople?: InputMaybe<Array<InputMaybe<UpdateInvestigationBusinessContactInput>>>;
  name?: InputMaybe<Scalars["String"]["input"]>;
  safetyConcernIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  safetyConcernReason?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateInvestigationContactMethodInput = {
  contactMethodGuid?: InputMaybe<Scalars["String"]["input"]>;
  isPrimary: Scalars["Boolean"]["input"];
  typeCode: Scalars["String"]["input"];
  value: Scalars["String"]["input"];
};

export type UpdateInvestigationInput = {
  adminSupportGuids?: InputMaybe<Array<Scalars["String"]["input"]>>;
  community?: InputMaybe<Scalars["String"]["input"]>;
  description?: InputMaybe<Scalars["String"]["input"]>;
  discoveryDate?: InputMaybe<Scalars["DateTime"]["input"]>;
  discoveryTime?: InputMaybe<Scalars["DateTime"]["input"]>;
  fileCoordinatorGuid?: InputMaybe<Scalars["String"]["input"]>;
  investigationSourceCode?: InputMaybe<Scalars["String"]["input"]>;
  investigationStatus?: InputMaybe<Scalars["String"]["input"]>;
  leadAgency?: InputMaybe<Scalars["String"]["input"]>;
  locationAddress?: InputMaybe<Scalars["String"]["input"]>;
  locationDescription?: InputMaybe<Scalars["String"]["input"]>;
  locationGeometry?: InputMaybe<Scalars["Point"]["input"]>;
  primaryInvestigatorGuid?: InputMaybe<Scalars["String"]["input"]>;
  supervisorGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateInvestigationPartyExternalIdInput = {
  externalIdCode: Scalars["String"]["input"];
  externalIdValue: Scalars["String"]["input"];
  partyExternalIdGuid?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateInvestigationPartyInput = {
  addresses?: InputMaybe<Array<InputMaybe<UpdateInvestigationAddressInput>>>;
  aliases?: InputMaybe<Array<InputMaybe<UpdateInvestigationAliasInput>>>;
  business?: InputMaybe<UpdateInvestigationBusinessInput>;
  contactMethods?: InputMaybe<Array<InputMaybe<UpdateInvestigationContactMethodInput>>>;
  externalIds?: InputMaybe<Array<InputMaybe<UpdateInvestigationPartyExternalIdInput>>>;
  images?: InputMaybe<Array<InputMaybe<ImageUpdateInput>>>;
  partyAssociationRole: Scalars["String"]["input"];
  partyIdentifier: Scalars["String"]["input"];
  person?: InputMaybe<UpdateInvestigationPersonInput>;
};

export type UpdateInvestigationPersonInput = {
  additionalDescriptors?: InputMaybe<Scalars["String"]["input"]>;
  additionalHairDescriptors?: InputMaybe<Scalars["String"]["input"]>;
  approximateAgeCode?: InputMaybe<Scalars["String"]["input"]>;
  buildCode?: InputMaybe<Scalars["String"]["input"]>;
  comments?: InputMaybe<Scalars["String"]["input"]>;
  complexionCode?: InputMaybe<Scalars["String"]["input"]>;
  dateOfBirth?: InputMaybe<Scalars["DateTime"]["input"]>;
  driversLicenseClass?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountryCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseCountrySubdivisionCode?: InputMaybe<Scalars["String"]["input"]>;
  driversLicenseNumber?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourCode?: InputMaybe<Scalars["String"]["input"]>;
  eyeColourOther?: InputMaybe<Scalars["String"]["input"]>;
  facialHairIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  facialHairStyleCodes?: InputMaybe<Array<InputMaybe<InvestigationPersonFacialHairStyleCodeRefInput>>>;
  firstName: Scalars["String"]["input"];
  genderCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourCode?: InputMaybe<Scalars["String"]["input"]>;
  hairColourOther?: InputMaybe<Scalars["String"]["input"]>;
  hairLengthCode?: InputMaybe<Scalars["String"]["input"]>;
  heightInCm?: InputMaybe<Scalars["Float"]["input"]>;
  lastName: Scalars["String"]["input"];
  middleNames?: InputMaybe<Scalars["String"]["input"]>;
  personGuid?: InputMaybe<Scalars["String"]["input"]>;
  personReference?: InputMaybe<Scalars["String"]["input"]>;
  safetyConcernIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  safetyConcernReason?: InputMaybe<Scalars["String"]["input"]>;
  sexCode?: InputMaybe<Scalars["String"]["input"]>;
  tattooDescription?: InputMaybe<Scalars["String"]["input"]>;
  tattooIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  weightInKg?: InputMaybe<Scalars["Float"]["input"]>;
};

export type UpdateLegislationConfigurationInput = {
  agencyCode: Scalars["String"]["input"];
  isEnabled?: InputMaybe<Scalars["Boolean"]["input"]>;
  legislationGuid: Scalars["String"]["input"];
  overrideText?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateLegislationSourceInput = {
  acronym?: InputMaybe<Scalars["String"]["input"]>;
  activeInd?: InputMaybe<Scalars["Boolean"]["input"]>;
  agencyCode?: InputMaybe<Scalars["String"]["input"]>;
  animalInformationDisplayType?: InputMaybe<AnimalInformationDisplayType>;
  legislationSourceGuid: Scalars["String"]["input"];
  longDescription?: InputMaybe<Scalars["String"]["input"]>;
  regulationsSourceUrl?: InputMaybe<Scalars["String"]["input"]>;
  shortDescription?: InputMaybe<Scalars["String"]["input"]>;
  sourceUrl?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateNoteInput = {
  actor: Scalars["String"]["input"];
  complaintOutcomeGuid: Scalars["String"]["input"];
  id: Scalars["String"]["input"];
  note: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
};

export type UpdateNotificationInput = {
  hiddenIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  notificationGuid: Scalars["String"]["input"];
  savedIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  unreadIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
};

export type UpdateOfficeInput = {
  agencyCode?: InputMaybe<Scalars["String"]["input"]>;
  geoOrganizationUnitCode?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdatePreventionInput = {
  complaintId?: InputMaybe<Scalars["String"]["input"]>;
  complaintOutcomeGuid: Scalars["String"]["input"];
  outcomeAgencyCode: Scalars["String"]["input"];
  prevention: PreventionInput;
  updateUserId: Scalars["String"]["input"];
};

export type UpdateWildlifeInput = {
  complaintOutcomeGuid: Scalars["String"]["input"];
  updateUserId: Scalars["String"]["input"];
  wildlife: WildlifeInput;
};

export type Wildlife = {
  __typename?: "Wildlife";
  actions?: Maybe<Array<Maybe<CaseFileAction>>>;
  age?: Maybe<Scalars["String"]["output"]>;
  ageDescription?: Maybe<Scalars["String"]["output"]>;
  categoryLevel?: Maybe<Scalars["String"]["output"]>;
  categoryLevelDescription?: Maybe<Scalars["String"]["output"]>;
  drugs?: Maybe<Array<Maybe<Drug>>>;
  id?: Maybe<Scalars["String"]["output"]>;
  identifyingFeatures?: Maybe<Scalars["String"]["output"]>;
  order?: Maybe<Scalars["Int"]["output"]>;
  outcome?: Maybe<Scalars["String"]["output"]>;
  outcomeActionedBy?: Maybe<Scalars["String"]["output"]>;
  outcomeActionedByDescription?: Maybe<Scalars["String"]["output"]>;
  outcomeDescription?: Maybe<Scalars["String"]["output"]>;
  sex?: Maybe<Scalars["String"]["output"]>;
  sexDescription?: Maybe<Scalars["String"]["output"]>;
  species: Scalars["String"]["output"];
  tags?: Maybe<Array<Maybe<EarTag>>>;
};

export type WildlifeActionInput = {
  action?: InputMaybe<Scalars["String"]["input"]>;
  activeIndicator?: InputMaybe<Scalars["Boolean"]["input"]>;
  actor?: InputMaybe<Scalars["String"]["input"]>;
  date?: InputMaybe<Scalars["DateTime"]["input"]>;
  id?: InputMaybe<Scalars["String"]["input"]>;
};

export type WildlifeInput = {
  actions?: InputMaybe<Array<InputMaybe<WildlifeActionInput>>>;
  age?: InputMaybe<Scalars["String"]["input"]>;
  categoryLevel?: InputMaybe<Scalars["String"]["input"]>;
  drugs?: InputMaybe<Array<InputMaybe<DrugInput>>>;
  id?: InputMaybe<Scalars["String"]["input"]>;
  identifyingFeatures?: InputMaybe<Scalars["String"]["input"]>;
  outcome?: InputMaybe<Scalars["String"]["input"]>;
  outcomeActionedBy?: InputMaybe<Scalars["String"]["input"]>;
  sex?: InputMaybe<Scalars["String"]["input"]>;
  species: Scalars["String"]["input"];
  tags?: InputMaybe<Array<InputMaybe<EarTagInput>>>;
};

export type wildlifeManagementUnitCode = {
  __typename?: "wildlifeManagementUnitCode";
  activeIndicator?: Maybe<Scalars["Boolean"]["output"]>;
  displayOrder?: Maybe<Scalars["Int"]["output"]>;
  longDescription?: Maybe<Scalars["String"]["output"]>;
  shortDescription?: Maybe<Scalars["String"]["output"]>;
  wildlifeManagementUnitCode?: Maybe<Scalars["String"]["output"]>;
};

export type SdkFunctionWrapper = <T>(
  action: (requestHeaders?: Record<string, string>) => Promise<T>,
  operationName: string,
  operationType?: string,
  variables?: any,
) => Promise<T>;

const defaultWrapper: SdkFunctionWrapper = (action, _operationName, _operationType, _variables) => action();

export function getSdk(client: GraphQLClient, withWrapper: SdkFunctionWrapper = defaultWrapper) {
  return {};
}
export type Sdk = ReturnType<typeof getSdk>;
