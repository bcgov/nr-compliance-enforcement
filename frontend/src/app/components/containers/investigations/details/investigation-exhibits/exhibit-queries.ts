import { gql } from "graphql-request";

export const SEARCH_EXHIBITS_BY_INVESTIGATION = gql`
  query SearchExhibitsByInvestigation($page: Int, $pageSize: Int, $filters: ExhibitFilters!) {
    searchExhibitsByInvestigation(page: $page, pageSize: $pageSize, filters: $filters) {
      items {
        exhibitGuid
        taskGuid
        investigationGuid
        exhibitNumber
        exhibitDisplayNumber
        propertyType
        description
        quantity
        seizedFromFirstName
        seizedFromLastName
        seizedFromAddress
        seizedFromPhoneNumber
        intakeDate
        intakeTime
        collectedAppUserGuidRef
        locationOfIntake
        propertyTagNumber
      }
      pageInfo {
        currentPage
        pageSize
        totalPages
        totalCount
      }
    }
  }
`;
