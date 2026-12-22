import { formatDate, formatPhonenumber, formatTime } from "src/common/methods";
import { get } from "src/external_api/shared_data";
import { Attachment } from "src/types/models/general/attachment";

// Combine separate date and time ISO strings into a single ISO string
const combineDateAndTime = (date: string, time?: string): string => {
  const dateStr = date.split("T")[0];
  const timeStr = time ? time.split("T")[1] : "00:00:00.000Z";
  return `${dateStr}T${timeStr}`;
};

const findPrimary = (items: any[]) => items.find((item) => item.isPrimary) ?? items[0];

const findPhoneNumber = (contactMethods?: any[]): string | undefined =>
  findPrimary((contactMethods ?? []).filter((method) => method.typeCode === "PHONE" && method.value))?.value;

export const getSeizedFrom = (exhibit: any) => {
  const party = exhibit.seizedFromParty;
  if (!party) {
    return {
      seizedFromFirstName: exhibit.seizedFromFirstName,
      seizedFromLastName: exhibit.seizedFromLastName,
      seizedFromAddress: exhibit.seizedFromAddress,
      seizedFromPhoneNumber: formatPhonenumber(exhibit.seizedFromPhoneNumber),
    };
  }

  const address = findPrimary(party.addresses ?? []);
  return {
    seizedFromFirstName: party.person?.firstName ?? "",
    seizedFromLastName: party.person?.lastName ?? party.business?.name ?? party.placeholderName ?? "",
    // Province codes are prefixed with their country, e.g. CA-BC
    seizedFromAddress: [
      address?.address,
      address?.city,
      address?.province?.split("-").pop(),
      address?.postalCode,
      address?.country,
    ]
      .filter(Boolean)
      .join(", "),
    seizedFromPhoneNumber: formatPhonenumber(
      findPhoneNumber(party.contactMethods) ?? findPhoneNumber(address?.contactMethods),
    ),
  };
};

// Used for Report generation
export const getTask = async (
  token: string,
  taskId: string,
  investigationGuid: string,
  tz: string,
  attachments: Attachment[],
) => {
  const query = `{
    task(taskId: "${taskId}") {
      investigationLabel
      assignedUserIdentifier
      taskNumber
      description
      taskCategoryTypeCode
      subject
      dueDate
    }
    diaryDatesByTask(taskGuid: "${taskId}") {
        dueDate
        description
    }
    getExhibitsByTask(taskId: "${taskId}") {
      exhibitNumber
      exhibitDisplayNumber
      propertyType
      description
      quantity
      seizedFromFirstName
      seizedFromLastName
      seizedFromAddress
      seizedFromPhoneNumber
      seizedFromParty {
        placeholderName
        person {
          firstName
          lastName
        }
        business {
          name
        }
        addresses {
          address
          city
          province
          postalCode
          country
          isPrimary
          contactMethods {
            typeCode
            value
            isPrimary
          }
        }
        contactMethods {
          typeCode
          value
          isPrimary
        }
      }
      intakeDate
      intakeTime
      collectedAppUserGuidRef
      locationOfIntake
      propertyTagNumber
    }
    getActivityNotesByTask(taskGuid: "${taskId}") {
      contentText
      actionedDate
      actionedTime
      actionedAppUserGuidRef
    }
    appUsers {
       appUserGuid
       lastName
       firstName
    }
    getInvestigation(investigationGuid: "${investigationGuid}") {
      parties {
        partyIdentifier
        placeholderName
        person {
          firstName
          lastName
        }
        business {
          name
        }
      }
    }
    taskCategoryTypeCodes { 
      taskCategoryTypeCode 
      longDescription
    }
  }`;

  const { data, errors } = await get(token, { query });

  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching task: ${JSON.stringify(errors)}`);
  }

  const {
    task,
    diaryDatesByTask,
    getExhibitsByTask,
    getActivityNotesByTask,
    appUsers,
    getInvestigation,
    taskCategoryTypeCodes,
  } = data;

  // Convert data into report readable format

  // Users
  const userMap = new Map(appUsers.map((u) => [u.appUserGuid, { firstName: u.firstName, lastName: u.lastName }]));
  const _resolveUser = (guid: string) => userMap.get(guid) ?? { firstName: "Unknown", lastName: "User" };

  // Parties
  const partyMap = new Map(
    (getInvestigation?.parties ?? []).map((p) => [
      p.partyIdentifier,
      p.person
        ? { firstName: p.person.firstName, lastName: p.person.lastName }
        : { firstName: "", lastName: p.business?.name ?? p.placeholderName },
    ]),
  );

  // Task Categories
  const categoryMap = new Map<string, string>(
    taskCategoryTypeCodes.map((tc) => [tc.taskCategoryTypeCode, tc.longDescription]),
  );
  const _resolveTaskCategory = (categoryCode: string): string => categoryMap.get(categoryCode) ?? "";

  // Property types
  const _resolvePropertyTypeLabel = (code: string): string => {
    const labels: Record<string, string> = { S: "Seized", F: "Found" };
    return labels[code] ?? code ?? "";
  };

  // Attachment file name formatting
  const _getDisplayFilename = (storedName: string): string => {
    let decoded: string;
    try {
      decoded = decodeURIComponent(storedName);
    } catch {
      decoded = storedName;
    }
    // {name}_{uuid}_{type}.{ext} or {name}_{uuid}_{type} (no extension)
    const match = new RegExp(/^(.+)_[a-f0-9-]{36}_\d+(\.[^.]+)?$/i).exec(decoded);
    return match ? `${match[1]}${match[2] || ""}` : decoded;
  };

  function _combineUtcDateAndTime(date: string, time: string): Date {
    const d = new Date(date);
    const t = new Date(time);

    return new Date(
      Date.UTC(
        d.getUTCFullYear(),
        d.getUTCMonth(),
        d.getUTCDate(),
        t.getUTCHours(),
        t.getUTCMinutes(),
        t.getUTCSeconds(),
        t.getUTCMilliseconds(),
      ),
    );
  }

  return {
    ...task,
    assignedUser: _resolveUser(task.assignedUserIdentifier),
    taskCategory: _resolveTaskCategory(task.taskCategoryTypeCode),
    dueDate: formatDate(task.dueDate),
    exhibits: getExhibitsByTask
      .sort((a, b) => a.exhibitDisplayNumber.localeCompare(b.exhibitDisplayNumber))
      .map((exhibit) => {
        const intakeDateTime = _combineUtcDateAndTime(exhibit.intakeDate, exhibit.intakeTime);
        return {
          ...exhibit,
          ...getSeizedFrom(exhibit),
          propertyType: _resolvePropertyTypeLabel(exhibit.propertyType),
          isSeized: exhibit.propertyType === "S",
          dateCollected: formatDate(exhibit.intakeDate),
          intakeTime: formatTime(intakeDateTime.toString(), tz),
          collectedBy: _resolveUser(exhibit.collectedAppUserGuidRef),
        };
      }),
    activityNotes: getActivityNotesByTask.map((note) => ({
      ...note,
      actionedDate: formatDate(note.actionedDate),
      actionedTime: note.actionedTime ? formatTime(combineDateAndTime(note.actionedDate, note.actionedTime), tz) : "",
      actionedBy: _resolveUser(note.actionedAppUserGuidRef),
    })),
    diaryDates: diaryDatesByTask.map((date) => ({
      ...date,
      dueDate: formatDate(date.dueDate),
    })),
    attachments: attachments.map((att) => ({
      ...att,
      name: _getDisplayFilename(att.name),
      takenBy: att.takenBy
        ? (userMap.get(att.takenBy) ?? partyMap.get(att.takenBy) ?? { firstName: "Unknown", lastName: "User" })
        : null,
    })),
    generatedOn: formatDate(new Date().toISOString()),
    hasDiaryDates: (diaryDatesByTask?.length ?? 0) > 0,
    hasActivityNotes: (getActivityNotesByTask?.length ?? 0) > 0,
  };
};

// Used for Continuation Report generation
export const getContinuationReportActivities = async (token: string, investigation_guid: string, tz: string) => {
  const query = `{
    getInvestigation(investigationGuid: "${investigation_guid}") {
      name
      description
      leadAgency
    }
    getActivityNotes(investigationGuid: "${investigation_guid}", activityNoteCode: "CONTREP") {
      contentText
      actionedDate
      actionedTime
      actionedAppUserGuidRef
    }
    appUsers {
      appUserGuid
      lastName
      firstName
    }
    agencyCodes {
      agencyCode
      longDescription
    }
  }`;

  const { data, errors } = await get(token, { query });

  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching task: ${JSON.stringify(errors)}`);
  }

  const { getInvestigation, getActivityNotes, appUsers, agencyCodes } = data;

  // Convert data into report readable format
  const userMap = new Map(appUsers.map((u) => [u.appUserGuid, { firstName: u.firstName, lastName: u.lastName }]));
  const _resolveUser = (guid: string) => userMap.get(guid) ?? { firstName: "Unknown", lastName: "User" };

  const agencyMap = new Map<string, string>(agencyCodes.map((a) => [a.agencyCode, a.longDescription]));
  const agencyName = (agencyMap.get(getInvestigation.leadAgency) ?? "").toUpperCase();

  return {
    investigation: getInvestigation,
    agencyName,
    activityNotes: [...getActivityNotes]
      .sort((a, b) => {
        const dateA = new Date(combineDateAndTime(a.actionedDate, a.actionedTime));
        const dateB = new Date(combineDateAndTime(b.actionedDate, b.actionedTime));
        return dateA.getTime() - dateB.getTime();
      })
      .map((note) => ({
        ...note,
        actionedDate: formatDate(note.actionedDate),
        actionedTime: note.actionedTime ? formatTime(combineDateAndTime(note.actionedDate, note.actionedTime), tz) : "",
        actionedBy: _resolveUser(note.actionedAppUserGuidRef),
      })),
    generatedOn: formatDate(new Date().toISOString()),
  };
};

// Used for Investigation collaborator email
export const getInvestigationByGuid = async (token: string, investigationGuid: string) => {
  const query = `{
    getInvestigation(investigationGuid: "${investigationGuid}") {
      name
      leadAgency
      collaborators {
        appUserGuid
      }
    }
  }`;

  const { data, errors } = await get(token, { query });

  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching investigation: ${JSON.stringify(errors)}`);
  }

  return data?.getInvestigation || null;
};
