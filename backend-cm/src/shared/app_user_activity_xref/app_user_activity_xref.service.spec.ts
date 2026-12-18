import { AppUserActivityXrefService } from "./app_user_activity_xref.service";

const INVESTIGATION_GUID = "22222222-2222-2222-2222-222222222222";
const APP_USER_GUID = "33333333-3333-3333-3333-333333333333";
const OTHER_APP_USER_GUID = "44444444-4444-4444-4444-444444444444";
const XREF_GUID = "55555555-5555-5555-5555-555555555555";

const makeService = () => {
  const tx: any = {
    app_user_activity_xref: {
      create: jest.fn().mockResolvedValue({}),
      createMany: jest.fn().mockResolvedValue({ count: 0 }),
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
  };
  const prisma: any = {
    $transaction: jest.fn((cb: (tx: any) => Promise<unknown>) => cb(tx)),
    app_user_activity_xref: {
      findFirst: jest.fn().mockResolvedValue({ app_user_activity_xref_guid: XREF_GUID }),
      update: jest.fn().mockResolvedValue({}),
    },
  };
  const subscriptionService: any = { create: jest.fn().mockResolvedValue(undefined) };

  const service = new AppUserActivityXrefService(prisma, { getIdirUsername: () => "test" } as any, subscriptionService);

  return { service, tx, prisma, subscriptionService };
};

describe("AppUserActivityXrefService.addCollaborator", () => {
  it("subscribes the collaborator inside the transaction", async () => {
    const { service, tx, subscriptionService } = makeService();

    await service.addCollaborator("INVSTGTN", INVESTIGATION_GUID, APP_USER_GUID);

    expect(tx.app_user_activity_xref.create).toHaveBeenCalledTimes(1);
    expect(subscriptionService.create).toHaveBeenCalledTimes(1);
    expect(subscriptionService.create).toHaveBeenCalledWith("INVESTIGATION", INVESTIGATION_GUID, [APP_USER_GUID], tx);
  });
});

describe("AppUserActivityXrefService.removeCollaborator", () => {
  it("does not deactivate the collaborator's subscription", async () => {
    const { service, prisma, subscriptionService } = makeService();

    await service.removeCollaborator("INVSTGTN", INVESTIGATION_GUID, XREF_GUID);

    expect(prisma.app_user_activity_xref.update).toHaveBeenCalledTimes(1);
    expect(subscriptionService.create).not.toHaveBeenCalled();
  });
});

describe("AppUserActivityXrefService.assign", () => {
  it("subscribes the users who gained a role once, inside the transaction", async () => {
    const { service, tx, subscriptionService } = makeService();

    await service.assign("INVSTGTN", INVESTIGATION_GUID, [
      { code: "ASSIGNEE", appUserGuid: APP_USER_GUID },
      { code: "SUPERVISOR", appUserGuid: OTHER_APP_USER_GUID },
    ]);

    expect(subscriptionService.create).toHaveBeenCalledTimes(1);
    expect(subscriptionService.create).toHaveBeenCalledWith(
      "INVESTIGATION",
      INVESTIGATION_GUID,
      [APP_USER_GUID, OTHER_APP_USER_GUID],
      tx,
    );
  });

  it("subscribes a user given two roles in one call once", async () => {
    const { service, tx, subscriptionService } = makeService();

    await service.assign("INVSTGTN", INVESTIGATION_GUID, [
      { code: "ASSIGNEE", appUserGuid: APP_USER_GUID },
      { code: "SUPERVISOR", appUserGuid: APP_USER_GUID },
    ]);

    expect(subscriptionService.create).toHaveBeenCalledTimes(1);
    expect(subscriptionService.create).toHaveBeenCalledWith(
      "INVESTIGATION",
      INVESTIGATION_GUID,
      [APP_USER_GUID, APP_USER_GUID],
      tx,
    );
  });

  it("subscribes no one when the assignment is unchanged", async () => {
    const { service, tx, subscriptionService } = makeService();
    tx.app_user_activity_xref.findFirst.mockResolvedValue({
      app_user_activity_xref_guid: XREF_GUID,
      app_user_guid: APP_USER_GUID,
    });

    await service.assign("INVSTGTN", INVESTIGATION_GUID, [{ code: "ASSIGNEE", appUserGuid: APP_USER_GUID }]);

    expect(tx.app_user_activity_xref.create).not.toHaveBeenCalled();
    expect(subscriptionService.create).toHaveBeenCalledWith("INVESTIGATION", INVESTIGATION_GUID, [], tx);
  });

  it("does not deactivate a subscription when a role is taken away", async () => {
    const { service, tx, subscriptionService } = makeService();
    tx.app_user_activity_xref.findFirst.mockResolvedValue({
      app_user_activity_xref_guid: XREF_GUID,
      app_user_guid: APP_USER_GUID,
    });

    await service.assign("INVSTGTN", INVESTIGATION_GUID, [{ code: "ASSIGNEE", appUserGuid: null }]);

    expect(tx.app_user_activity_xref.update).toHaveBeenCalledTimes(1);
    expect(subscriptionService.create).toHaveBeenCalledWith("INVESTIGATION", INVESTIGATION_GUID, [], tx);
  });
});

describe("AppUserActivityXrefService.assignMany", () => {
  it("subscribes the users who gained the role once, inside the transaction", async () => {
    const { service, tx, subscriptionService } = makeService();
    tx.app_user_activity_xref.findMany.mockResolvedValue([
      { app_user_activity_xref_guid: XREF_GUID, app_user_guid: APP_USER_GUID },
    ]);

    await service.assignMany("INVSTGTN", INVESTIGATION_GUID, "ADMINSUPRT", [APP_USER_GUID, OTHER_APP_USER_GUID]);

    expect(subscriptionService.create).toHaveBeenCalledTimes(1);
    expect(subscriptionService.create).toHaveBeenCalledWith(
      "INVESTIGATION",
      INVESTIGATION_GUID,
      [OTHER_APP_USER_GUID],
      tx,
    );
  });

  it("does not deactivate a subscription when the role is taken away", async () => {
    const { service, tx, subscriptionService } = makeService();
    tx.app_user_activity_xref.findMany.mockResolvedValue([
      { app_user_activity_xref_guid: XREF_GUID, app_user_guid: APP_USER_GUID },
    ]);

    await service.assignMany("INVSTGTN", INVESTIGATION_GUID, "ADMINSUPRT", []);

    expect(tx.app_user_activity_xref.updateMany).toHaveBeenCalledTimes(1);
    expect(subscriptionService.create).not.toHaveBeenCalled();
  });
});
