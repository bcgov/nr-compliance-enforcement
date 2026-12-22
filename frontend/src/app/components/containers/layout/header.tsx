import { FC } from "react";
import logoSm from "@assets/images/branding/BCgov-vert-sm.png";
import logoLg from "@assets/images/branding/BCgov-lg.png";
import { NavDropdown } from "react-bootstrap";
import { useAppSelector } from "@hooks/hooks";
import { profileInitials, isFeatureActive } from "@store/reducers/app";
import { Link } from "react-router-dom";
import config from "@/config";
import EnvironmentBanner from "./environment-banner";
import { Notifications } from "./notifications";
import { FEATURE_TYPES } from "@constants/feature-flag-types";
import UserService from "@service/user-service";
import { Roles, coreRoles } from "@apptypes/app/roles";

export const Header: FC = () => {
  const initials = useAppSelector(profileInitials);
  const showExperimentalFeature = useAppSelector(isFeatureActive(FEATURE_TYPES.EXPERIMENTAL_FEATURE));
  const showNotifications =
    useAppSelector(isFeatureActive(FEATURE_TYPES.NOTIFICATIONS)) &&
    UserService.hasRole(coreRoles) &&
    !UserService.hasRole(Roles.READ_ONLY);

  const environmentName = config.ENVIRONMENT_NAME || "production";

  return (
    <div>
      {environmentName !== "production" && <EnvironmentBanner environmentName={environmentName} />}
      <div className="comp-header">
        <Link
          className="comp-header-logo"
          to="/"
        >
          <picture>
            <source
              srcSet={logoLg}
              media="(min-width: 980px)"
            ></source>
            <source srcSet={logoSm}></source>
            <img
              src={logoSm}
              alt={"Government of British Columbia"}
            />
          </picture>
          NatSuite
        </Link>

        <div className="comp-header-content">
          <div className="comp-header-left">{/* <!-- future left hand content --> */}</div>
          <div className="comp-header-right">
            {/* User Profile Avatar & Menu */}
            <div className="comp-header-profile-menu">
              {showNotifications && <Notifications />}
              {/* <!-- placeholder menu --> */}
              {!showNotifications && showExperimentalFeature && (
                <NavDropdown
                  title={
                    <div
                      data-initials={initials}
                      className="comp-profile-avatar"
                    ></div>
                  }
                >
                  <NavDropdown.Item href="#action/3.1">Action</NavDropdown.Item>
                  <NavDropdown.Item href="#action/3.2">Another action</NavDropdown.Item>
                  <NavDropdown.Item href="#action/3.3">Something</NavDropdown.Item>
                  <NavDropdown.Divider />
                  <NavDropdown.Item href="#action/3.4">Separated link</NavDropdown.Item>
                </NavDropdown>
              )}
              {!showNotifications && !showExperimentalFeature && (
                <div
                  data-initials={initials}
                  className="comp-profile-avatar"
                ></div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
