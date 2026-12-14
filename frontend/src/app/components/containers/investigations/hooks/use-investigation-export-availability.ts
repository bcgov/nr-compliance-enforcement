import { useMemo } from "react";
import { ActivityNote, Investigation, InvestigationParty, Task } from "@/generated/graphql";
import { useGraphQLQuery } from "@/app/graphql/hooks";
import { useComsAccess } from "@/app/hooks/use-coms-access";
import AttachmentEnum from "@constants/attachment-enum";
import { SORT_TYPES } from "@constants/sort-direction";
import { useInvestigationAttachments } from "@/app/components/containers/investigations/details/investigation-documentation/hooks/use-investigation-attachments";
import { GET_REPORTS } from "@/app/components/containers/investigations/details/investigation-continuation/continuation-queries";
import { SEARCH_EXHIBITS_BY_INVESTIGATION } from "@/app/components/containers/investigations/details/investigation-exhibits/exhibit-queries";
import { InvestigationExportSection } from "@/app/types/exports/investigation-export-section";

export interface InvestigationExportAvailability {
  availableSections: InvestigationExportSection[];
  // Sections whose count couldn't be checked; they're left out of the export and the modal warns about them
  uncheckedSections: InvestigationExportSection[];
  isComsAccessError: boolean;
  isLoading: boolean;
}

// Works out which parts of the investigation have something to export. Contraventions and parties are always
// available; every other section needs at least one item
export const useInvestigationExportAvailability = (
  investigation: Investigation | undefined,
  enabled: boolean,
): InvestigationExportAvailability => {
  const investigationGuid = investigation?.investigationGuid ?? "";
  const isEnabled = enabled && !!investigationGuid;

  const tasks = useMemo(() => (investigation?.tasks as Task[]) ?? [], [investigation?.tasks]);
  const parties = useMemo(() => (investigation?.parties as InvestigationParty[]) ?? [], [investigation?.parties]);

  const comsAccess = useComsAccess(AttachmentEnum.TASK_ATTACHMENT);

  // Same query as the attachments tab with no filters, so the count matches what the export includes
  const attachments = useInvestigationAttachments({
    investigationIdentifier: investigationGuid,
    tasks,
    parties,
    search: null,
    taskFilter: null,
    fileTypeFilter: null,
    sortBy: "",
    sortOrder: SORT_TYPES.ASC,
    page: 1,
    pageSize: 1,
    enabled: isEnabled && comsAccess.isSuccess,
    staleTime: 0,
    retry: false,
  });

  // Same query and key as the continuation tab, so the two share a cache
  const reports = useGraphQLQuery<{ getActivityNotes: ActivityNote[] }>(GET_REPORTS, {
    queryKey: ["reports", investigationGuid],
    variables: { investigationGuid, activityNoteCode: "CONTREP" },
    enabled: isEnabled,
    staleTime: 0,
    retry: false,
  });

  // Only the total count is needed
  const exhibits = useGraphQLQuery<{ searchExhibitsByInvestigation: { pageInfo: { totalCount: number } } }>(
    SEARCH_EXHIBITS_BY_INVESTIGATION,
    {
      queryKey: ["investigationExportExhibitCount", investigationGuid],
      variables: { page: 1, pageSize: 1, filters: { investigationGuid } },
      enabled: isEnabled,
      staleTime: 0,
      retry: false,
    },
  );

  // A failed check counts as nothing to export, even when an older count is cached
  const attachmentCount = attachments.isError ? 0 : attachments.totalCount;
  const reportCount = reports.isError ? 0 : (reports.data?.getActivityNotes?.length ?? 0);
  const exhibitCount = exhibits.isError ? 0 : (exhibits.data?.searchExhibitsByInvestigation?.pageInfo?.totalCount ?? 0);

  const availableSections = useMemo(() => {
    const sections: InvestigationExportSection[] = ["contraventionsAndParties"];
    if (attachmentCount > 0) {
      sections.push("attachments");
    }
    if (parties.length > 0) {
      sections.push("partyProfiles");
    }
    if (tasks.length > 0) {
      sections.push("tasks");
    }
    if (reportCount > 0) {
      sections.push("continuationReport");
    }
    if (exhibitCount > 0) {
      sections.push("exhibits");
    }
    return sections;
  }, [attachmentCount, parties.length, tasks.length, reportCount, exhibitCount]);

  // A COMS access failure is reported separately (isComsAccessError), matching the attachments tab's warning
  const uncheckedSections = useMemo(() => {
    const sections: InvestigationExportSection[] = [];
    if (attachments.isError) {
      sections.push("attachments");
    }
    if (reports.isError) {
      sections.push("continuationReport");
    }
    if (exhibits.isError) {
      sections.push("exhibits");
    }
    return sections;
  }, [attachments.isError, reports.isError, exhibits.isError]);

  // Includes background refetches, so a cached count can't be exported before the fresh one arrives
  const isLoading = comsAccess.isFetching || attachments.isFetching || reports.isFetching || exhibits.isFetching;

  return { availableSections, uncheckedSections, isComsAccessError: comsAccess.isError, isLoading };
};
