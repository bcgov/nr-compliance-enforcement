import { FC, useState } from "react";
import { Alert, Button, Card, Col, Form, Row } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { gql } from "graphql-request";
import { differenceInCalendarMonths } from "date-fns";
import { useAppDispatch } from "@hooks/hooks";
import { openModal } from "@store/reducers/app";
import { SAVE_CONFIRM } from "@apptypes/modal/modal-types";
import { ToggleError, ToggleSuccess } from "@common/toast";
import { graphqlRequest } from "@graphql/client";
import { useGraphQLMutation } from "@/app/graphql/hooks/useGraphQLMutation";
import { formatDateObjectAsString, parseUTCDateToLocal } from "@/app/common/date-utils";
import { IcbcImportWarningList } from "@/app/components/containers/admin/icbc-import-warning-list";
import { IcbcImport, IcbcImportInput } from "@/generated/graphql";

const ICBC_FILE_ALREADY_IMPORTED_MESSAGE = "This file has already been imported";

const ICBC_IMPORT_FIELDS = `
  icbcImportGuid
  fileName
  reportDate
  rowCount
  updateCount
  unchangedCount
  notFoundCount
  otherAgencyCount
  warnings {
    lineNumber
    ticketNumber
    contraventionNumber
    message
    detail
    investigationGuid
    investigationName
  }
`;

const ICBC_IMPORT_VALIDATION = gql`
  query IcbcImportValidation($input: IcbcImportInput!) {
    icbcImportValidation(input: $input) {
      ${ICBC_IMPORT_FIELDS}
      isAlreadyImported
      lastReportDate
    }
  }
`;

const CREATE_ICBC_IMPORT = gql`
  mutation CreateIcbcImport($input: IcbcImportInput!) {
    createIcbcImport(input: $input) {
      ${ICBC_IMPORT_FIELDS}
    }
  }
`;

const displayDate = (date: string) =>
  formatDateObjectAsString(parseUTCDateToLocal(date, null), { format: "date", whenAbsent: "—" });

export const IcbcImportManagement: FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [input, setInput] = useState<IcbcImportInput | null>(null);
  const [validation, setValidation] = useState<IcbcImport | null>(null);
  const [result, setResult] = useState<IcbcImport | null>(null);

  const icbcImport = result ?? validation;
  const reviewCount = icbcImport?.warnings.length ?? 0;

  const olderReportDateMessage =
    validation?.lastReportDate && validation.reportDate < validation.lastReportDate
      ? `Report date is older than the last imported file (${displayDate(validation.lastReportDate)})`
      : null;

  const reportDateGapMessage =
    validation?.lastReportDate &&
    differenceInCalendarMonths(
      parseUTCDateToLocal(validation.reportDate, null)!,
      parseUTCDateToLocal(validation.lastReportDate, null)!,
    ) > 1
      ? `Report date is more than a month after the last imported file (${displayDate(validation.lastReportDate)})`
      : null;

  const importMutation = useGraphQLMutation<{ createIcbcImport: IcbcImport }>(CREATE_ICBC_IMPORT, {
    invalidateQueries: ["icbcImports"],
    onSuccess: (data) => {
      ToggleSuccess("ICBC file imported");
      setResult(data.createIcbcImport);
    },
    onError: (error: any) =>
      ToggleError(error.response?.errors?.[0]?.extensions?.originalError ?? "Failed to import the file"),
  });

  const resetImport = () => {
    setFile(null);
    setInput(null);
    setValidation(null);
    setResult(null);
  };

  const validateFile = async () => {
    if (!file) return;
    setIsValidating(true);
    try {
      const fileInput = { fileName: file.name, fileContent: await file.text() };
      const data = await graphqlRequest(ICBC_IMPORT_VALIDATION, { input: fileInput });
      setInput(fileInput);
      setValidation(data.icbcImportValidation);
    } catch (error: any) {
      ToggleError(error.response?.errors?.[0]?.extensions?.originalError ?? "Failed to validate the file");
    } finally {
      setIsValidating(false);
    }
  };

  const confirmImport = () => {
    if (!input || !validation) return;
    dispatch(
      openModal({
        modalSize: "md",
        modalType: SAVE_CONFIRM,
        data: {
          title: "Import ICBC file",
          warnings: [
            ...(validation.isAlreadyImported ? [ICBC_FILE_ALREADY_IMPORTED_MESSAGE] : []),
            ...(olderReportDateMessage ? [olderReportDateMessage] : []),
            ...(reportDateGapMessage ? [reportDateGapMessage] : []),
            ...(reviewCount > 0 ? [`${reviewCount} row(s) need review`] : []),
          ],
          description: `${validation.updateCount} ticket(s) will be updated. Are you sure you want to import this file?`,
          cancelText: "Cancel",
          saveText: "Import",
        },
        callback: () => importMutation.mutate({ input }),
      }),
    );
  };

  return (
    <div className="comp-page-container">
      <div className="comp-page-header">
        <div className="comp-page-title-container">
          <h1>ICBC import</h1>
          <div className="d-flex gap-2">
            <Button
              variant="outline-primary"
              onClick={() => navigate("/admin/user")}
            >
              <i className="bi bi-arrow-left"></i>
              <span>Back</span>
            </Button>
            <Button
              variant="outline-primary"
              onClick={() => navigate("/admin/icbc/history")}
            >
              <i className="bi bi-clock"></i>
              <span>Import history</span>
            </Button>
          </div>
        </div>
        <p>Update violation ticket statuses from an ICBC ticket report.</p>
      </div>

      {icbcImport ? (
        <>
          <section className="comp-details-section">
            <dl className="comp-call-details-group">
              <div>
                <dt>File name</dt>
                <dd>{icbcImport.fileName}</dd>
              </div>
              <div>
                <dt>Report date</dt>
                <dd>{displayDate(icbcImport.reportDate)}</dd>
              </div>
              {!result && validation?.isAlreadyImported && (
                <Alert
                  className="comp-complaint-details-alert"
                  variant="warning"
                >
                  <i className="bi bi-exclamation-triangle-fill pe-1"></i>
                  <span>{ICBC_FILE_ALREADY_IMPORTED_MESSAGE}</span>
                </Alert>
              )}
              {!result && olderReportDateMessage && (
                <Alert
                  className="comp-complaint-details-alert mt-3"
                  variant="warning"
                >
                  <i className="bi bi-exclamation-triangle-fill pe-2"></i>
                  <span>{olderReportDateMessage}</span>
                </Alert>
              )}
              {!result && reportDateGapMessage && (
                <Alert
                  className="comp-complaint-details-alert mt-3"
                  variant="warning"
                >
                  <i className="bi bi-exclamation-triangle-fill pe-2"></i>
                  <span>{reportDateGapMessage}</span>
                </Alert>
              )}
            </dl>
          </section>
          <Row
            xs={2}
            md={3}
            xl={6}
            className="g-2 mt-2"
          >
            {[
              { label: "Rows in file", count: icbcImport.rowCount },
              { label: result ? "Updated" : "Will be updated", count: icbcImport.updateCount },
              { label: "Needs review", count: reviewCount, border: reviewCount > 0 ? "warning" : "default" },
              { label: "Already up to date", count: icbcImport.unchangedCount },
              { label: "Not found in NatSuite", count: icbcImport.notFoundCount },
              { label: "Not MoE", count: icbcImport.otherAgencyCount },
            ].map(({ label, count, border }) => (
              <Col key={label}>
                <Card
                  border={border ?? "default"}
                  className="h-100"
                >
                  <Card.Body>
                    <div className="text-muted">{label}</div>
                    <div className="h3 mb-0">{count}</div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
          <IcbcImportWarningList warnings={icbcImport.warnings} />

          <div className="d-flex gap-2 mt-4">
            {result ? (
              <Button
                variant="primary"
                onClick={resetImport}
              >
                Import another file
              </Button>
            ) : (
              <>
                <Button
                  variant="outline-primary"
                  size="lg"
                  onClick={resetImport}
                  disabled={importMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={confirmImport}
                  disabled={importMutation.isPending}
                >
                  {importMutation.isPending ? "Importing..." : "Import"}
                </Button>
              </>
            )}
          </div>
        </>
      ) : (
        <section className="comp-details-section">
          <div className="comp-details-form">
            <div className="comp-details-form-row">
              <div className="comp-details-edit-input">
                <Form.Control
                  id="icbc-import-file"
                  type="file"
                  accept=".txt"
                  onChange={(evt) => setFile((evt.target as HTMLInputElement).files?.[0] ?? null)}
                />
              </div>
            </div>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="mt-3"
            onClick={validateFile}
            disabled={!file || isValidating}
          >
            {isValidating ? "Validating..." : "Validate"}
          </Button>
        </section>
      )}
    </div>
  );
};
