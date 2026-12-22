import { BadRequestException } from "@nestjs/common";
import { ExhibitService } from "./exhibit.service";

const INVESTIGATION_GUID = "11111111-1111-1111-1111-111111111111";
const PARTY_GUID = "22222222-2222-2222-2222-222222222222";
const TASK_GUID = "33333333-3333-3333-3333-333333333333";
const EXHIBIT_GUID = "44444444-4444-4444-4444-444444444444";

const makeService = () => {
  const db: any = {
    task: { findUnique: jest.fn().mockResolvedValue({ task_number: 1, investigation: { name: "INV26-000001" } }) },
    investigation_party: { findFirst: jest.fn().mockResolvedValue({ investigation_party_guid: PARTY_GUID }) },
    exhibit: {
      findFirst: jest.fn().mockResolvedValue(null),
      findUniqueOrThrow: jest.fn().mockResolvedValue({ investigation_guid: INVESTIGATION_GUID }),
      create: jest.fn().mockResolvedValue({ exhibit_guid: EXHIBIT_GUID, task_guid: TASK_GUID }),
      update: jest.fn().mockResolvedValue({ exhibit_guid: EXHIBIT_GUID, task_guid: TASK_GUID }),
    },
  };
  // withRlsTransaction skips setting claims when there is no request in scope
  const prisma: any = {
    $transaction: jest.fn((cb: (db: any) => Promise<unknown>) => cb(db)),
    exhibit: { findUnique: jest.fn().mockResolvedValue({}) },
  };

  const service = new ExhibitService(
    prisma,
    { getIdirUsername: () => "test" } as any,
    { map: jest.fn().mockReturnValue({}) } as any,
    {} as any,
    { updateTaskTimestamp: jest.fn().mockResolvedValue(undefined) } as any,
  );
  jest.spyOn((service as any).logger, "error").mockImplementation(() => undefined);

  return { service, db };
};

const input = (overrides = {}) => ({
  exhibitGuid: EXHIBIT_GUID,
  taskGuid: TASK_GUID,
  investigationGuid: INVESTIGATION_GUID,
  propertyType: "S",
  seizedFromPartyGuid: PARTY_GUID,
  ...overrides,
});

describe("ExhibitService seized from party", () => {
  it.each(["create", "update"] as const)("%s links a seized exhibit to the party", async (operation) => {
    const { service, db } = makeService();

    await service[operation](input());

    expect(db.exhibit[operation]).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ investigation_party_guid: PARTY_GUID }) }),
    );
  });

  it.each(["create", "update"] as const)("%s rejects a seized exhibit without a party", async (operation) => {
    const { service, db } = makeService();

    await expect(service[operation](input({ seizedFromPartyGuid: undefined }))).rejects.toThrow(BadRequestException);
    expect(db.exhibit[operation]).not.toHaveBeenCalled();
  });

  it.each(["create", "update"] as const)("%s rejects a party from another investigation", async (operation) => {
    const { service, db } = makeService();
    db.investigation_party.findFirst.mockResolvedValue(null);

    await expect(service[operation](input())).rejects.toThrow(BadRequestException);
    expect(db.investigation_party.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { investigation_party_guid: PARTY_GUID, investigation_guid: INVESTIGATION_GUID, active_ind: true },
      }),
    );
    expect(db.exhibit[operation]).not.toHaveBeenCalled();
  });

  it("checks an updated exhibit against its stored investigation, not the submitted one", async () => {
    const { service, db } = makeService();

    await service.update(input({ investigationGuid: "another-investigation" }));

    expect(db.investigation_party.findFirst.mock.calls[0][0].where.investigation_guid).toBe(INVESTIGATION_GUID);
  });

  it("clears the party and the legacy details when the exhibit becomes found property", async () => {
    const { service, db } = makeService();

    await service.update(input({ propertyType: "F" }));

    expect(db.exhibit.update.mock.calls[0][0].data).toMatchObject({
      investigation_party_guid: null,
      seized_from_first_name: null,
      seized_from_phone_number: null,
    });
  });

  it("keeps the legacy details when a party is linked to an older seized exhibit", async () => {
    const { service, db } = makeService();

    await service.update(input());

    expect(db.exhibit.update.mock.calls[0][0].data).not.toHaveProperty("seized_from_last_name");
  });
});
