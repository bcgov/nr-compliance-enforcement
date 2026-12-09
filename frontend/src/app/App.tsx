import { FC, ReactElement, useEffect } from "react";
import { Navigate, Route, BrowserRouter as Router, Routes, useParams } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { TOAST_POSITION } from "@/app/common/toast";
import "react-toastify/dist/ReactToastify.css";

import ProtectedRoutes from "./components/routing";
import ScrollToTop from "./common/scroll-to-top";
import CaseManagementPilotRestricted from "./components/containers/pages/case-management-pilot-restricted";
import { NotAuthorized, NotFound } from "./components/containers/pages";
import { ComplaintDetailsEdit } from "./components/containers/complaints/details/complaint-details-edit";
import { CaseView } from "./components/containers/cases/view/case-view";
import ColorReference, { MiscReference, SpaceReference } from "./components/reference";
import { ModalComponent as Modal } from "./components/modal/modal";
import { useAppDispatch, useAppSelector } from "./hooks/hooks";
import { ZoneAtAGlance } from "./components/containers/zone-at-a-glance/zone-at-a-glance";
import { fetchAllCodeTables } from "./store/reducers/code-table";
import { getOfficers } from "./store/reducers/officer";
import { PageLoader } from "./components/common/page-loader";
import { ComplaintsWrapper } from "./components/containers/complaints/complaints";
import Cases from "./components/containers/cases/cases";
import CaseEdit from "./components/containers/cases/edit/case-edit";
import Compliments from "./components/containers/compliments/compliments";
import COMPLAINT_TYPES from "./types/app/complaint-types";
import {
  getAllFeatureFlags,
  getCodeTableVersion,
  getConfigurations,
  getFeatureFlag,
  getOfficerDefaultZone,
  getTokenProfile,
} from "./store/reducers/app";
import { CreateComplaint } from "./components/containers/complaints/details/complaint-details-create";
import { UserManagement } from "@components/containers/admin/user-management";
import UserService from "./service/user-service";
import GenericErrorBoundary from "./components/error-handling/generic-error-boundary";
import { VerifyAccess } from "./components/containers/pages/verify-access";
import { Roles, adminRoles, coreRoles } from "./types/app/roles";
import { FeatureManagement } from "./components/containers/admin/feature-management";
import { LegislationSourceManagement } from "./components/containers/admin/legislation-source-management";
import { AppUpdate } from "./AppUpdate";
import Investigations from "@/app/components/containers/investigations/investigations";
import { InvestigationDetails } from "@/app/components/containers/investigations/details/investigation-details";
import {
  selectIsCasesFeatureEnabled,
  selectIsInspectionsFeatureEnabled,
  selectIsInvestigationsFeatureEnabled,
  selectIsPartiesFeatureEnabled,
} from "@/app/access/module-access";
import { PartyView } from "./components/containers/parties/view";
import { InspectionDetails } from "@/app/components/containers/inspections/details/inspection-details";
import Inspections from "@/app/components/containers/inspections/inspections";

import PartyEdit from "./components/containers/parties/edit/party-edit";
import InspectionEdit from "@/app/components/containers/inspections/edit/inspection-edit";
import Parties from "@/app/components/containers/parties/parties";
import InvestigationCreate from "@/app/components/containers/investigations/create/investigation-create";
import TaskDetail from "@/app/components/containers/investigations/details/investigation-task/detail/task-detail";
import TaskCreate from "@/app/components/containers/investigations/details/investigation-task/create/task-create";
import InvestigationPartyEdit from "@/app/components/containers/investigations/details/investigation-party/create/investigation-party-edit";
import InvestigationPartyView from "@/app/components/containers/investigations/details/investigation-party/view/investigation-party-view";
import { LegislationManagement } from "@/app/components/containers/admin/legislation-management";
import { IcbcImportManagement } from "@/app/components/containers/admin/icbc-import-management";
import { IcbcImportHistory } from "@/app/components/containers/admin/icbc-import-history";

const App: FC = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (UserService.hasRole([...coreRoles, ...adminRoles])) {
      dispatch(getOfficers());
    }
    if (UserService.hasRole(coreRoles)) {
      dispatch(getOfficerDefaultZone());
      dispatch(getAllFeatureFlags());
    }
    dispatch(fetchAllCodeTables());
    dispatch(getConfigurations());
    dispatch(getCodeTableVersion());
    dispatch(getFeatureFlag());
    dispatch(getTokenProfile());
  }, [dispatch]);

  const isCoreUser = UserService.hasRole(coreRoles);
  // Users without a core role need these routes registered to get the unauthorized page
  const casesFeatureOn = useAppSelector(selectIsCasesFeatureEnabled) || !isCoreUser;
  const investigationsFeatureOn = useAppSelector(selectIsInvestigationsFeatureEnabled) || !isCoreUser;
  const inspectionsFeatureOn = useAppSelector(selectIsInspectionsFeatureEnabled) || !isCoreUser;
  const partiesFeatureOn = useAppSelector(selectIsPartiesFeatureEnabled);
  const hasCaseAccess = UserService.hasRole(Roles.CASE_ACCESS);
  const hasPartyAccess = UserService.hasRole(Roles.PARTY_ACCESS);
  const pilotGate = (element: ReactElement) => (hasCaseAccess ? element : <CaseManagementPilotRestricted />);

  return (
    <GenericErrorBoundary>
      <AppUpdate />
      <Router>
        <ScrollToTop />
        <Modal />
        <PageLoader />
        <ToastContainer //any options that might be overridden need to be given a default here
          position={TOAST_POSITION}
          // Disable toast auto-close for Playwright/WebDriver so toast assertions don't race the dismiss timer.
          autoClose={typeof navigator !== "undefined" && navigator.webdriver ? false : 5000}
          hideProgressBar={false}
          closeOnClick={true}
          // In test mode autoClose is disabled to reduce flakiness with assertions
          // on toasts. This class makes toasts non-interactive in test mode so that
          // the test runner doesn't click on them when trying to click on other elements
          className={typeof navigator !== "undefined" && navigator.webdriver ? "toast-container-e2e" : undefined}
        />
        <Routes>
          <Route element={<ProtectedRoutes roles={[...coreRoles, Roles.PARTY_ACCESS]} />}>
            <Route
              path="/"
              element={
                isCoreUser ? (
                  <ComplaintsRouteWrapper />
                ) : (
                  <Navigate
                    to="/parties"
                    replace
                  />
                )
              }
            />
          </Route>
          <Route element={<ProtectedRoutes roles={coreRoles} />}>
            <Route
              path="/complaints/:type?"
              element={<ComplaintsRouteWrapper />}
            />
            {casesFeatureOn && (
              <Route
                path="/cases"
                element={pilotGate(<Cases />)}
              />
            )}
            {false ? (
              <Route
                path="/case/create"
                element={pilotGate(<CaseEdit />)}
              />
            ) : null}
            {investigationsFeatureOn && (
              <Route
                path="/case/:caseIdentifier/createInvestigation"
                element={pilotGate(<InvestigationCreate />)}
              />
            )}
            {inspectionsFeatureOn && (
              <Route
                path="/case/:caseIdentifier/createInspection"
                element={pilotGate(<InspectionEdit />)}
              />
            )}
            {casesFeatureOn && (
              <Route
                path="/case/:id/edit"
                element={pilotGate(<CaseEdit />)}
              />
            )}
            {casesFeatureOn && (
              <Route
                path="/case/:id/:tabKey"
                element={pilotGate(<CaseView />)}
              />
            )}
            {casesFeatureOn && (
              <Route
                path="/case/:id"
                element={pilotGate(<CaseView />)}
              />
            )}
            <Route
              path="/compliments"
              element={<Compliments />}
            />
            {partiesFeatureOn && (
              <Route
                path="/party/:id/edit"
                element={
                  hasPartyAccess ? (
                    <PartyEdit />
                  ) : (
                    <Navigate
                      to="/not-authorized"
                      replace
                    />
                  )
                }
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigations"
                element={pilotGate(<Investigations />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/create"
                element={<InvestigationCreate />}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/edit"
                element={<InvestigationCreate />}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/create"
                element={<InvestigationCreate />}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/edit"
                element={<InvestigationCreate />}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/task/create"
                element={pilotGate(<TaskCreate />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/task/:taskId/edit"
                element={pilotGate(<TaskCreate />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/task/:taskId"
                element={pilotGate(<TaskDetail />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/party/add"
                element={pilotGate(<InvestigationPartyEdit />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/party/:partyIdentifier/edit"
                element={pilotGate(<InvestigationPartyEdit />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/party/:partyIdentifier"
                element={pilotGate(<InvestigationPartyView />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/party/:partyIdentifier/:tabKey"
                element={pilotGate(<InvestigationPartyView />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid/:tabKey"
                element={pilotGate(<InvestigationDetails />)}
              />
            )}
            {investigationsFeatureOn && (
              <Route
                path="/investigation/:investigationGuid"
                element={pilotGate(<InvestigationDetails />)}
              />
            )}
            {inspectionsFeatureOn && (
              <Route
                path="/inspections"
                element={pilotGate(<Inspections />)}
              />
            )}
            {inspectionsFeatureOn && (
              <Route
                path="/inspection/:id/edit"
                element={pilotGate(<InspectionEdit />)}
              />
            )}
            {inspectionsFeatureOn && (
              <Route
                path="/inspection/:inspectionGuid/:tabKey"
                element={pilotGate(<InspectionDetails />)}
              />
            )}
            {inspectionsFeatureOn && (
              <Route
                path="/inspection/:inspectionGuid"
                element={pilotGate(<InspectionDetails />)}
              />
            )}
            <Route
              path="/complaint/:complaintType/:id"
              element={<ComplaintDetailsEdit />}
            />
            <Route
              path="/zone/at-a-glance"
              element={<ZoneAtAGlance />}
            />
            <Route
              path="/complaint/createComplaint"
              element={<CreateComplaint />}
            />
          </Route>
          <Route element={<ProtectedRoutes roles={[Roles.PARTY_ACCESS]} />}>
            {partiesFeatureOn && (
              <Route
                path="/parties"
                element={<Parties />}
              />
            )}
            {partiesFeatureOn && (
              <Route
                path="/party/:id"
                element={<PartyView />}
              />
            )}
            {partiesFeatureOn && (
              <Route
                path="/party/:id/:tabKey"
                element={<PartyView />}
              />
            )}
          </Route>
          <Route element={<ProtectedRoutes roles={adminRoles} />}>
            <Route
              path="/admin/user"
              element={<UserManagement />}
            />
          </Route>
          <Route element={<ProtectedRoutes roles={[Roles.GLOBAL_ADMINISTRATOR]} />}>
            <Route
              path="/admin/feature"
              element={<FeatureManagement />}
            />
          </Route>
          <Route element={<ProtectedRoutes roles={adminRoles} />}>
            <Route
              path="/admin/laws"
              element={<LegislationSourceManagement />}
            />
          </Route>
          <Route element={<ProtectedRoutes roles={adminRoles} />}>
            <Route
              path="/admin/law/:legislationSourceGuid"
              element={<LegislationManagement />}
            />
          </Route>
          <Route element={<ProtectedRoutes roles={[Roles.GLOBAL_ADMINISTRATOR]} />}>
            <Route
              path="/admin/icbc"
              element={<IcbcImportManagement />}
            />
            <Route
              path="/admin/icbc/history"
              element={<IcbcImportHistory />}
            />
          </Route>
          <Route
            path="/verification"
            element={<VerifyAccess />}
          />
          <Route
            path="/not-authorized"
            element={<NotAuthorized />}
          />
          <Route
            path="*"
            element={<NotFound />}
          />
          <Route
            path="/reference"
            element={
              <>
                <ColorReference /> <MiscReference /> <SpaceReference />
              </>
            }
          />
        </Routes>
      </Router>
    </GenericErrorBoundary>
  );
};

const ComplaintsRouteWrapper = () => {
  const { type } = useParams();
  let userType =
    UserService.hasRole(Roles.CEEB) || UserService.hasRole(Roles.NROS) || UserService.hasRole(Roles.MINES)
      ? COMPLAINT_TYPES.ERS
      : COMPLAINT_TYPES.HWCR;
  const defaultType = type || userType;

  return <ComplaintsWrapper defaultComplaintType={defaultType} />;
};

export default App;
