import { FC, useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { InvestigationExportSection } from "@/app/types/exports/investigation-export-section";

const EXPORT_SECTION_OPTIONS: Array<{ value: InvestigationExportSection; label: string }> = [
  { value: "attachments", label: "Attachments" },
  { value: "contraventionsAndParties", label: "Contraventions and parties" },
  { value: "partyProfiles", label: "Party profiles" },
  { value: "tasks", label: "Tasks" },
  { value: "continuationReport", label: "Continuation report" },
  { value: "exhibits", label: "Exhibits ledger" },
];

// Every section is selected by default
const ALL_SECTIONS = EXPORT_SECTION_OPTIONS.map((option) => option.value);

interface ExportInvestigationModalProps {
  show: boolean;
  onHide: () => void;
  onExport: (sections: InvestigationExportSection[]) => void;
}

export const ExportInvestigationModal: FC<ExportInvestigationModalProps> = ({ show, onHide, onExport }) => {
  const [selectedSections, setSelectedSections] = useState<InvestigationExportSection[]>(ALL_SECTIONS);

  const handleHide = () => {
    setSelectedSections(ALL_SECTIONS);
    onHide();
  };

  const handleToggle = (section: InvestigationExportSection) => {
    setSelectedSections((prev) =>
      prev.includes(section) ? prev.filter((selected) => selected !== section) : [...prev, section],
    );
  };

  const handleExport = () => {
    onExport(selectedSections);
    handleHide();
  };

  return (
    <Modal
      show={show}
      onHide={handleHide}
      size="sm"
      centered
    >
      <Modal.Header closeButton>
        <Modal.Title>Export investigation</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form>
          {EXPORT_SECTION_OPTIONS.map(({ value, label }) => (
            <Form.Check
              key={value}
              type="checkbox"
              id={`export-investigation-${value}`}
              label={label}
              checked={selectedSections.includes(value)}
              onChange={() => handleToggle(value)}
            />
          ))}
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button
          id="export-investigation-modal-cancel-button"
          variant="outline-primary"
          onClick={handleHide}
        >
          Cancel
        </Button>
        <Button
          id="export-investigation-modal-export-button"
          variant="primary"
          onClick={handleExport}
          disabled={selectedSections.length === 0}
        >
          Export
        </Button>
      </Modal.Footer>
    </Modal>
  );
};
