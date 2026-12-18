import { NotificationService } from "./notification.service";

const USER_GUID = "0123456789ABCDEF0123456789ABCDEF";
const INVESTIGATION_GUID = "22222222-2222-2222-2222-222222222222";
const OTHER_INVESTIGATION_GUID = "33333333-3333-3333-3333-333333333333";
const COLLABORATOR = { app_user_guid: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", auth_user_guid: null };
const SUBSCRIBER = { app_user_guid: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", auth_user_guid: null };
const ACTOR = {
  app_user_guid: "cccccccc-cccc-cccc-cccc-cccccccccccc",
  auth_user_guid: "01234567-89ab-cdef-0123-456789abcdef",
};

const makeService = () => {
  const tx: any = {
    $queryRaw: jest.fn().mockResolvedValue([{ locked: true }]),
    event: {
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    subscription: { findMany: jest.fn().mockResolvedValue([]) },
    app_user: { findMany: jest.fn().mockResolvedValue([]) },
    notification: {
      createMany: jest.fn((args: any) => Promise.resolve({ count: args.data.length })),
    },
  };
  const prisma: any = {
    $transaction: jest.fn((cb: (tx: any) => Promise<unknown>) => cb(tx)),
    notification: {
      count: jest.fn().mockResolvedValue(0),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      update: jest.fn().mockResolvedValue({}),
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
  };
  const mapper: any = { map: jest.fn((source: unknown) => source) };
  const paginationUtility: any = {
    paginate: jest.fn().mockResolvedValue({ items: [], pageInfo: {} }),
  };

  const service = new NotificationService(
    { getUserGuid: () => USER_GUID, getIdirUsername: () => "test" } as any,
    prisma,
    mapper,
    paginationUtility,
  );

  return { service, tx, prisma, paginationUtility };
};

const userAddedEvent = (eventGuid: string, overrides: any = {}) => ({
  event_guid: eventGuid,
  event_verb_type_code: "ADDED",
  source_entity_type_code: "USER",
  source_id: COLLABORATOR.app_user_guid,
  actor_entity_type_code: "USER",
  actor_id: USER_GUID,
  target_entity_type_code: "INVESTIGATION",
  target_id: INVESTIGATION_GUID,
  ...overrides,
});

const createdNotifications = (tx: any) => tx.notification.createMany.mock.calls[0][0].data;

const markedEventGuids = (tx: any) => tx.event.updateMany.mock.calls[0][0].where.event_guid.in;

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

describe("NotificationService.generate", () => {
  it("notifies the named user of a matching event and marks every event read", async () => {
    const { service, tx } = makeService();
    tx.event.findMany.mockResolvedValue([
      userAddedEvent("e1"),
      userAddedEvent("e2", { event_verb_type_code: "UPDATED" }),
    ]);
    tx.app_user.findMany.mockResolvedValue([COLLABORATOR]);

    const count = await service.generate();

    expect(count).toBe(1);
    expect(createdNotifications(tx)).toEqual([
      { app_user_guid: COLLABORATOR.app_user_guid, event_guid: "e1", create_user_id: "test" },
    ]);
    expect(tx.notification.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
    expect(markedEventGuids(tx)).toEqual(["e1", "e2"]);
    expect(tx.event.updateMany.mock.calls[0][0].data.notified_utc_timestamp).toBeInstanceOf(Date);
  });

  it("skips an event whose named user is not a uuid or does not exist and still processes the batch", async () => {
    const { service, tx } = makeService();
    tx.event.findMany.mockResolvedValue([
      userAddedEvent("e1", { source_id: "not-a-uuid" }),
      userAddedEvent("e2", { source_id: "dddddddd-dddd-dddd-dddd-dddddddddddd" }),
      userAddedEvent("e3"),
    ]);
    tx.app_user.findMany.mockResolvedValue([COLLABORATOR]);

    await service.generate();

    const appUserGuids = tx.app_user.findMany.mock.calls[0][0].where.OR[0].app_user_guid.in;
    expect(appUserGuids).not.toContain("not-a-uuid");
    expect(createdNotifications(tx)).toEqual([
      { app_user_guid: COLLABORATOR.app_user_guid, event_guid: "e3", create_user_id: "test" },
    ]);
    expect(markedEventGuids(tx)).toEqual(["e1", "e2", "e3"]);
  });

  it("notifies each active subscriber of the target once, and not the actor", async () => {
    const { service, tx } = makeService();
    tx.event.findMany.mockResolvedValue([userAddedEvent("e1")]);
    tx.subscription.findMany.mockResolvedValue([
      { app_user_guid: COLLABORATOR.app_user_guid, target_id: INVESTIGATION_GUID },
      { app_user_guid: SUBSCRIBER.app_user_guid, target_id: INVESTIGATION_GUID },
      { app_user_guid: ACTOR.app_user_guid, target_id: INVESTIGATION_GUID },
      { app_user_guid: "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee", target_id: OTHER_INVESTIGATION_GUID },
    ]);
    tx.app_user.findMany.mockResolvedValue([COLLABORATOR, ACTOR]);

    await service.generate();

    expect(tx.subscription.findMany.mock.calls[0][0].where).toEqual(
      expect.objectContaining({ active_ind: true, target_id: { in: [INVESTIGATION_GUID] } }),
    );
    expect(
      createdNotifications(tx)
        .map((notification) => notification.app_user_guid)
        .sort(),
    ).toEqual([COLLABORATOR.app_user_guid, SUBSCRIBER.app_user_guid]);
  });

  it("does not read an actor that is not a user or not a user guid, and still processes the batch", async () => {
    const { service, tx } = makeService();
    tx.event.findMany.mockResolvedValue([
      userAddedEvent("e1", { actor_id: "system" }),
      userAddedEvent("e2", { actor_entity_type_code: "SYSTEM" }),
      userAddedEvent("e3", { actor_id: "01234567-89ab-cdef-0123-456789abcdef" }),
      userAddedEvent("e4"),
    ]);
    tx.app_user.findMany.mockResolvedValue([COLLABORATOR]);

    await service.generate();

    expect(tx.app_user.findMany.mock.calls[0][0].where.OR[1].auth_user_guid.in).toEqual([USER_GUID]);
    expect(createdNotifications(tx)).toHaveLength(4);
    expect(markedEventGuids(tx)).toEqual(["e1", "e2", "e3", "e4"]);
  });

  it("returns 0 and reads no events when another run holds the lock", async () => {
    const { service, tx } = makeService();
    tx.$queryRaw.mockResolvedValue([{ locked: false }]);

    await expect(service.generate()).resolves.toBe(0);
    expect(tx.event.findMany).not.toHaveBeenCalled();
    expect(tx.notification.createMany).not.toHaveBeenCalled();
  });

  it("returns 0 and deletes nothing when there are no events to process", async () => {
    const { service, tx, prisma } = makeService();

    await expect(service.generate()).resolves.toBe(0);
    expect(tx.notification.createMany).not.toHaveBeenCalled();
    expect(prisma.notification.deleteMany).not.toHaveBeenCalled();
  });
});

describe("NotificationService.delete", () => {
  it("deletes notifications older than 30 days that are not saved or are hidden", async () => {
    const { service, prisma } = makeService();
    prisma.notification.deleteMany.mockResolvedValue({ count: 2 });

    const before = Date.now();
    const count = await service.delete();
    const after = Date.now();

    expect(count).toBe(2);
    const { where } = prisma.notification.deleteMany.mock.calls[0][0];
    expect(where.OR).toEqual([{ saved_ind: false }, { hidden_ind: true }]);
    expect(where.create_utc_timestamp.lt).toBeInstanceOf(Date);
    expect(where.create_utc_timestamp.lt.getTime()).toBeGreaterThanOrEqual(before - THIRTY_DAYS);
    expect(where.create_utc_timestamp.lt.getTime()).toBeLessThanOrEqual(after - THIRTY_DAYS);
  });
});

describe("NotificationService.search", () => {
  it("searches the current user's notifications that are not hidden, newest first", async () => {
    const { service, paginationUtility } = makeService();

    await service.search();

    expect(paginationUtility.paginate).toHaveBeenCalledWith(
      { page: 1, pageSize: 25 },
      expect.objectContaining({
        modelName: "notification",
        whereClause: {
          app_user: { auth_user_guid: USER_GUID },
          hidden_ind: false,
          saved_ind: undefined,
          event: { target_entity_type_code: undefined },
        },
        orderByClause: { create_utc_timestamp: "desc" },
      }),
    );
  });

  it.each([true, false])("passes the saved filter %s through", async (savedIndicator) => {
    const { service, paginationUtility } = makeService();

    await service.search(1, 25, { savedIndicator });

    expect(paginationUtility.paginate.mock.calls[0][1].whereClause).toEqual({
      app_user: { auth_user_guid: USER_GUID },
      hidden_ind: false,
      saved_ind: savedIndicator,
      event: { target_entity_type_code: undefined },
    });
  });

  it("searches the notifications of one target entity type", async () => {
    const { service, paginationUtility } = makeService();

    await service.search(1, 25, { targetEntityTypeCode: "COMPLAINT" });

    expect(paginationUtility.paginate.mock.calls[0][1].whereClause.event).toEqual({
      target_entity_type_code: "COMPLAINT",
    });
  });
});

describe("NotificationService.countUnread", () => {
  it("counts the current user's unread notifications that are not hidden", async () => {
    const { service, prisma } = makeService();

    await service.countUnread();

    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: {
        app_user: { auth_user_guid: USER_GUID },
        hidden_ind: false,
        unread_ind: true,
        saved_ind: undefined,
        event: { target_entity_type_code: undefined },
      },
    });
  });

  it("counts the unread notifications of one target entity type that are not saved", async () => {
    const { service, prisma } = makeService();

    await service.countUnread({ savedIndicator: false, targetEntityTypeCode: "COMPLAINT" });

    expect(prisma.notification.count.mock.calls[0][0].where).toMatchObject({
      saved_ind: false,
      event: { target_entity_type_code: "COMPLAINT" },
    });
  });
});

describe("NotificationService.updateViewed", () => {
  it("marks only the current user's listed unread notifications as read", async () => {
    const { service, prisma } = makeService();
    prisma.notification.updateMany.mockResolvedValue({ count: 2 });

    await expect(service.updateViewed(["n1", "n2"])).resolves.toBe(2);

    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: {
        notification_guid: { in: ["n1", "n2"] },
        app_user: { auth_user_guid: USER_GUID },
        unread_ind: true,
      },
      data: expect.objectContaining({ unread_ind: false, update_user_id: "test" }),
    });
  });
});

describe("NotificationService.update", () => {
  it("sets each indicator on only the current user's notification", async () => {
    const { service, prisma } = makeService();

    await service.update({
      notificationGuid: "n1",
      unreadIndicator: true,
      savedIndicator: true,
      hiddenIndicator: false,
    });

    expect(prisma.notification.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { notification_guid: "n1", app_user: { auth_user_guid: USER_GUID } },
        data: expect.objectContaining({
          unread_ind: true,
          saved_ind: true,
          hidden_ind: false,
          update_user_id: "test",
        }),
      }),
    );
  });
});
