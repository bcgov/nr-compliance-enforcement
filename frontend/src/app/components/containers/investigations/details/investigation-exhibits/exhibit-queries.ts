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
        seizedFromParty {
          partyIdentifier
          placeholderName
          person {
            firstName
            middleNames
            lastName
          }
          business {
            name
          }
          addresses {
            address
            city
            province
            postalCode
            country
            isPrimary
            contactMethods {
              typeCode
              value
              isPrimary
            }
          }
          contactMethods {
            typeCode
            value
            isPrimary
          }
        }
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
