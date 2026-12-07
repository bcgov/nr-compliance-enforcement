import { Dispatch, FC, SetStateAction, useEffect, useMemo, useCallback, useState } from "react";
import { Button, Nav } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@hooks/hooks";
import { selectOfficers } from "@store/reducers/officer";
import { fetchOfficeAssignments, selectOffices } from "@store/reducers/office";
import { selectParkAreasDropdown } from "@store/reducers/code-table-selectors";
import { selectAssignableAgencyDropdown, selectTeamDropdown } from "@store/reducers/code-table";
import { CompSelect } from "@components/common/comp-select";
import { SORT_TYPES } from "@constants/sort-direction";
import Option from "@apptypes/app/option";
import { AppUser } from "@apptypes/app/app_user/app_user";
import { AgencyType, AgencyNames, AgencyTabLabels } from "@/app/types/app/agency-types";
import { Agency } from "@apptypes/app/code-tables/agency";
import UserService from "@service/user-service";
import { Roles } from "@apptypes/app/roles";
import { escapeCsvCell } from "@common/methods";
import { isFeatureActive } from "@store/reducers/app";
import { FEATURE_TYPES } from "@constants/feature-flag-types";
import "@assets/sass/user-management.scss";
import { useFormDirtyState } from "@/app/hooks/use-unsaved-changes-warning";
import { UserList } from "./user-list";

interface SelectUserProps {
  officer: any;
  officerError: string;
  setOfficer: Dispatch<SetStateAction<Option | undefined>>;
  setOfficerError: Dispatch<SetStateAction<string>>;
  handleEdit: () => void;
  handleAddNewUser: () => void;
  onDirtyChange?: (index: number, isDirty: boolean) => void;
}

// Em dash used for an empty value (e.g. when a user has no office assigned)
const EMPTY = "—";

function getOfficerAgencyCode(officer: AppUser): string | undefined {
  return officer.agency_code?.agency;
}

function getAgencyLabel(officer: AppUser): string {
  return officer.agency_code?.shortDescription ?? EMPTY;
}

function getAgencyLabelByCode(agencyCode: string, agencyCodes: Agency[] | undefined): string {
  return (
    AgencyTabLabels[agencyCode] ??
    agencyCodes?.find(({ agency }) => agency === agencyCode)?.shortDescription ??
    AgencyNames[agencyCode as keyof typeof AgencyNames]?.short ??
    agencyCode
  );
}

function getOfficeDisplayName(
  officer: AppUser,
  offices: Array<{ id: string; name: string; agency: string }> | undefined,
): string {
  const og = officer.office_guid;
  if (!og) return EMPTY;
  if (typeof og === "object" && og?.cos_geo_org_unit?.office_location_name) {
    return og.cos_geo_org_unit.office_location_name;
  }
  const guid = typeof og === "string" ? og : (og as { office_guid?: string })?.office_guid;
  if (!guid || !offices?.length) return EMPTY;
  const office = offices.find((o) => o.id === guid);
  return office?.name ?? EMPTY;
}

function getParkAreaDisplayName(parkAreaGuid: string | null, parkAreas: Option[] | undefined): string {
  if (!parkAreaGuid || !parkAreas?.length) return EMPTY;
  const found = parkAreas.find((p) => p.value === parkAreaGuid);
  return (found?.label as string) ?? EMPTY;
}

function getTeamDisplayName(teamCode: string | undefined, teams: Option[] | undefined): string {
  if (!teamCode || !teams?.length) return EMPTY;
  const found = teams.find((t) => t.value === teamCode);
  return (found?.label as string) ?? EMPTY;
}

// Gets agency specific area / office / team assignment
function getAgencyDetailDisplay(
  u: AppUser,
  offices: Array<{ id: string; name: string; agency: string }> | undefined,
  parkAreas: Option[] | undefined,
  teams: Option[] | undefined,
): string {
  const code = getOfficerAgencyCode(u);
  switch (code) {
    case AgencyType.COS:
      return getOfficeDisplayName(u, offices);
    case AgencyType.PARKS:
      return getParkAreaDisplayName(u.park_area_guid, parkAreas);
    case AgencyType.CEEB: // EPO
      return getTeamDisplayName(u.team_code as string | undefined, teams);
    case AgencyType.NROS:
      return getOfficeDisplayName(u, offices);
    case AgencyType.MINES:
      return getOfficeDisplayName(u, offices);
    default:
      return EMPTY;
  }
}

type SortColumn = "name" | "user_id" | "agency" | "agency_detail" | "role" | "zone" | "region" | "coms_access";

// Labels for the agency detail column
const AGENCY_DETAIL_COLUMN_LABEL: Record<string, string> = {
  [AgencyType.COS]: "Office",
  [AgencyType.PARKS]: "Park area",
  [AgencyType.CEEB]: "Team",
  [AgencyType.NROS]: "Office",
  [AgencyType.MINES]: "Office",
  [AgencyType.SECTOR]: "—",
};

const SORT_COLUMNS: SortColumn[] = ["name", "user_id", "agency", "agency_detail", "role"];

function compareStrings(a: string, b: string, dir: string): number {
  const aa = (a ?? "").toLowerCase();
  const bb = (b ?? "").toLowerCase();
  // localeCompare is used here to handle accents in names
  const cmp = aa.localeCompare(bb, undefined, { sensitivity: "base" });
  return dir === SORT_TYPES.ASC ? cmp : -cmp;
}

function getZoneDisplayName(officer: AppUser): string {
  if (!officer.office_guid?.cos_geo_org_unit?.zone_name) return EMPTY;
  return officer.office_guid.cos_geo_org_unit.zone_name;
}

function getRegionDisplayName(officer: AppUser): string {
  if (!officer.office_guid?.cos_geo_org_unit?.region_name) return EMPTY;
  return officer.office_guid.cos_geo_org_unit.region_name;
}

// Build the CSV
function buildTableCsv(
  officers: AppUser[],
  offices: Array<{ id: string; name: string; agency: string }> | undefined,
  parkAreas: Option[] | undefined,
  agencyDetailLabel: string,
  teams: Option[] | undefined,
  includeZoneRegion: boolean,
): string {
  const baseHeaders = ["Name (last, first)", "User ID", "Agency", agencyDetailLabel];
  const headers = includeZoneRegion
    ? [...baseHeaders, "Zone", "Region", "Role", "COMS access"]
    : [...baseHeaders, "Role", "COMS access"];
  const headerRow = headers.map(escapeCsvCell).join(",");
  const rows = officers.map((u) => {
    const name = `${u.last_name ?? ""}, ${u.first_name ?? ""}${u.deactivate_ind ? " (deactivated)" : ""}`;
    const baseCells = [
      escapeCsvCell(name),
      escapeCsvCell(u.user_id ?? EMPTY),
      escapeCsvCell(getAgencyLabel(u)),
      escapeCsvCell(getAgencyDetailDisplay(u, offices, parkAreas, teams)),
    ];
    const zoneRegionCells = includeZoneRegion
      ? [escapeCsvCell(getZoneDisplayName(u)), escapeCsvCell(getRegionDisplayName(u))]
      : [];
    const roleCell = [escapeCsvCell(u.user_roles?.length ? u.user_roles.join(", ") : EMPTY)];
    const comsCell = [escapeCsvCell(u.coms_enrolled_ind ? "Enrolled" : EMPTY)];
    return [...baseCells, ...zoneRegionCells, ...roleCell, ...comsCell].join(",");
  });
  return [headerRow, ...rows].join("\r\n");
}

/**
 * Download the CSV file
 * Converts the CSV to a blob
 * Creates a temporary object URL and anchor for it
 * Clicks the anchor then removes the temp object URL
 */
function downloadCsv(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const SelectUser: FC<SelectUserProps> = ({
  setOfficer,
  setOfficerError,
  handleAddNewUser,
  officer,
  officerError,
  handleEdit,
  onDirtyChange,
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const officers = useAppSelector(selectOfficers);
  const { markDirty } = useFormDirtyState(onDirtyChange);

  const offices = useAppSelector(selectOffices);
  const parkAreas = useAppSelector(selectParkAreasDropdown);
  const teams = useAppSelector(selectTeamDropdown);
  const agencyCodes = useAppSelector((state) => state.codeTables.agency);
  const assignableAgencies = useAppSelector(selectAssignableAgencyDropdown);
  const [activeAgencyTab, setActiveAgencyTab] = useState<string>(AgencyType.COS);

  // Sort state retained for CSV export
  const [sortColumn, setSortColumn] = useState<SortColumn>("name");
  const [sortDirection, setSortDirection] = useState<string>(SORT_TYPES.ASC);

  const isGlobalAdmin = UserService.hasRole(Roles.GLOBAL_ADMINISTRATOR);
  const icbcImportFeatureOn = useAppSelector(isFeatureActive(FEATURE_TYPES.ICBC_IMPORT));
  const userAgency = UserService.getUserAgency();
  const allowedAgencies = new Set([userAgency, AgencyType.SECTOR]);

  // Agencies with a dedicated tab / table
  const agencyTabCodes = useMemo(() => assignableAgencies.map(({ value }) => value), [assignableAgencies]);

  // GLOBAL_ADMINISTRATOR sees all tabs, AGENCY_ADMINISTRATOR sees their core role agencies and NRS
  const visibleTabCodes = useMemo((): string[] => {
    if (isGlobalAdmin) return agencyTabCodes;
    if (UserService.hasRole(Roles.AGENCY_ADMINISTRATOR)) {
      const tabs: string[] = [];
      if (UserService.hasRole(Roles.COS)) tabs.push(AgencyType.COS);
      if (UserService.hasRole(Roles.CEEB)) tabs.push(AgencyType.CEEB); // EPO
      if (UserService.hasRole(Roles.NROS)) tabs.push(AgencyType.NROS);
      if (UserService.hasRole(Roles.MINES)) tabs.push(AgencyType.MINES);
      if (UserService.hasRole(Roles.PARKS)) tabs.push(AgencyType.PARKS);
      if (UserService.hasRole(Roles.NROS)) tabs.push(AgencyType.NROS);
      tabs.push(AgencyType.SECTOR); // Natural Resource Sector visible to all agency administrators
      return tabs;
    }
    return [];
  }, [agencyTabCodes]);

  const handleSort = useCallback((key: string, direction: string) => {
    setSortColumn(key as SortColumn);
    setSortDirection(direction);
  }, []);

  useEffect(() => {
    dispatch(fetchOfficeAssignments());
  }, [dispatch]);

  useEffect(() => {
    if (visibleTabCodes.length > 0 && !visibleTabCodes.includes(activeAgencyTab)) {
      setActiveAgencyTab(visibleTabCodes[0]);
    }
  }, [visibleTabCodes, activeAgencyTab]);

  const getSortKey = useCallback(
    (u: AppUser, sortCol: SortColumn): string => {
      switch (sortCol) {
        case "name":
          return `${(u.last_name ?? "").toLowerCase()}, ${(u.first_name ?? "").toLowerCase()}`;
        case "user_id":
          return (u.user_id ?? EMPTY).toLowerCase();
        case "agency":
          return getAgencyLabel(u).toLowerCase();
        case "agency_detail":
          return getAgencyDetailDisplay(u, offices, parkAreas, teams).toLowerCase();
        case "role":
          return (u.user_roles?.length ? u.user_roles.join(", ") : EMPTY).toLowerCase();
        case "zone":
          return getZoneDisplayName(u).toLowerCase();
        case "region":
          return getRegionDisplayName(u).toLowerCase();
        case "coms_access":
          return u.coms_enrolled_ind ? "enrolled" : EMPTY;
        default:
          return "";
      }
    },
    [offices, parkAreas, teams],
  );

  // Filter officers by tab: each officer's agency comes from officer.agency_code.agency.
  const officersByAgency = useMemo(() => {
    if (!officers?.length) return {} as Record<string, AppUser[]>;
    return agencyTabCodes.reduce(
      (acc, code) => {
        acc[code] = officers.filter((u) => {
          const officerAgency = getOfficerAgencyCode(u);
          if (code === AgencyType.SECTOR) return officerAgency === "NRS" || officerAgency === "SECTOR";
          return officerAgency === code;
        });
        return acc;
      },
      {} as Record<string, AppUser[]>,
    );
  }, [officers, agencyTabCodes]);

  // Retained for CSV export only
  const sortedOfficersForTab = useMemo(() => {
    const list = officersByAgency[activeAgencyTab] ?? [];
    return [...list].sort((a, b) =>
      compareStrings(getSortKey(a, sortColumn), getSortKey(b, sortColumn), sortDirection),
    );
  }, [officersByAgency, activeAgencyTab, sortColumn, sortDirection, getSortKey]);

  const officerList = useMemo(
    () =>
      officers
        ?.filter((officer) => (isGlobalAdmin ? true : allowedAgencies.has(officer.agency_code_ref)))
        .map((o: AppUser) => ({
          value: o.app_user_guid,
          label: `${o.last_name}, ${o.first_name} ${o.deactivate_ind ? "(deactivated user)" : ""}`,
        })) ?? [],
    [officers],
  );

  const agencyTabsWithLabels = useMemo(
    () =>
      agencyTabCodes
        .map((code) => ({
          code,
          label: getAgencyLabelByCode(code, agencyCodes) || code,
        }))
        .filter(({ code }) => visibleTabCodes.includes(code)),
    [agencyCodes, agencyTabCodes, visibleTabCodes],
  );

  const handleOfficerChange = (input: Option | null | undefined) => {
    markDirty();
    setOfficerError("");
    if (input?.value) setOfficer(input);
  };

  const handleCancel = () => {
    setOfficer({ value: "", label: "" });
  };

  const handleEditUser = (u: AppUser) => {
    setOfficer({ value: u.app_user_guid, label: `${u.last_name}, ${u.first_name}` });
    handleEdit();
  };

  const handleDownloadCsv = useCallback(() => {
    const agencyDetailLabel = AGENCY_DETAIL_COLUMN_LABEL[activeAgencyTab] ?? "Agency detail";
    const includeZoneRegion = activeAgencyTab === AgencyType.COS;
    const csv = buildTableCsv(sortedOfficersForTab, offices, parkAreas, agencyDetailLabel, teams, includeZoneRegion);
    const tabLabel = agencyTabsWithLabels.find((t) => t.code === activeAgencyTab)?.label ?? activeAgencyTab;
    // Replace spaces with hyphens for a safe filename
    const safeLabel = tabLabel.replaceAll(/\s+/g, "-").toLowerCase();
    downloadCsv(csv, `users-${safeLabel}.csv`);
  }, [activeAgencyTab, sortedOfficersForTab, offices, parkAreas, agencyTabsWithLabels, teams]);

  return (
    <div className="comp-page-container user-management-container">
      <div className="comp-page-header">
        <div className="comp-page-title-container">
          <h3>User administration</h3>
          <div className="admin-header-buttons">
            {isGlobalAdmin && icbcImportFeatureOn && (
              <Button
                variant="outline-primary"
                onClick={() => navigate("/admin/icbc")}
              >
                <i className="comp-sidenav-item-icon bi bi-upload"></i>ICBC import
              </Button>
            )}
            <Button
              variant="outline-primary"
              onClick={() => navigate("/admin/laws")}
            >
              <i className="comp-sidenav-item-icon bi bi-book"></i>Manage legislation
            </Button>
            {isGlobalAdmin && (
              <Button
                variant="outline-primary"
                onClick={() => navigate("/admin/feature")}
              >
                <i className="comp-sidenav-item-icon bi bi-toggles"></i>Manage features
              </Button>
            )}
            <Button
              variant="outline-primary"
              onClick={handleAddNewUser}
            >
              <i className="comp-sidenav-item-icon bi bi-plus-circle"></i>Add new user
            </Button>
          </div>
        </div>
        <p className="admin-subtitle">
          After selecting a user, click <strong>Edit</strong> for more options, such as: choosing an agency,
          team/office, specifying roles, updating the last name and/or email address, temporarily disabling or deleting
          the user.
        </p>
      </div>

      <section className="comp-details-section">
        <div>
          <dl className="comp-call-details-group">
            <div>
              <dt>Search User</dt>
              <dd>
                <CompSelect
                  id="species-select-id"
                  showInactive={false}
                  classNamePrefix="comp-select"
                  onChange={(evt) => handleOfficerChange(evt)}
                  classNames={{
                    menu: () => "top-layer-select",
                  }}
                  options={officerList}
                  placeholder="Search"
                  enableValidation={true}
                  value={officer}
                  errorMessage={officerError}
                />
              </dd>
            </div>
          </dl>
          <div className="admin-button-groups">
            <Button
              variant="outline-primary"
              onClick={handleCancel}
            >
              Cancel
            </Button>{" "}
            &nbsp;
            <Button
              variant="primary"
              onClick={handleEdit}
              disabled={!officer?.value}
            >
              Edit
            </Button>
          </div>
        </div>
      </section>

      {visibleTabCodes.length > 0 && (
        <section className="comp-details-section mt-4">
          <h4 className="mb-3">Users by agency</h4>
          <div className="d-flex justify-content-end mb-2">
            <Button
              variant="outline-primary"
              size="sm"
              onClick={handleDownloadCsv}
              disabled={sortedOfficersForTab.length === 0} // Disable if list is empty
              aria-label="Download table as CSV"
            >
              <i className="bi bi-download me-1"></i> Download CSV
            </Button>
          </div>
          <Nav className="nav nav-tabs mb-3">
            {agencyTabsWithLabels.map(({ code, label }) => (
              <Nav.Item
                className={`nav-item comp-tab comp-tab-${activeAgencyTab === code ? "active" : "inactive"}`}
                key={`${code}-tab`}
              >
                <Nav.Link
                  className={`nav-link ${activeAgencyTab === code ? "active" : ""}`}
                  id={`${code}-tab`}
                  onClick={() => setActiveAgencyTab(code)}
                >
                  {label} ({officersByAgency[code]?.length ?? 0})
                </Nav.Link>
              </Nav.Item>
            ))}
          </Nav>
          <UserList
            officers={officersByAgency[activeAgencyTab] ?? []}
            activeAgencyTab={activeAgencyTab}
            offices={offices}
            parkAreas={parkAreas}
            teams={teams}
            agencyDetailLabel={AGENCY_DETAIL_COLUMN_LABEL[activeAgencyTab] ?? EMPTY}
            onSort={handleSort}
            onEditUser={handleEditUser}
          />
        </section>
      )}
    </div>
  );
};
