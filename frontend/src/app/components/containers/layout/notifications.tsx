import { FC, ReactNode, useState } from "react";
import { Badge, Button, Dropdown, Nav, NavDropdown } from "react-bootstrap";
import { gql } from "graphql-request";
import { formatDistanceToNow } from "date-fns";
import { useGraphQLQuery } from "@/app/graphql/hooks";
import { useGraphQLMutation } from "@/app/graphql/hooks/useGraphQLMutation";
import { AppUser, Event, Notification, NotificationResult } from "@/generated/graphql";
import { useAppSelector } from "@/app/hooks/hooks";
import { appUserGuid, profileInitials } from "@/app/store/reducers/app";
import { selectCodeTable } from "@/app/store/reducers/code-table";
import { CODE_TABLE_TYPES } from "@/app/constants/code-table-types";
import { GET_APP_USERS_BY_GUIDS } from "@/app/components/containers/parties/view/party-history-tab";
import { parseUTCTimestampToLocal } from "@/app/common/date-utils";
import { ToggleError } from "@/app/common/toast";
import { notificationDescriptionMap } from "./notification-descriptions";
import { getUserAgency } from "@/app/service/user-service";

const NOTIFICATION_FRAGMENT = gql`
  fragment NotificationFields on Notification {
    notificationGuid
    isUnread
    isSaved
    event {
      eventGuid
      eventVerbTypeCode {
        eventVerbTypeCode
      }
      publishedTimestamp
      sourceId
      sourceEntityTypeCode {
        eventEntityTypeCode
      }
      actorId
      actorEntityTypeCode {
        eventEntityTypeCode
      }
      targetId
      targetEntityTypeCode {
        eventEntityTypeCode
      }
      content
    }
  }
`;

const SEARCH_NOTIFICATIONS = gql`
  ${NOTIFICATION_FRAGMENT}
  query SearchNotifications($pageSize: Int, $filters: NotificationFilters) {
    searchNotifications(pageSize: $pageSize, filters: $filters) {
      items {
        ...NotificationFields
      }
      pageInfo {
        hasNextPage
      }
    }
    unreadNotificationCount
    investigationUnreadCount: unreadNotificationCount(filters: { targetEntityTypeCode: "INVESTIGATION" })
    complaintUnreadCount: unreadNotificationCount(filters: { targetEntityTypeCode: "COMPLAINT" })
    savedNotifications: searchNotifications(pageSize: 1, filters: { savedIndicator: true }) {
      pageInfo {
        totalCount
      }
    }
  }
`;

const UPDATE_NOTIFICATIONS_VIEWED = gql`
  mutation UpdateNotificationsViewed($notificationGuids: [String!]!) {
    updateNotificationsViewed(notificationGuids: $notificationGuids)
  }
`;

const UPDATE_NOTIFICATION = gql`
  mutation UpdateNotification($input: UpdateNotificationInput!) {
    updateNotification(input: $input) {
      notificationGuid
    }
  }
`;

const MAX_UNREAD_COUNT = 99;

// Caps the displayed count so the badge doesn't keep growing
const formatUnreadCount = (count: number): string =>
  count > MAX_UNREAD_COUNT ? `${MAX_UNREAD_COUNT}+` : count.toString();

export const Notifications: FC = () => {
  const userGuid = useAppSelector(appUserGuid);
  const initials = useAppSelector(profileInitials);
  const [pageSize, setPageSize] = useState(10);
  const [tab, setTab] = useState("INVESTIGATION");
  const [show, setShow] = useState(false);
  const agencies = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.AGENCY));
  const userAgency = getUserAgency();

  const { data } = useGraphQLQuery<{
    searchNotifications: NotificationResult;
    unreadNotificationCount: number;
    investigationUnreadCount: number;
    complaintUnreadCount: number;
    savedNotifications: NotificationResult;
  }>(SEARCH_NOTIFICATIONS, {
    queryKey: ["notifications", tab, pageSize],
    variables: {
      pageSize,
      filters: tab === "SAVED" ? { savedIndicator: true } : { targetEntityTypeCode: tab },
    },
    refetchInterval: 60 * 1000,
    placeholderData: (previousData) => previousData,
  });

  const notifications = data?.searchNotifications?.items || [];
  const unreadCount = data?.unreadNotificationCount || 0;
  const tabs = [
    { code: "INVESTIGATION", name: "Investigations", unreadCount: data?.investigationUnreadCount || 0 },
    { code: "SAVED", name: `Saved (${data?.savedNotifications?.pageInfo.totalCount || 0})`, unreadCount: 0 },
  ];

  const actorGuids = [
    ...new Set(
      notifications
        .filter(({ event }) => event.actorEntityTypeCode?.eventEntityTypeCode === "USER" && event.actorId)
        .map(({ event }) => event.actorId),
    ),
  ];
  const sourceGuids = [
    ...new Set(
      notifications
        .filter(({ event }) => event.sourceEntityTypeCode?.eventEntityTypeCode === "USER" && event.sourceId)
        .map(({ event }) => event.sourceId as string),
    ),
  ];

  const { data: appUserData } = useGraphQLQuery<{ appUsersByGuids: AppUser[] }>(GET_APP_USERS_BY_GUIDS, {
    queryKey: ["appUsersByGuids", ...actorGuids, ...sourceGuids],
    variables: { authUserGuids: actorGuids, appUserGuids: sourceGuids },
    enabled: actorGuids.length > 0 || sourceGuids.length > 0,
  });
  const appUsers = appUserData?.appUsersByGuids;

  const updateViewedMutation = useGraphQLMutation(UPDATE_NOTIFICATIONS_VIEWED, {
    invalidateQueries: [["notifications"]],
    onError: () => {
      ToggleError("Failed to update notifications");
    },
  });

  const updateNotificationMutation = useGraphQLMutation(UPDATE_NOTIFICATION, {
    invalidateQueries: [["notifications"]],
    onError: () => {
      ToggleError("Failed to update notification");
    },
  });

  const getOfficerName = (officer: AppUser | undefined, id?: string | null) => {
    if (officer) {
      const officerName = `${officer.lastName}, ${officer.firstName}`;
      // The agency is only shown for users from a different agency
      if (officer.agencyCode === userAgency) {
        return officerName;
      }
      const agency = agencies.find((item) => item.agency === officer.agencyCode);
      return `${officerName} (${agency?.shortDescription})`;
    }
    return id;
  };

  const getNotificationDescription = (event: Event, notificationGuid: string): ReactNode => {
    const verb = event.eventVerbTypeCode.eventVerbTypeCode;
    const sourceType = event.sourceEntityTypeCode?.eventEntityTypeCode ?? "";
    const targetType = event.targetEntityTypeCode.eventEntityTypeCode;
    const actorName = getOfficerName(
      appUsers?.find((o) => o.authUserGuid?.toUpperCase().replaceAll("-", "") === event.actorId),
      event.actorId,
    );
    const sourceName = getOfficerName(
      appUsers?.find((o) => o.appUserGuid === event.sourceId),
      event.sourceId,
    );

    const template = notificationDescriptionMap[targetType?.toUpperCase()]?.[sourceType?.toUpperCase()]?.[verb];
    return template ? (
      template({
        sourceId: event.sourceId,
        targetId: event.targetId,
        notificationGuid,
        userGuid,
        actorName,
        sourceName,
        investigationName: event.content?.investigationName,
        handleToggle,
      })
    ) : (
      <>
        <strong>{actorName}</strong> performed {verb.toLowerCase()} action
      </>
    );
  };

  const handleToggle = (nextShow: boolean) => {
    setShow(nextShow);
    const notificationGuids = notifications
      .filter((notification) => notification.isUnread)
      .map((notification) => notification.notificationGuid);
    if (!nextShow && notificationGuids.length > 0) {
      updateViewedMutation.mutate({ notificationGuids });
    }
  };

  const renderNotification = ({ notificationGuid, isUnread, isSaved, event }: Notification) => (
    <div
      key={notificationGuid}
      id={`notification-${notificationGuid}`}
      className={`comp-notification ${isUnread ? "comp-notification-unread" : ""}`}
    >
      <div>
        <div>{getNotificationDescription(event, notificationGuid)}</div>
        <div className="text-muted">
          {formatDistanceToNow(parseUTCTimestampToLocal(event.publishedTimestamp)!, { addSuffix: true })}
        </div>
      </div>
      {/* Selecting an action would otherwise also close the notifications */}
      <Dropdown onSelect={(_, event) => event.stopPropagation()}>
        <Dropdown.Toggle
          aria-label="Actions Menu"
          variant="link"
          className="icon-btn"
          id={`notification-action-button-${notificationGuid}`}
        >
          <i className="bi bi-three-dots-vertical"></i>
        </Dropdown.Toggle>
        {/* Fixed so the menu isn't cut off */}
        <Dropdown.Menu
          align="end"
          popperConfig={{ strategy: "fixed" }}
          renderOnMount
        >
          <Dropdown.Item
            as="button"
            id={`notification-${isSaved ? "unsave" : "save"}-button-${notificationGuid}`}
            onClick={() => updateNotificationMutation.mutate({ input: { notificationGuid, savedIndicator: !isSaved } })}
          >
            <span>{isSaved ? "Unsave" : "Save"}</span>
          </Dropdown.Item>
          {!isSaved && (
            <Dropdown.Item
              as="button"
              id={`notification-hide-button-${notificationGuid}`}
              onClick={() => updateNotificationMutation.mutate({ input: { notificationGuid, hiddenIndicator: true } })}
            >
              <span>Hide</span>
            </Dropdown.Item>
          )}
        </Dropdown.Menu>
      </Dropdown>
      {isSaved && <i className="bi bi-star-fill comp-notification-saved"></i>}
    </div>
  );

  return (
    <NavDropdown
      id="notifications-button"
      className="comp-header-notifications"
      align="end"
      show={show}
      onToggle={handleToggle}
      title={
        <div
          data-initials={initials}
          className="comp-profile-avatar"
        >
          {unreadCount > 0 && (
            <Badge
              bg="danger"
              pill
              className="comp-badge"
            >
              {formatUnreadCount(unreadCount)}
            </Badge>
          )}
        </div>
      }
    >
      <div className="comp-header-notifications-title">Notifications</div>
      <Nav className="nav nav-tabs">
        {tabs.map(({ code, name, unreadCount }) => (
          <Nav.Item
            className={`nav-item comp-tab comp-tab-${tab === code ? "active" : "inactive"}`}
            key={`${code}-tab-item`}
          >
            <Nav.Link
              className={`nav-link ${tab === code ? "active" : "inactive"}`}
              id={`notifications-${code.toLowerCase()}-tab`}
              onClick={() => {
                setTab(code);
                setPageSize(10);
              }}
            >
              {name}
              {unreadCount > 0 && (
                <Badge
                  bg="danger"
                  pill
                >
                  {formatUnreadCount(unreadCount)}
                </Badge>
              )}
            </Nav.Link>
          </Nav.Item>
        ))}
      </Nav>
      <div className="comp-header-notifications-list p-2">
        {notifications.length === 0 && (
          <NavDropdown.ItemText className="mb-2 mt-2">No notifications</NavDropdown.ItemText>
        )}
        {notifications.map(renderNotification)}
        {data?.searchNotifications?.pageInfo.hasNextPage && (
          <Button
            variant="outline-primary"
            id="notifications-view-more-button"
            className="w-100 p-2"
            onClick={() => setPageSize(pageSize + 10)}
          >
            View more
          </Button>
        )}
      </div>
    </NavDropdown>
  );
};
