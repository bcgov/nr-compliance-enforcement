import { downloadPdf } from "@/app/common/export-utils";
import AttachmentEnum from "@/app/constants/attachment-enum";
import { AUTH_TOKEN, getUserAgency } from "@/app/service/user-service";
import { getAttachments } from "@/app/store/reducers/attachments";
import { bulkDownload, BulkDownloadProgressCallback, FileWithPresignedUrl } from "@/app/store/reducers/bulk-download";
import { AppThunk, RootState } from "@/app/store/store";
import { AgencyType } from "@/app/types/app/agency-types";
import { COMSObject } from "@/app/types/coms/object";
import { Action, ThunkAction } from "@reduxjs/toolkit";
import axios, { AxiosRequestConfig } from "axios";
import { format } from "date-fns";
import config from "@/config";

interface ComplaintPdfResult {
  data: ArrayBuffer;
  fileName: string;
}

export const generateExportComplaintInputParams = (
  id: string,
  type: string,
  dateLogged: Date,
  agency: string,
  complaintAttachments: COMSObject[],
  outcomeAttachments?: COMSObject[],
) => {
  let fileName = "";

  if (agency) {
    switch (agency) {
      case AgencyType.CEEB:
      case AgencyType.NROS:
      case AgencyType.MINES: {
        fileName = `${format(dateLogged, "yyyy-MM-dd")} Complaint ${id}.pdf`;
        break;
      }
      case AgencyType.COS:
      default: {
        let typeName = type;
        if (type === "ERS") {
          typeName = "EC";
        } else if (type === "HWCR") {
          typeName = "HWC";
        }
        fileName = `${typeName}_${id}_${format(dateLogged, "yyMMdd")}.pdf`;
        break;
      }
    }
  } else {
    // Can't find any agency information - use previous standard
    fileName = `Complaint-${id}-${type}-${format(dateLogged, "yyyy-MM-dd")}.pdf`;
  }

  const attachments = { complaintsAttachments: complaintAttachments, outcomeAttachments: outcomeAttachments };
  const tz: string = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const exportComplaintInput = { id, type, fileName, tz, attachments };
  return exportComplaintInput;
};

const generateComplaintPdf = async (
  type: string,
  id: string,
  dateLogged: Date,
  agency: string,
  complainantAttachments: COMSObject[],
  outcomeAttachments: COMSObject[],
): Promise<ComplaintPdfResult> => {
  const axiosConfig: AxiosRequestConfig = {
    responseType: "arraybuffer",
  };

  axios.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem(AUTH_TOKEN)}`;

  const exportComplaintInput = generateExportComplaintInputParams(
    id,
    type,
    dateLogged,
    agency,
    complainantAttachments,
    outcomeAttachments,
  );

  const url = `${config.API_BASE_URL}/v1/document/export-complaint`;
  const response = await axios.post(url, exportComplaintInput, axiosConfig);

  return {
    data: response.data,
    fileName: exportComplaintInput.fileName,
  };
};

//--
//-- exports a complaint as a pdf document
//--
export const exportComplaint =
  (
    type: string,
    id: string,
    dateLogged: Date,
    forAgency?: string,
  ): ThunkAction<Promise<string | undefined>, RootState, unknown, Action<string>> =>
  async (dispatch) => {
    const complainantAttachments = await dispatch(
      getAttachments(id, undefined, AttachmentEnum.COMPLAINT_ATTACHMENT, false),
    );
    const outcomeAttachments = await dispatch(getAttachments(id, undefined, AttachmentEnum.OUTCOME_ATTACHMENT, false));
    try {
      const agency = forAgency ?? getUserAgency();

      const { data, fileName } = await generateComplaintPdf(
        type,
        id,
        dateLogged,
        agency,
        complainantAttachments,
        outcomeAttachments,
      );

      downloadPdf(data, fileName, "hidden-details-screen-export-complaint");

      return "success";
    } catch (error) {
      console.error("Error exporting complaint:", error);
      return "error";
    }
  };

export const exportComplaintWithAttachments =
  (
    type: string,
    id: string,
    dateLogged: Date,
    complainantAttachments: COMSObject[],
    outcomeAttachments: COMSObject[],
    forAgency?: string,
    onProgress?: BulkDownloadProgressCallback,
  ): AppThunk<Promise<void>> =>
  async (dispatch) => {
    let pdfObjectUrl: string | undefined;

    try {
      const agency = forAgency ?? getUserAgency();

      const { data, fileName } = await generateComplaintPdf(
        type,
        id,
        dateLogged,
        agency,
        complainantAttachments,
        outcomeAttachments,
      );

      const pdfBlob = new Blob([data], { type: "application/pdf" });
      pdfObjectUrl = URL.createObjectURL(pdfBlob);

      const taggedComplainantAttachments: COMSObject[] = complainantAttachments.map((attachment) => ({
        ...attachment,
        folder: "Complainant attachments",
      }));

      const taggedOutcomeAttachments: COMSObject[] = outcomeAttachments.map((attachment) => ({
        ...attachment,
        folder: "Outcome attachments",
      }));

      const pdfFile: FileWithPresignedUrl = {
        id: undefined,
        name: fileName,
        size: pdfBlob.size,
        url: pdfObjectUrl,
      };

      const downloadId = id;
      const zipFilename = `Complaint_${id}.zip`;

      await dispatch(
        bulkDownload(
          downloadId,
          [...taggedComplainantAttachments, ...taggedOutcomeAttachments],
          zipFilename,
          [pdfFile],
          onProgress,
          AttachmentEnum.COMPLAINT_ATTACHMENT,
        ),
      );
    } catch (error) {
      console.error("Error exporting complaint with attachments:", error);
    } finally {
      if (pdfObjectUrl) {
        URL.revokeObjectURL(pdfObjectUrl);
      }
    }
  };
