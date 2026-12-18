import { NotFoundException } from "@nestjs/common";
import { SubscriptionService } from "./subscription.service";

const INVESTIGATION_GUID = "22222222-2222-2222-2222-222222222222";
const APP_USER_GUID = "33333333-3333-3333-3333-333333333333";
const OTHER_APP_USER_GUID = "44444444-4444-4444-4444-444444444444";
const USER_GUID = "55555555555555555555555555555555";

const makeService = () => {
  const db: any = {
    investigation: {
      findUnique: jest.fn().mockResolvedValue({ investigation_guid: INVESTIGATION_GUID }),
    },
  };
  const investigationPrisma: any = {
    $transaction: jest.fn((cb: (db: any) => Promise<unknown>) => cb(db)),
  };
  const prisma: any = {
    subscription: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      createMany: jest.fn().mockResolvedValue({ count: 0 }),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    app_user: {
      findUnique: jest.fn().mockResolvedValue({ app_user_guid: APP_USER_GUID }),
    },
  };

  const service = new SubscriptionService(
    prisma,
    {
      getIdirUsername: () => "test",
      getUserGuid: () => USER_GUID,
    } as any,
    investigationPrisma,
  );

  return { service, prisma, db };
};

const insertedUsers = (prisma: any) =>
  prisma.subscription.createMany.mock.calls[0][0].data.map((row: any) => row.app_user_guid);

describe("SubscriptionService.create", () => {
  it("creates only for users with no active subscription", async () => {
    const { service, prisma } = makeService();
    prisma.subscription.findMany.mockResolvedValue([{ app_user_guid: APP_USER_GUID }]);

    await service.create("INVESTIGATION", INVESTIGATION_GUID, [APP_USER_GUID, OTHER_APP_USER_GUID]);

    expect(prisma.subscription.createMany).toHaveBeenCalledTimes(1);
    expect(insertedUsers(prisma)).toEqual([OTHER_APP_USER_GUID]);
  });

  it("creates nothing when every user is subscribed", async () => {
    const { service, prisma } = makeService();
    prisma.subscription.findMany.mockResolvedValue([{ app_user_guid: APP_USER_GUID }]);

    await service.create("INVESTIGATION", INVESTIGATION_GUID, [APP_USER_GUID]);

    expect(prisma.subscription.createMany).not.toHaveBeenCalled();
  });

  it("creates once for a user passed twice", async () => {
    const { service, prisma } = makeService();

    await service.create("INVESTIGATION", INVESTIGATION_GUID, [APP_USER_GUID, APP_USER_GUID]);

    expect(insertedUsers(prisma)).toEqual([APP_USER_GUID]);
  });

  it("uses the transaction when one is given", async () => {
    const { service, prisma } = makeService();
    const tx: any = {
      subscription: {
        findMany: jest.fn().mockResolvedValue([]),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    await service.create("INVESTIGATION", INVESTIGATION_GUID, [APP_USER_GUID], tx);

    expect(tx.subscription.createMany).toHaveBeenCalledTimes(1);
    expect(prisma.subscription.findMany).not.toHaveBeenCalled();
    expect(prisma.subscription.createMany).not.toHaveBeenCalled();
  });
});

describe("SubscriptionService.update", () => {
  it("subscribes the current user when the investigation can be opened", async () => {
    const { service, prisma, db } = makeService();

    await expect(service.update("INVESTIGATION", INVESTIGATION_GUID, true)).resolves.toBe(true);

    expect(db.investigation.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { investigation_guid: INVESTIGATION_GUID } }),
    );
    expect(prisma.app_user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { auth_user_guid: USER_GUID } }),
    );
    expect(prisma.subscription.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            app_user_guid: APP_USER_GUID,
            target_entity_type_code: "INVESTIGATION",
            target_id: INVESTIGATION_GUID,
            active_ind: true,
          }),
        ],
      }),
    );
    expect(prisma.subscription.updateMany).not.toHaveBeenCalled();
  });

  it("rejects and writes nothing when the investigation cannot be opened", async () => {
    const { service, prisma, db } = makeService();
    db.investigation.findUnique.mockResolvedValue(null);

    await expect(service.update("INVESTIGATION", INVESTIGATION_GUID, true)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.subscription.createMany).not.toHaveBeenCalled();
    expect(prisma.subscription.updateMany).not.toHaveBeenCalled();
  });

  it("rejects and writes nothing for a target that cannot be subscribed to", async () => {
    const { service, prisma } = makeService();

    await expect(service.update("COMPLAINT", "HPK-24-000001", true)).rejects.toThrow("Cannot subscribe to COMPLAINT.");
    expect(prisma.subscription.createMany).not.toHaveBeenCalled();
    expect(prisma.subscription.updateMany).not.toHaveBeenCalled();
  });

  it("deactivates only the current user's subscription to the target", async () => {
    const { service, prisma } = makeService();

    await expect(service.update("INVESTIGATION", INVESTIGATION_GUID, false)).resolves.toBe(false);

    expect(prisma.subscription.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          target_entity_type_code: "INVESTIGATION",
          target_id: INVESTIGATION_GUID,
          app_user_guid: APP_USER_GUID,
          active_ind: true,
        },
        data: expect.objectContaining({ active_ind: false }),
      }),
    );
    expect(prisma.subscription.createMany).not.toHaveBeenCalled();
  });

  it("rejects when the current user has no app user", async () => {
    const { service, prisma } = makeService();
    prisma.app_user.findUnique.mockResolvedValue(null);

    await expect(service.update("INVESTIGATION", INVESTIGATION_GUID, true)).rejects.toThrow("User not found.");
    expect(prisma.subscription.createMany).not.toHaveBeenCalled();
  });
});

describe("SubscriptionService.isSubscribed", () => {
  it("returns true when the current user has an active subscription", async () => {
    const { service, prisma } = makeService();
    prisma.subscription.findFirst.mockResolvedValue({ subscription_guid: "s1" });

    await expect(service.isSubscribed("INVESTIGATION", INVESTIGATION_GUID)).resolves.toBe(true);
    expect(prisma.subscription.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ active_ind: true, app_user: { auth_user_guid: USER_GUID } }),
      }),
    );
  });

  it("returns false when the current user has no active subscription", async () => {
    const { service } = makeService();

    await expect(service.isSubscribed("INVESTIGATION", INVESTIGATION_GUID)).resolves.toBe(false);
  });
});

describe("SubscriptionService.deactivateIfLostAccess", () => {
  it("deactivates the subscriptions of users outside the agency with no role on the activity", async () => {
    const { service, prisma } = makeService();

    await service.deactivateIfLostAccess("INVSTGTN", INVESTIGATION_GUID, "COS");

    expect(prisma.subscription.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.subscription.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          target_entity_type_code: "INVESTIGATION",
          target_id: INVESTIGATION_GUID,
          active_ind: true,
          app_user: {
            agency_code_ref: { not: "COS" },
            app_user_activity_xref: {
              none: {
                activity_type: "INVSTGTN",
                activity_identifier_ref: INVESTIGATION_GUID,
                active_ind: true,
              },
            },
          },
        },
        data: expect.objectContaining({ active_ind: false }),
      }),
    );
  });
});
