import { ReactNode } from "react";
import { Link } from "react-router-dom";

// [targetType][sourceType][verb]
interface NotificationContext {
  sourceId?: string | null;
  targetId?: string;
  notificationGuid?: string;
  userGuid?: string;
  actorName?: string | null;
  sourceName?: string | null;
  investigationName?: string;
  handleToggle: (nextShow: boolean) => void;
}

type notificationDescriptionTemplate = (context: NotificationContext) => ReactNode;

// This will definte how each notification type is rendered to the user
export const notificationDescriptionMap: Record<
  string,
  Record<string, Record<string, notificationDescriptionTemplate>>
> = {
  INVESTIGATION: {
    USER: {
      ADDED: ({
        sourceId,
        targetId,
        notificationGuid,
        userGuid,
        actorName,
        sourceName,
        investigationName,
        handleToggle,
      }) =>
        sourceId === userGuid ? (
          <>
            <strong>{actorName}</strong> added you as a collaborator to{" "}
            <Link
              to={`/investigation/${targetId}`}
              id={`notification-link-${notificationGuid}`}
              onClick={() => handleToggle(false)}
            >
              {investigationName}
            </Link>
          </>
        ) : (
          <>
            <strong>{actorName}</strong> added {sourceName} as a collaborator to{" "}
            <Link
              to={`/investigation/${targetId}`}
              id={`notification-link-${notificationGuid}`}
              onClick={() => handleToggle(false)}
            >
              {investigationName}
            </Link>
          </>
        ),
    },
  },
};
