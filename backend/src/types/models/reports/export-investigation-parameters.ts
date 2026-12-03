// Optional sections of the investigation export; investigation details are always included
export type InvestigationReportSection = "parties" | "contraventions";

export interface ExportInvestigationParameters {
  investigationGuid: string;
  sections: InvestigationReportSection[];
  fileName: string;
  tz: string;
}
