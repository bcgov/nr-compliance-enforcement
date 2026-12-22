import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import {
  CreateInvestigationPartyInput,
  InvestigationParty,
  UpdateInvestigationPartyInput,
} from "../investigation_party/dto/investigation_party";
import { Investigation } from "../../investigation/investigation/dto/investigation";
import { investigation_party } from "../../../prisma/investigation/generated/investigation_party";
import { InvestigationPrismaService } from "../../prisma/investigation/prisma.investigation.service";
import { UserService } from "../../common/user.service";
import { InvestigationService } from "../investigation/investigation.service";
import { InjectMapper } from "@automapper/nestjs";
import { Mapper } from "@automapper/core";
import {
  CreateInvestigationPersonInput,
  InvestigationPerson,
  UpdateInvestigationPersonInput,
} from "../investigation_person/dto/investigation_person";
import {
  CreateInvestigationBusinessInput,
  InvestigationBusiness,
  UpdateInvestigationBusinessInput,
} from "../investigation_business/dto/investigation_business";
import { InvestigationAlias, UpdateInvestigationAliasInput } from "../investigation_alias/dto/investigation_alias";
import {
  InvestigationPartyExternalId,
  UpdateInvestigationPartyExternalIdInput,
} from "../investigation_party_external_id/dto/investigation_party_external_id";
import {
  InvestigationBusinessIdentifier,
  UpdateInvestigationBusinessIdentifierInput,
} from "../investigation_business_identifier/dto/investigation_business_identifier";
import {
  InvestigationContactMethod,
  UpdateInvestigationContactMethodInput,
} from "../investigation_contact_method/dto/investigation_contact_method";
import {
  CreateInvestigationAddressInput,
  InvestigationAddress,
} from "../investigation_address/dto/investigation_address";
import { CreateInvestigationAttachmentReferenceInput } from "../investigation_attachment_reference/dto/investigation_attachment_reference";
import { withRlsTransaction } from "src/pg-session-extension/with-rls-transaction";
import {
  InvestigationPersonFacialHairStyleCodeRef,
  InvestigationPersonFacialHairStyleCodeRefInput,
} from "../investigation_person_facial_hair_style_code_ref/dto/InvestigationPersonFacialHairStyleCodeRef";
import {
  CreateInvestigationBusinessContactInput,
  InvestigationBusinessPersonXref,
  UpdateInvestigationBusinessContactInput,
} from "../investigation_business_person_xref/dto/investigation_business_person_xref";
import { InvestigationBusinessPersonAddressXref } from "../investigation_business_person_address_xref/dto/investigation_business_person_address_xref";
import { SharedPrismaService } from "src/prisma/shared/prisma.shared.service";
import { PARTY_TYPES } from "src/common/party";
import { randomUUID } from "node:crypto";
import { PartyService, PreparedPartyIdentifiers } from "../../shared/party/party.service";
import { ImageUpdate, Party, PartyCreateInput } from "../../shared/party/dto/party";
import {
  mapInvestigationPartyToPartyUpdateInput,
  mapInvestigationPartyToPartyCreateInput,
  resolveSharedReferences,
} from "./investigation-party-to-party.mapper";
import {
  mapPartyToInvestigationPartyCreateInput,
  mapPartyToInvestigationPartyUpdateInput,
} from "./party-to-investigation-party.mapper";
import { buildPartyUniqueFieldCheck } from "../../shared/party/party-uniqueness";

const BUSINESS_PERSON_XREF_CONTACT_CODE = "CONT";
const INVESTIGATION_CASE_ACTIVITY_TYPE = "INVSTGTN";

// Everything mapInvestigationPartyToPartyCreateInput/_hasMinimumInfo need off a single investigation_party
// row, mirroring the per-party include InvestigationService.findOne uses for the aggregate. Kept as its
// own query (rather than reusing findOne) so a caller's own transaction client can run it and see that
// transaction's own uncommitted writes.
const PARTY_DETAIL_INCLUDE = {
  investigation_contact_method: { where: { active_ind: true } },
  investigation_alias: { where: { active_ind: true } },
  investigation_party_external_id: { where: { active_ind: true } },
  investigation_attachment_reference: { where: { active_ind: true } },
  investigation_address: {
    include: { investigation_contact_method: true },
    where: { active_ind: true },
  },
  investigation_person: {
    include: {
      investigation_person_facial_hair_style_code_ref: { where: { active_ind: true } },
    },
    where: { active_ind: true },
  },
  investigation_business: {
    where: { active_ind: true },
    include: {
      investigation_business_person_xref: {
        include: {
          investigation_business_person_address_xref: {
            where: { active_ind: true },
            include: { investigation_address: true },
          },
          investigation_person: {
            include: {
              investigation_person_facial_hair_style_code_ref: { where: { active_ind: true } },
              investigation_party: {
                include: { investigation_contact_method: { where: { active_ind: true } } },
              },
            },
          },
        },
        where: { active_ind: true },
      },
      investigation_business_identifier: { where: { active_ind: true } },
    },
  },
};

// A shared party that has been described and had its guids settled, but not yet written
export interface PreparedSharedParty {
  input: PartyCreateInput;
  identifiers: PreparedPartyIdentifiers;
}

type NamedPartyInput = {
  firstName?: string | null;
  lastName?: string | null;
  name?: string | null;
};

@Injectable()
export class InvestigationPartyService {
  constructor(
    private readonly prisma: InvestigationPrismaService,
    private readonly sharedPrisma: SharedPrismaService,
    @InjectMapper() private readonly mapper: Mapper,
    private readonly user: UserService,
    private readonly investigationService: InvestigationService,
    private readonly partyService: PartyService,
  ) {}

  private readonly logger = new Logger(InvestigationPartyService.name);

  /**
   * Blocks a role change when the party is associated with any active contravention.
   * Changing the role would otherwise orphan the party's contravention associations.
   */
  private async _assertRoleChangeAllowed(partyIdentifier: string, currentRole: string, newRole: string): Promise<void> {
    if (currentRole === newRole) {
      return;
    }

    const contraventionCount = await this.prisma.contravention_party_xref.count({
      where: {
        investigation_party_guid: partyIdentifier,
        active_ind: true,
        contravention: { active_ind: true },
      },
    });

    if (contraventionCount > 0) {
      throw new BadRequestException(
        "This party's role cannot be changed while they are associated with a contravention. Remove the party from all contraventions before changing their role.",
      );
    }
  }

  // Once an organization is published, its legal name and a complete address can be updated but not removed.
  private _canBusinessBeUpdated(existingParty: InvestigationParty, input: UpdateInvestigationPartyInput): void {
    if (!existingParty.partyReference || !existingParty.business || !input.business) {
      return;
    }

    if (!input.business.name?.trim()) {
      throw new BadRequestException("A legal name is required for a published organization.");
    }

    if (!(input.addresses ?? []).some((address) => this._hasCompleteAddress(address))) {
      throw new BadRequestException("A complete address is required for a published organization.");
    }
  }

  private _validateBusinessInput(business: { name?: string; addresses?: CreateInvestigationAddressInput[] }): void {
    for (const address of business.addresses ?? []) {
      if (!address.addressName?.trim()) {
        throw new Error("Address name is required.");
      }
    }
  }

  private _sortAddressesPrimaryLast<T extends { isPrimary?: boolean }>(addresses: T[]): T[] {
    const nonPrimary = addresses.filter((a) => !a.isPrimary);
    const primary = addresses.filter((a) => a.isPrimary);
    return [...nonPrimary, ...primary];
  }

  private _normalizeExternalIdValue(value?: string): string {
    return value?.trim().toUpperCase() ?? "";
  }

  private _validateExternalIdInput(
    externalIds?: { externalIdCode?: string | null; externalIdValue?: string | null }[],
  ): void {
    const seenCodes = new Set<string>();

    for (const externalId of externalIds ?? []) {
      const code = externalId.externalIdCode?.trim();

      if (!code) {
        throw new Error("External ID type is required.");
      }

      if (!externalId.externalIdValue?.trim()) {
        throw new Error("External ID value is required.");
      }

      // A party may hold only one active identifier of each type
      if (seenCodes.has(code)) {
        throw new Error("Only one external ID of each type can be recorded for a party.");
      }

      seenCodes.add(code);
    }
  }

  private ensurePartyNotAlreadyOnInvestigation(
    investigation: Investigation,
    input: CreateInvestigationPartyInput,
  ): void {
    const partyAlreadyExists = investigation.parties.some(
      (p) => p.isActive && p.partyReference && p.partyReference === input.partyReference,
    );

    if (partyAlreadyExists) {
      throw new Error("Record already exists on Investigation.");
    }
  }

  async create(investigationGuid: string, inputs: CreateInvestigationPartyInput[]): Promise<InvestigationParty[]> {
    const createdPartyGuids: string[] = [];
    const addedParties: { partyReference: string; partyAssociationRole?: string | null }[] = [];

    for (const input of inputs) {
      if (!input.person && !input.business) {
        throw new Error("Each party input must include either a person or a business.");
      }

      if (input.business) {
        this._validateBusinessInput(input.business);
      }

      this._validateExternalIdInput(input.externalIds);

      await this.partyService.validateUniquePartyFields(buildPartyUniqueFieldCheck(input), input.partyReference);
    }

    const investigation = await this.investigationService.findOne(investigationGuid);

    await withRlsTransaction(this.prisma, async (db) => {
      for (const input of inputs) {
        const investigationPartyGuid = await this._createSingleParty(db, input, investigation, investigationGuid);
        createdPartyGuids.push(investigationPartyGuid);
      }

      for (const [index, createdPartyGuid] of createdPartyGuids.entries()) {
        const input = inputs[index];
        const publishedPartyReference = await this.publishIfEligible(db, createdPartyGuid, investigation); //NOSONAR - sequential loop by design: queries share a single transaction client
        const partyReference = input.partyReference ?? publishedPartyReference;

        if (partyReference) {
          addedParties.push({ partyReference, partyAssociationRole: input.partyAssociationRole });
        }
      }
    });

    await Promise.all(
      addedParties.map((added) =>
        this._publishAddedToInvestigation(added.partyReference, added.partyAssociationRole, investigation),
      ),
    );
    await this.investigationService.updateInvestigationTimestamp(investigationGuid);

    const refreshedInvestigation = await this.investigationService.findOne(investigationGuid);
    return refreshedInvestigation.parties.filter((party) => createdPartyGuids.includes(party.partyIdentifier));
  }

  private async _createSingleParty(
    db: any,
    input: CreateInvestigationPartyInput,
    investigation: Investigation,
    investigationGuid: string,
  ): Promise<string> {
    try {
      this.ensurePartyNotAlreadyOnInvestigation(investigation, input);

      const sharedParty = input.partyReference
        ? await this.sharedPrisma.party.findUnique({
            where: { party_guid: input.partyReference },
            select: { update_utc_timestamp: true },
          })
        : null;

      const investigationParty = await db.investigation_party.create({
        data: {
          party_guid_ref: input.partyReference,
          party_update_utc_timestamp_ref: sharedParty?.update_utc_timestamp ?? null,
          party_type_code_ref: input.partyTypeCode,
          investigation_guid: investigationGuid,
          create_user_id: this.user.getIdirUsername(),
          create_utc_timestamp: new Date(),
          party_association_role_ref: input.partyAssociationRole,
          ...(input.contactMethods?.length
            ? {
                investigation_contact_method: {
                  create: input.contactMethods.map((c) => this._contactMethodCreateData(c)),
                },
              }
            : {}),
          ...(input.aliases?.length
            ? {
                investigation_alias: {
                  create: input.aliases.map((a) => ({
                    name: a.name,
                    alias_guid_ref: a.aliasReference ?? null,
                    create_user_id: this.user.getIdirUsername(),
                    create_utc_timestamp: new Date(),
                  })),
                },
              }
            : {}),
          ...(input.externalIds?.length
            ? {
                investigation_party_external_id: {
                  create: input.externalIds.map((eid) => ({
                    party_external_id_code_ref: eid.externalIdCode,
                    external_id_value: this._normalizeExternalIdValue(eid.externalIdValue),
                    party_external_id_guid_ref: eid.partyExternalIdReference ?? null,
                    create_user_id: this.user.getIdirUsername(),
                    create_utc_timestamp: new Date(),
                  })),
                },
              }
            : {}),
          ...(input.attachmentReferences?.length
            ? {
                investigation_attachment_reference: {
                  create: input.attachmentReferences.map((ar) => ({
                    object_guid_ref: ar.objectId,
                    s3_version_ref: ar.version,
                    filename_text: ar.fileName,
                    coms_created_date: ar.createdAt,
                    thumb_object_guid_ref: ar.thumbObjectId,
                    thumb_s3_version_ref: ar.thumbVersion,
                    active_ind: true,
                    create_user_id: this.user.getIdirUsername(),
                    create_utc_timestamp: new Date(),
                  })),
                },
              }
            : {}),
        },
      });

      await this._createAddresses(db, investigationParty.investigation_party_guid, input.addresses ?? []);

      if (input.business) {
        await this.createBusiness(db, investigationParty.investigation_party_guid, input.business, investigationGuid);

        if (!this._hasName(input.business)) {
          await this._assignPlaceholder(
            db,
            investigationGuid,
            investigationParty.investigation_party_guid,
            input.partyAssociationRole,
          );
        }
      }

      if (input.person) {
        await this.createPerson(db, investigationParty.investigation_party_guid, input.person);

        if (!this._hasName(input.person)) {
          await this._assignPlaceholder(
            db,
            investigationGuid,
            investigationParty.investigation_party_guid,
            input.partyAssociationRole,
          );
        }
      }

      return investigationParty.investigation_party_guid;
    } catch (error) {
      this.logger.error("Error creating investigation party:", error);
      throw error;
    }
  }

  private _buildPersonFieldData(input: CreateInvestigationPersonInput | UpdateInvestigationPersonInput) {
    return {
      first_name: input.firstName,
      middle_names: input.middleNames,
      last_name: input.lastName,
      date_of_birth: input.dateOfBirth,
      approximate_age_code_ref: this._resolveApproximateAgeCode(input.dateOfBirth, input.approximateAgeCode),
      drivers_license_number: input.driversLicenseNumber,
      drivers_license_class: input.driversLicenseClass,
      drivers_license_country_code_ref: input.driversLicenseCountryCode,
      drivers_license_country_subdivision_code_ref: input.driversLicenseCountrySubdivisionCode,
      gender_code_ref: input.genderCode,
      sex_code_ref: input.sexCode,
      height_cm: input.heightInCm,
      weight_kg: input.weightInKg,
      complexion_code_ref: input.complexionCode,
      build_code_ref: input.buildCode,
      hair_colour_code_ref: input.hairColourCode,
      hair_length_code_ref: input.hairLengthCode,
      hair_colour_other: input.hairColourOther,
      eye_colour_code_ref: input.eyeColourCode,
      eye_colour_other: input.eyeColourOther,
      facial_hair_ind: input.facialHairIndicator,
      additional_hair_descriptors: input.additionalHairDescriptors,
      tattoo_ind: input.tattooIndicator,
      tattoo_description: input.tattooDescription,
      additional_descriptors: input.additionalDescriptors,
      comments: input.comments,
      safety_concern_ind: input.safetyConcernIndicator,
      safety_concern_reason: input.safetyConcernReason,
    };
  }

  private async createPerson(tx: any, investigationPartyGuid: string, input: CreateInvestigationPersonInput) {
    return await tx.investigation_person.create({
      data: {
        person_guid_ref: input.personReference,
        investigation_party_guid: investigationPartyGuid,
        ...this._buildPersonFieldData(input),
        ...(input.facialHairStyleCodes?.length
          ? {
              investigation_person_facial_hair_style_code_ref: {
                create: input.facialHairStyleCodes.map((fhs) => ({
                  facial_hair_style_code_ref: fhs.facialHairStyleCode,
                  person_facial_hair_style_code_guid_ref: fhs.personFacialHairStyleCodeReference,
                  create_user_id: this.user.getIdirUsername(),
                  create_utc_timestamp: new Date(),
                })),
              },
            }
          : {}),
        additional_hair_descriptors: input.additionalHairDescriptors,
        tattoo_ind: input.tattooIndicator,
        tattoo_description: input.tattooDescription,
        additional_descriptors: input.additionalDescriptors,
        comments: input.comments,
        safety_concern_ind: input.safetyConcernIndicator,
        safety_concern_reason: input.safetyConcernReason,
        create_user_id: this.user.getIdirUsername(),
        create_utc_timestamp: new Date(),
      },
    });
  }

  // if Date of birth is provided discard the approximate age code
  private _resolveApproximateAgeCode(
    dateOfBirth?: Date | null,
    approximateAgeCode?: string | null,
  ): string | null | undefined {
    return dateOfBirth ? null : approximateAgeCode;
  }

  private async createBusiness(
    tx: any,
    investigationPartyGuid: string,
    input: CreateInvestigationBusinessInput,
    investigationGuid: string,
  ) {
    const investigationBusiness = await tx.investigation_business.create({
      data: {
        business_guid_ref: input.businessReference,
        investigation_party_guid: investigationPartyGuid,
        name: input.name?.trim() || null,
        safety_concern_ind: input.safetyConcernIndicator,
        safety_concern_reason: input.safetyConcernReason,
        create_user_id: this.user.getIdirUsername(),
        create_utc_timestamp: new Date(),
      },
    });

    if (input.businessIdentifiers?.length) {
      await tx.investigation_business_identifier.createMany({
        data: input.businessIdentifiers.map((bi) => ({
          investigation_business_guid: investigationBusiness.investigation_business_guid,
          business_identifier_code_ref: bi.identifierCode,
          identifier_value: bi.identifierValue,
          business_identifier_guid_ref: bi.businessIdentifierReference ?? null,
          create_user_id: this.user.getIdirUsername(),
          create_utc_timestamp: new Date(),
        })),
      });
    }

    for (const contact of input.contactPeople ?? []) {
      await this._createBusinessContact(
        tx,
        investigationBusiness.investigation_business_guid,
        contact,
        investigationGuid,
      );
    }
  }

  private _contactMethodCreateData(cm: {
    typeCode: string;
    value: string;
    isPrimary?: boolean;
    contactMethodReference?: string;
  }) {
    return {
      contact_method_type_code_ref: cm.typeCode,
      contact_value: cm.value,
      is_primary: cm.isPrimary ?? false,
      active_ind: true,
      contact_method_guid_ref: cm.contactMethodReference ?? null,
      create_user_id: this.user.getIdirUsername(),
      create_utc_timestamp: new Date(),
    };
  }

  // run after the party update so there's no collision with the identifiers it deactivates
  private async _createExternalIds(
    tx: any,
    investigationPartyGuid: string,
    externalIds: UpdateInvestigationPartyExternalIdInput[],
  ) {
    if (!externalIds.length) return;

    await tx.investigation_party_external_id.createMany({
      data: externalIds.map((eid) => ({
        investigation_party_guid: investigationPartyGuid,
        party_external_id_code_ref: eid.externalIdCode,
        external_id_value: this._normalizeExternalIdValue(eid.externalIdValue),
        party_external_id_guid_ref: eid.partyExternalIdReference ?? null,
        active_ind: true,
        create_user_id: this.user.getIdirUsername(),
        create_utc_timestamp: new Date(),
      })),
    });
  }

  // run after the party update so there's no collision with the existing contact methods
  private async _createContactMethods(
    tx: any,
    owner: { investigation_party_guid?: string; investigation_address_guid?: string },
    contactMethods: UpdateInvestigationContactMethodInput[],
  ) {
    const toCreate = contactMethods.filter((cm) => !cm.contactMethodGuid);
    if (!toCreate.length) return;

    await tx.investigation_contact_method.createMany({
      data: toCreate.map((cm) => ({ ...owner, ...this._contactMethodCreateData(cm) })),
    });
  }

  private async _createAddresses(
    tx: any,
    investigationPartyGuid: string,
    addresses: CreateInvestigationAddressInput[],
  ) {
    for (const a of this._sortAddressesPrimaryLast(addresses)) {
      await tx.investigation_address.create({
        data: {
          ...(a.addressGuid ? { investigation_address_guid: a.addressGuid } : {}),
          investigation_party_guid: investigationPartyGuid,
          address_name: a.addressName.trim(),
          address: a.address?.trim() || null,
          city: a.city?.trim() || null,
          country_subdivision_code_ref: a.province?.trim() || null,
          postal_code: a.postalCode?.trim() || null,
          country_code_ref: a.country?.trim() || null,
          is_primary: a.isPrimary ?? false,
          display_in_investigation_ind: a.displayInInvestigation ?? true,
          address_guid_ref: a.addressReference ?? null,
          create_user_id: this.user.getIdirUsername(),
          create_utc_timestamp: new Date(),
          ...(a.contactMethods?.length
            ? {
                investigation_contact_method: {
                  create: a.contactMethods.map((cm) => this._contactMethodCreateData(cm)),
                },
              }
            : {}),
        },
      });
    }
  }

  private async _createBusinessContact(
    tx: any,
    investigationBusinessGuid: string,
    contact: CreateInvestigationBusinessContactInput,
    investigationGuid: string,
  ) {
    const contactParty = await tx.investigation_party.create({
      data: {
        party_type_code_ref: PARTY_TYPES.Contact,
        investigation_guid: investigationGuid,
        create_user_id: this.user.getIdirUsername(),
        create_utc_timestamp: new Date(),
        ...(contact.contactMethods?.length
          ? {
              investigation_contact_method: {
                create: contact.contactMethods.map((cm) => this._contactMethodCreateData(cm)),
              },
            }
          : {}),
      },
    });

    const contactPerson = await this.createPerson(tx, contactParty.investigation_party_guid, contact.person);

    const xref = await tx.investigation_business_person_xref.create({
      data: {
        investigation_business_guid: investigationBusinessGuid,
        investigation_person_guid: contactPerson.investigation_person_guid,
        business_person_xref_code_ref: BUSINESS_PERSON_XREF_CONTACT_CODE,
        display_in_investigation_ind: contact.displayInInvestigation ?? true,
        title_role: contact.title ?? null,
        is_primary: contact.isPrimary ?? false,
        business_person_xref_guid_ref: contact.businessPersonXrefReference ?? null,
        create_user_id: this.user.getIdirUsername(),
        create_utc_timestamp: new Date(),
      },
    });

    await this._createOfficeLinks(tx, xref.investigation_business_person_xref_guid, contact.officeAddressGuids ?? []);
  }

  private async _createOfficeLinks(tx: any, xrefGuid: string, officeAddressGuids: string[]) {
    const uniqueAddressGuids = [...new Set(officeAddressGuids)];
    if (!uniqueAddressGuids.length) return;

    await tx.investigation_business_person_address_xref.createMany({
      data: uniqueAddressGuids.map((addressGuid) => ({
        investigation_business_person_xref_guid: xrefGuid,
        investigation_address_guid: addressGuid,
        create_user_id: this.user.getIdirUsername(),
        create_utc_timestamp: new Date(),
      })),
    });
  }

  private _hasName(party: NamedPartyInput): boolean {
    return !!(party.firstName?.trim() || party.lastName?.trim() || party.name?.trim());
  }

  private async _getRoleLabel(partyAssociationRole?: string | null): Promise<string> {
    if (!partyAssociationRole) return "Party";

    const roleCode = await this.sharedPrisma.party_association_role_code.findFirst({
      where: {
        party_association_role_code: partyAssociationRole,
        case_activity_type_code: INVESTIGATION_CASE_ACTIVITY_TYPE,
      },
      select: { short_description: true },
    });

    return roleCode?.short_description ?? partyAssociationRole;
  }

  // Global parties get an added entry; newly published parties are covered by their CREATED entry
  // Call after the transaction commits so a rollback never leaves an entry for a party that isn't on the investigation
  private async _publishAddedToInvestigation(
    partyReference: string,
    partyAssociationRole: string | null | undefined,
    investigation: Investigation,
  ): Promise<void> {
    const roleLabel = await this._getRoleLabel(partyAssociationRole);
    this.partyService.publishActivityAssociationEvent(partyReference, "ADDED", investigation.name, roleLabel);
  }

  private async _publishRemovedFromInvestigation(
    partyReference: string,
    partyAssociationRole: string | null | undefined,
    investigation: Investigation,
  ): Promise<void> {
    const roleLabel = await this._getRoleLabel(partyAssociationRole);
    this.partyService.publishActivityAssociationEvent(partyReference, "REMOVED", investigation.name, roleLabel);
  }

  private async _publishRoleChanged(
    partyReference: string,
    oldRole: string | null | undefined,
    newRole: string,
    investigation: Investigation,
  ): Promise<void> {
    if (oldRole === newRole) return;

    const oldRoleLabel = await this._getRoleLabel(oldRole);
    const newRoleLabel = await this._getRoleLabel(newRole);
    this.partyService.publishRoleChangeEvent(partyReference, investigation.name, oldRoleLabel, newRoleLabel);
  }

  // Mirrors what a party save does for image changes: records history on the shared party and bumps its timestamp so
  // other investigations are prompted to pull in the change. A party that isn't published yet has nowhere to record it.
  async recordImageChanges(
    investigationGuid: string,
    partyIdentifier: string,
    images: ImageUpdate[],
  ): Promise<boolean> {
    const investigation = await this.investigationService.findOne(investigationGuid);
    const party = investigation.parties.find((p) => p.partyIdentifier === partyIdentifier && p.isActive);

    if (!party) {
      throw new Error("Party not found on this investigation.");
    }

    if (!party.partyReference) {
      return true;
    }

    const sharedPartyUpdatedAt = await this.partyService.touch(party.partyReference);

    // only a party that was already up to date takes the new timestamp, otherwise it would hide changes it hasn't pulled in
    if (party.isUpToDate !== false) {
      await withRlsTransaction(this.prisma, async (db) => {
        await this.stampSharedPartyUpdate(db, partyIdentifier, sharedPartyUpdatedAt);
      });
    }

    this.partyService.publishImageEvents(party.partyReference, images, `on investigation ${investigation.name}`);

    return true;
  }

  // assigns placeholder names on a per investigation basis
  private async _assignPlaceholder(
    tx: any,
    investigationGuid: string,
    investigationPartyGuid: string,
    partyAssociationRole?: string | null,
  ) {
    const roleLabel = await this._getRoleLabel(partyAssociationRole);
    const role = partyAssociationRole ?? "";

    // serialize placeholder number assignment
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${investigationGuid} || ':' || ${role}))`;

    const rows: Array<{ next: number }> = await tx.$queryRaw`
      SELECT (COALESCE(MAX(placeholder_number), 0) + 1)::int AS next
      FROM investigation.investigation_party
      WHERE investigation_guid = ${investigationGuid}::uuid
        AND party_association_role_ref IS NOT DISTINCT FROM ${partyAssociationRole}
        AND investigation_party_guid <> ${investigationPartyGuid}::uuid
    `;
    const next = rows[0]?.next ?? 1;

    await tx.investigation_party.update({
      where: { investigation_party_guid: investigationPartyGuid },
      data: {
        placeholder_name: roleLabel,
        placeholder_number: next,
        update_user_id: this.user.getIdirUsername(),
        update_utc_timestamp: new Date(),
      },
    });
  }

  /**
   * Blocks removal when the party is associated with any active contravention or exhibit.
   * Checked to prevent orphan records.
   */
  private async _assertRemovalAllowed(partyIdentifier: string): Promise<void> {
    const contraventionCount = await this.prisma.contravention_party_xref.count({
      where: {
        investigation_party_guid: partyIdentifier,
        active_ind: true,
        contravention: { active_ind: true },
      },
    });

    if (contraventionCount > 0) {
      throw new BadRequestException(
        "This party cannot be removed while they are associated with a contravention. Remove the party from all contraventions before removing them from the investigation.",
      );
    }

    const exhibitCount = await this.prisma.exhibit.count({
      where: { investigation_party_guid: partyIdentifier, active_ind: true },
    });

    if (exhibitCount > 0) {
      throw new BadRequestException(
        "This party cannot be removed while they are associated with an exhibit. Change the party on all exhibits before removing them from the investigation.",
      );
    }
  }

  async remove(investigationGuid: string, partyIdentifier: string): Promise<Investigation> {
    await this._assertRemovalAllowed(partyIdentifier);

    const removedParty = await withRlsTransaction(this.prisma, async (db) => {
      try {
        const investigationParty = await db.investigation_party.findFirst({
          where: {
            investigation_party_guid: partyIdentifier,
            investigation_guid: investigationGuid,
          },
        });

        if (!investigationParty) {
          throw new Error("Party not found for this investigation.");
        }

        await db.investigation_party.update({
          where: {
            investigation_party_guid: partyIdentifier,
          },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });
        return investigationParty;
      } catch (error) {
        this.logger.error("Error removing investigation party:", error);
        throw error;
      }
    });

    // run after shared schema commit so counts are current
    if (removedParty.party_guid_ref) {
      await this.partyService.deactivateIfUnlinked(removedParty.party_guid_ref);
    }

    await this.investigationService.updateInvestigationTimestamp(investigationGuid);

    const investigation = await this.investigationService.findOne(investigationGuid);

    if (removedParty.party_guid_ref) {
      await this._publishRemovedFromInvestigation(
        removedParty.party_guid_ref,
        removedParty.party_association_role_ref,
        investigation,
      );
    }

    return investigation;
  }

  async replace(
    investigationGuid: string,
    partyIdentifier: string,
    input: CreateInvestigationPartyInput,
  ): Promise<InvestigationParty> {
    if (!input.person && !input.business) {
      throw new Error("Party input must include either a person or a business.");
    }

    if (input.business) {
      this._validateBusinessInput(input.business);
    }

    this._validateExternalIdInput(input.externalIds);

    await this.partyService.validateUniquePartyFields(buildPartyUniqueFieldCheck(input), input.partyReference);

    const investigation = await this.investigationService.findOne(investigationGuid);
    const existingParty = investigation.parties.some((p) => p.partyIdentifier === partyIdentifier && p.isActive);

    if (!existingParty) {
      throw new Error("Party not found on this investigation.");
    }

    let newPartyGuid: string;

    await withRlsTransaction(this.prisma, async (db) => {
      try {
        newPartyGuid = await this._createSingleParty(db, input, investigation, investigationGuid);

        // update contraventions to the replacement party
        await db.contravention_party_xref.updateMany({
          where: { investigation_party_guid: partyIdentifier, active_ind: true },
          data: {
            investigation_party_guid: newPartyGuid,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });

        await db.exhibit.updateMany({
          where: { investigation_party_guid: partyIdentifier, active_ind: true },
          data: {
            investigation_party_guid: newPartyGuid,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });

        await db.investigation_party.update({
          where: { investigation_party_guid: partyIdentifier },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });
      } catch (error) {
        this.logger.error("Error replacing investigation party:", error);
        throw error;
      }
    });

    if (input.partyReference) {
      await this._publishAddedToInvestigation(input.partyReference, input.partyAssociationRole, investigation);
    }

    await this.investigationService.updateInvestigationTimestamp(investigationGuid);

    const refreshedInvestigation = await this.investigationService.findOne(investigationGuid);
    return refreshedInvestigation.parties.find((party) => party.partyIdentifier === newPartyGuid);
  }

  /**
   * Loads a single investigation_party row (with everything the shared-party mapping needs) through
   * the given Prisma client, so a caller running inside its own transaction sees that transaction's
   * own uncommitted writes rather than racing a separate connection against them.
   */
  private async _loadInvestigationParty(db: any, partyIdentifier: string): Promise<InvestigationParty | null> {
    const row = await db.investigation_party.findUnique({
      where: { investigation_party_guid: partyIdentifier },
      include: PARTY_DETAIL_INCLUDE,
    });

    if (!row) {
      return null;
    }

    return this.mapper.map(row, "investigation_party", "InvestigationParty");
  }

  // Prepare a shared party with random guids
  async prepareSharedParty(db: any, partyIdentifier: string): Promise<PreparedSharedParty | null> {
    const investigationParty = await db.investigation_party.findUnique({
      where: { investigation_party_guid: partyIdentifier },
      select: { party_guid_ref: true },
    });

    if (!investigationParty) {
      throw new Error("Party not found.");
    }

    if (investigationParty.party_guid_ref && (await this._sharedPartyExists(investigationParty.party_guid_ref))) {
      return null;
    }

    const party = await this._loadInvestigationParty(db, partyIdentifier);

    if (!party?.isActive) {
      throw new Error("Party not found on this investigation.");
    }

    const isBusiness = party.partyTypeCode === PARTY_TYPES.Organization;
    const { input, childGuids } = mapInvestigationPartyToPartyCreateInput(party);

    return {
      input,
      identifiers: {
        partyGuid: investigationParty.party_guid_ref ?? randomUUID(),
        ...(isBusiness
          ? { businessGuid: party.business?.businessReference ?? randomUUID() }
          : { personGuid: party.person?.personReference ?? randomUUID() }),
        ...childGuids,
      },
    };
  }

  private async _sharedPartyExists(partyGuid: string): Promise<boolean> {
    const sharedParty = await this.sharedPrisma.party.findUnique({
      where: { party_guid: partyGuid },
      select: { party_guid: true },
    });

    return !!sharedParty;
  }

  /**
   * Points the investigation party's rows at the shared party described by a prepared publication.
   * Takes the transaction handle from the caller so these updates commit or roll back with the rest
   * of the caller's investigation-schema work.
   */
  async linkToSharedParty(db: any, partyIdentifier: string, prepared: PreparedSharedParty): Promise<void> {
    await db.investigation_party.update({
      where: { investigation_party_guid: partyIdentifier },
      data: {
        party_guid_ref: prepared.identifiers.partyGuid,
        update_user_id: this.user.getIdirUsername(),
        update_utc_timestamp: new Date(),
      },
    });

    if (prepared.identifiers.personGuid) {
      await db.investigation_person.updateMany({
        where: { investigation_party_guid: partyIdentifier, active_ind: true },
        data: {
          person_guid_ref: prepared.identifiers.personGuid,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });
    }

    if (prepared.identifiers.businessGuid) {
      await db.investigation_business.updateMany({
        where: { investigation_party_guid: partyIdentifier, active_ind: true },
        data: {
          business_guid_ref: prepared.identifiers.businessGuid,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });
    }

    // Child rows each carry the shared guid generated for their counterpart, so later edits update
    // the shared row in place rather than creating a duplicate.
    await this._linkChildRows(
      db,
      "investigation_address",
      "investigation_address_guid",
      "address_guid_ref",
      prepared.identifiers.addressGuids,
    );
    await this._linkChildRows(
      db,
      "investigation_contact_method",
      "investigation_contact_method_guid",
      "contact_method_guid_ref",
      prepared.identifiers.contactMethodGuids,
    );
    await this._linkChildRows(
      db,
      "investigation_alias",
      "investigation_alias_guid",
      "alias_guid_ref",
      prepared.identifiers.aliasGuids,
    );
    await this._linkChildRows(
      db,
      "investigation_party_external_id",
      "investigation_party_external_id_guid",
      "party_external_id_guid_ref",
      prepared.identifiers.partyExternalIdGuids,
    );
    await this._linkChildRows(
      db,
      "investigation_business_identifier",
      "investigation_business_identifier_guid",
      "business_identifier_guid_ref",
      prepared.identifiers.businessIdentifierGuids,
    );
    await this._linkChildRows(
      db,
      "investigation_business_person_xref",
      "investigation_business_person_xref_guid",
      "business_person_xref_guid_ref",
      prepared.identifiers.businessPersonXrefGuids,
    );
    await this._linkChildRows(
      db,
      "investigation_person_facial_hair_style_code_ref",
      "investigation_person_facial_hair_style_code_ref_guid",
      "person_facial_hair_style_code_guid_ref",
      prepared.identifiers.facialHairStyleGuids,
    );
  }

  private async _linkChildRows(
    db: any,
    model: string,
    guidColumn: string,
    refColumn: string,
    sharedGuidByLocalGuid: Map<string, string>,
  ): Promise<void> {
    for (const [localGuid, sharedGuid] of sharedGuidByLocalGuid) {
      await db[model].update({
        where: { [guidColumn]: localGuid },
        data: {
          [refColumn]: sharedGuid,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });
    }
  }

  /**
   * Records the shared party's update timestamp on the investigation party so the investigation party
   * can know whether it is up to date with the shared party.
   */
  async stampSharedPartyUpdate(db: any, partyIdentifier: string, partyUpdateUtcTimestamp: Date): Promise<void> {
    await db.investigation_party.update({
      where: { investigation_party_guid: partyIdentifier },
      data: {
        party_update_utc_timestamp_ref: partyUpdateUtcTimestamp,
        update_user_id: this.user.getIdirUsername(),
        update_utc_timestamp: new Date(),
      },
    });
  }

  //Writes the prepared party into the shared party table.
  async createSharedParty(prepared: PreparedSharedParty, activityContext: string): Promise<Party> {
    return await this.partyService.create(prepared.input, prepared.identifiers, activityContext);
  }

  // An address counts toward minimum info when it has a name, address line 1 and country
  private _hasCompleteAddress(address: CreateInvestigationAddressInput): boolean {
    return !!(address.addressName?.trim() && address.address?.trim() && address.country?.trim());
  }

  // Minimum information a party to be published to global.
  private _hasMinimumInfo(party: InvestigationParty): boolean {
    if (party.person) {
      return !!(party.person.firstName?.trim() && party.person.lastName?.trim() && party.person.dateOfBirth);
    }
    if (party.business) {
      return (
        !!party.business.name?.trim() && (party.addresses ?? []).some((address) => this._hasCompleteAddress(address))
      );
    }
    return false;
  }

  /**
   * Publishes a local party to the shared registry as soon as it has minimum information.
   * Runs entirely against the caller's own transaction client so the party save and its publish
   * commit or roll back together, rather than the publish racing a separate connection against the
   * caller's still-uncommitted writes.
   * Returns the shared party guid when a publish happened, otherwise null.
   */
  async publishIfEligible(db: any, partyIdentifier: string, investigation: Investigation): Promise<string | null> {
    const party = await this._loadInvestigationParty(db, partyIdentifier);

    if (!party?.isActive || !this._hasMinimumInfo(party)) {
      return null;
    }

    const prepared = await this.prepareSharedParty(db, partyIdentifier);

    if (!prepared) {
      return null;
    }

    await this.linkToSharedParty(db, partyIdentifier, prepared);
    const sharedParty = await this.createSharedParty(prepared, `on investigation ${investigation.name}`);
    await this.stampSharedPartyUpdate(db, partyIdentifier, sharedParty.updatedDateTime);

    return sharedParty.partyIdentifier;
  }

  async findManyByRef(partyRefId: string): Promise<InvestigationParty[]> {
    if (!partyRefId || partyRefId.length === 0) {
      return [];
    }

    const prismaInvestigationParties = await this.prisma.investigation_party.findMany({
      where: {
        party_guid_ref: partyRefId,
        active_ind: true,
      },
    });

    try {
      return this.mapper.mapArray<investigation_party, InvestigationParty>(
        prismaInvestigationParties as Array<investigation_party>,
        "investigation_party",
        "InvestigationParty",
      );
    } catch (error) {
      this.logger.error("Error fetching investigations parties by Ref ID:", error);
      throw error;
    }
  }
  async editPartyRole(
    investigationGuid: string,
    partyIdentifier: string,
    partyAssociationRole: string,
  ): Promise<Investigation> {
    const existingParty = await this.prisma.investigation_party.findFirst({
      where: { investigation_party_guid: partyIdentifier, investigation_guid: investigationGuid },
      select: { party_guid_ref: true, party_association_role_ref: true },
    });
    try {
      await this.prisma.investigation_party.update({
        where: {
          investigation_party_guid: partyIdentifier,
          investigation_guid: investigationGuid,
        },
        data: {
          party_association_role_ref: partyAssociationRole,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });
    } catch (error) {
      this.logger.error("Error editing party role in investigation:", error);
      throw error;
    }

    await this.investigationService.updateInvestigationTimestamp(investigationGuid);

    const investigation = await this.investigationService.findOne(investigationGuid);

    if (existingParty?.party_guid_ref) {
      await this._publishRoleChanged(
        existingParty.party_guid_ref,
        existingParty.party_association_role_ref,
        partyAssociationRole,
        investigation,
      );
    }

    return investigation;
  }

  async update(investigationGuid: string, input: UpdateInvestigationPartyInput): Promise<Investigation> {
    const investigation = await this.investigationService.findOne(investigationGuid);
    const existingParty = investigation.parties.find((p) => p.partyIdentifier === input.partyIdentifier && p.isActive);

    if (!existingParty) {
      throw new Error("Party not found on this investigation.");
    }

    if (existingParty.isUpToDate === false) {
      throw new Error(
        "Party information has changed as part of another investigation. Update to the latest version of information prior to making additional edits.",
      );
    }

    await this._assertRoleChangeAllowed(
      input.partyIdentifier,
      existingParty.partyAssociationRole,
      input.partyAssociationRole,
    );

    if (input.business) {
      this._validateBusinessInput(input.business);
      this._canBusinessBeUpdated(existingParty, input);
    }

    this._validateExternalIdInput(input.externalIds);

    await this.partyService.validateUniquePartyFields(buildPartyUniqueFieldCheck(input), existingParty.partyReference);

    resolveSharedReferences(existingParty, input);

    let publishedPartyReference: string | null = null;

    await withRlsTransaction(this.prisma, async (tx) => {
      await this._applyPartyUpdate(tx, investigationGuid, existingParty, input);

      if (existingParty.partyReference) {
        const partyUpdateInput = mapInvestigationPartyToPartyUpdateInput(existingParty, input);
        // PartyService.update() manages its own separate transaction against the shared
        // Prisma client. If it throws, this whole local transaction is rolled back too,
        // since the error propagates out of the withRlsTransaction callback.
        const updatedSharedParty = await this.partyService.update(
          existingParty.partyReference,
          partyUpdateInput,
          `on investigation ${investigation.name}`,
        );

        await this.stampSharedPartyUpdate(tx, input.partyIdentifier, updatedSharedParty.updatedDateTime);
      } else {
        publishedPartyReference = await this.publishIfEligible(tx, input.partyIdentifier, investigation);
      }
    });

    if (publishedPartyReference) {
      await this._publishAddedToInvestigation(publishedPartyReference, input.partyAssociationRole, investigation);
    }

    if (existingParty.partyReference) {
      await this._publishRoleChanged(
        existingParty.partyReference,
        existingParty.partyAssociationRole,
        input.partyAssociationRole,
        investigation,
      );
    }

    return await this.investigationService.findOne(investigationGuid);
  }

  /**
   * Replaces the investigation's copy of a shared party with the shared party's current information.
   */
  async updateFromSharedParty(
    investigationGuid: string,
    partyIdentifier: string,
    attachmentReferences?: CreateInvestigationAttachmentReferenceInput[],
  ): Promise<Investigation> {
    const investigation = await this.investigationService.findOne(investigationGuid);
    const existingParty = investigation.parties.find((p) => p.partyIdentifier === partyIdentifier && p.isActive);

    if (!existingParty) {
      throw new Error("Party not found on this investigation.");
    }

    if (!existingParty.partyReference) {
      throw new Error("Party is not linked to a shared party.");
    }

    const sharedParty = await this.partyService.findOne(existingParty.partyReference);

    if (!sharedParty) {
      throw new Error("Shared party not found.");
    }

    const input = mapPartyToInvestigationPartyUpdateInput(sharedParty, existingParty);

    await withRlsTransaction(this.prisma, async (tx) => {
      await this._applyPartyUpdate(tx, investigationGuid, existingParty, input);

      if (attachmentReferences) {
        await tx.investigation_party.update({
          where: { investigation_party_guid: partyIdentifier },
          data: {
            investigation_attachment_reference: {
              updateMany: {
                where: { active_ind: true },
                data: {
                  active_ind: false,
                  update_user_id: this.user.getIdirUsername(),
                  update_utc_timestamp: new Date(),
                },
              },
              create: attachmentReferences.map((ar) => ({
                object_guid_ref: ar.objectId,
                s3_version_ref: ar.version,
                filename_text: ar.fileName,
                coms_created_date: ar.createdAt,
                thumb_object_guid_ref: ar.thumbObjectId,
                thumb_s3_version_ref: ar.thumbVersion,
                active_ind: true,
                create_user_id: this.user.getIdirUsername(),
                create_utc_timestamp: new Date(),
              })),
            },
          },
        });
      }

      await this.stampSharedPartyUpdate(tx, partyIdentifier, sharedParty.updatedDateTime);
    });

    return await this.investigationService.findOne(investigationGuid);
  }

  private async _buildInputFromSharedParty(
    partyReference: string,
    partyAssociationRole: string,
    attachmentReferences?: CreateInvestigationAttachmentReferenceInput[],
  ): Promise<CreateInvestigationPartyInput> {
    const sharedParty = await this.partyService.findOne(partyReference);

    if (!sharedParty) {
      throw new Error("Shared party not found.");
    }

    return mapPartyToInvestigationPartyCreateInput(sharedParty, partyAssociationRole, attachmentReferences);
  }

  /**
   * Adds the investigation's copy of a shared party to the investigation.
   */
  async addFromSharedParty(
    investigationGuid: string,
    partyReference: string,
    partyAssociationRole: string,
    attachmentReferences?: CreateInvestigationAttachmentReferenceInput[],
  ): Promise<InvestigationParty> {
    const input = await this._buildInputFromSharedParty(partyReference, partyAssociationRole, attachmentReferences);

    const [party] = await this.create(investigationGuid, [input]);

    return party;
  }

  /**
   * Replaces a party on the investigation with the investigation's copy of a shared party.
   */
  async replaceFromSharedParty(
    investigationGuid: string,
    partyIdentifier: string,
    partyReference: string,
    partyAssociationRole: string,
    attachmentReferences?: CreateInvestigationAttachmentReferenceInput[],
  ): Promise<InvestigationParty> {
    const input = await this._buildInputFromSharedParty(partyReference, partyAssociationRole, attachmentReferences);

    return await this.replace(investigationGuid, partyIdentifier, input);
  }

  private async _applyPartyUpdate(
    tx: any,
    investigationGuid: string,
    existingParty: InvestigationParty,
    input: UpdateInvestigationPartyInput,
  ) {
    const incomingAliases = input.aliases ?? [];
    const existingAliases = existingParty.aliases ?? [];
    const aliasOperations = this._buildInvestigationAliasOperations(incomingAliases, existingAliases);

    const incomingExternalIds = input.externalIds ?? [];
    const existingExternalIds = existingParty.externalIds ?? [];
    const externalIdsToCreate = incomingExternalIds.filter((eid) => !eid.partyExternalIdGuid);
    const externalIdOperations = this._buildInvestigationPartyExternalIdOperations(
      incomingExternalIds,
      existingExternalIds,
    );

    const incomingAddresses = input.addresses ?? [];
    const existingAddresses = existingParty.addresses ?? [];
    const existingAddressGuids = new Set(existingAddresses.map((a) => a.addressGuid));
    const addressesToUpdate = incomingAddresses.filter((a) => a.addressGuid && existingAddressGuids.has(a.addressGuid));
    const addressOperations = this._buildInvestigationAddressOperations(addressesToUpdate, existingAddresses);

    const incomingContactMethods = input.contactMethods ?? [];
    const existingContactMethods = existingParty.contactMethods ?? [];
    const contactMethodOperations = this._buildInvestigationContactMethodOperations(
      incomingContactMethods,
      existingContactMethods,
    );

    try {
      // Update the party role
      await tx.investigation_party.update({
        where: { investigation_party_guid: input.partyIdentifier },
        data: {
          ...(Object.keys(aliasOperations).length ? { investigation_alias: aliasOperations } : {}),
          ...(Object.keys(externalIdOperations).length
            ? { investigation_party_external_id: externalIdOperations }
            : {}),
          ...(Object.keys(addressOperations).length ? { investigation_address: addressOperations } : {}),
          ...(Object.keys(contactMethodOperations).length
            ? { investigation_contact_method: contactMethodOperations }
            : {}),
          party_association_role_ref: input.partyAssociationRole,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });

      await this._createExternalIds(tx, input.partyIdentifier, externalIdsToCreate);

      await this._createAddresses(
        tx,
        input.partyIdentifier,
        incomingAddresses.filter((a) => !a.addressGuid || !existingAddressGuids.has(a.addressGuid)),
      );

      await this._createContactMethods(tx, { investigation_party_guid: input.partyIdentifier }, incomingContactMethods);

      for (const address of addressesToUpdate) {
        const addressContactMethods = address.contactMethods ?? [];
        await this._createContactMethods(
          tx,
          { investigation_address_guid: address.addressGuid },
          addressContactMethods,
        );
      }

      // These methods return early if not a person or not a business.
      await this._applyPersonUpdate(tx, investigationGuid, existingParty, input);
      await this._applyBusinessUpdate(tx, investigationGuid, existingParty, input);
    } catch (error) {
      this.logger.error("Error updating investigation party:", error);
      throw error;
    }
  }

  private async _applyPersonUpdate(
    tx: any,
    investigationGuid: string,
    existingParty: InvestigationParty,
    input: UpdateInvestigationPartyInput,
  ) {
    if (!input.person || !existingParty.person) {
      return;
    }

    await this.updatePerson(tx, existingParty.person, input.person);

    await this._syncPlaceholder(tx, investigationGuid, existingParty, input, input.person);
  }

  private async _syncPlaceholder(
    tx: any,
    investigationGuid: string,
    existingParty: InvestigationParty,
    input: UpdateInvestigationPartyInput,
    namedInput: NamedPartyInput,
  ) {
    if (this._hasName(namedInput)) {
      if (existingParty.placeholderName) {
        await tx.investigation_party.update({
          where: { investigation_party_guid: input.partyIdentifier },
          data: {
            placeholder_name: null,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });
      }
    } else if (!existingParty.placeholderName || input.partyAssociationRole !== existingParty.partyAssociationRole) {
      await this._assignPlaceholder(tx, investigationGuid, input.partyIdentifier, input.partyAssociationRole);
    }
  }

  private async _applyBusinessUpdate(
    tx: any,
    investigationGuid: string,
    existingParty: InvestigationParty,
    input: UpdateInvestigationPartyInput,
  ) {
    if (!input.business || !existingParty.business) {
      return;
    }

    await this.updateBusiness(tx, existingParty.business, input.business, investigationGuid);

    await this._syncPlaceholder(tx, investigationGuid, existingParty, input, input.business);
  }

  private async updatePerson(tx: any, existingPerson: InvestigationPerson, input: UpdateInvestigationPersonInput) {
    const facialHairStyleOperations = this._buildFacialHairStyleOperations(
      input.facialHairStyleCodes ?? [],
      existingPerson.facialHairStyleCodes ?? [],
    );

    await tx.investigation_person.update({
      where: { investigation_person_guid: existingPerson.personGuid },
      data: {
        ...this._buildPersonFieldData(input),
        ...(Object.keys(facialHairStyleOperations).length
          ? { investigation_person_facial_hair_style_code_ref: facialHairStyleOperations }
          : {}),
        additional_hair_descriptors: input.additionalHairDescriptors,
        tattoo_ind: input.tattooIndicator,
        tattoo_description: input.tattooDescription,
        additional_descriptors: input.additionalDescriptors,
        comments: input.comments,
        safety_concern_ind: input.safetyConcernIndicator,
        safety_concern_reason: input.safetyConcernReason,
        update_user_id: this.user.getIdirUsername(),
        update_utc_timestamp: new Date(),
      },
    });
  }

  private async updateBusiness(
    tx: any,
    existingBusiness: InvestigationBusiness,
    input: UpdateInvestigationBusinessInput,
    investigationGuid: string,
  ) {
    await tx.investigation_business.update({
      where: { investigation_business_guid: existingBusiness.businessGuid },
      data: {
        name: input.name?.trim() || null,
        safety_concern_ind: input.safetyConcernIndicator,
        safety_concern_reason: input.safetyConcernReason,
        update_user_id: this.user.getIdirUsername(),
        update_utc_timestamp: new Date(),
      },
    });

    const identifierOps = this._buildInvestigationBusinessIdentifierOperations(
      tx,
      existingBusiness.businessGuid,
      input.businessIdentifiers ?? [],
      existingBusiness.businessIdentifiers ?? [],
    );
    await Promise.all(identifierOps);

    if (input.contactPeople) {
      await this._mapBusinessContacts(
        tx,
        existingBusiness.businessGuid,
        input.contactPeople,
        existingBusiness.contactPeople ?? [],
        investigationGuid,
      );
    }
  }

  private async _mapBusinessContacts(
    tx: any,
    investigationBusinessGuid: string,
    incoming: UpdateInvestigationBusinessContactInput[],
    existing: InvestigationBusinessPersonXref[],
    investigationGuid: string,
  ) {
    const incomingGuids = new Set(incoming.map((c) => c.businessPersonXrefGuid).filter(Boolean));

    // handle removed contacts
    for (const ex of existing.filter((x) => !incomingGuids.has(x.businessPersonXrefGuid))) {
      await tx.investigation_business_person_xref.update({
        where: { investigation_business_person_xref_guid: ex.businessPersonXrefGuid },
        data: {
          active_ind: false,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });

      const contactPartyGuid = (ex.person as InvestigationPerson | undefined)?.partyGuid;
      if (contactPartyGuid) {
        await tx.investigation_party.update({
          where: { investigation_party_guid: contactPartyGuid },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });
      }
    }

    for (const contact of incoming) {
      await this._upsertBusinessContact(tx, contact, existing, investigationBusinessGuid, investigationGuid);
    }
  }

  private async _upsertBusinessContact(
    tx: any,
    contact: UpdateInvestigationBusinessContactInput,
    existing: InvestigationBusinessPersonXref[],
    investigationBusinessGuid: string,
    investigationGuid: string,
  ) {
    if (!contact.businessPersonXrefGuid) {
      if (!contact.person) return;
      await this._createBusinessContact(
        tx,
        investigationBusinessGuid,
        contact as CreateInvestigationBusinessContactInput,
        investigationGuid,
      );
      return;
    }

    const existingContact = existing.find((x) => x.businessPersonXrefGuid === contact.businessPersonXrefGuid);
    if (!existingContact) return;

    await tx.investigation_business_person_xref.update({
      where: { investigation_business_person_xref_guid: contact.businessPersonXrefGuid },
      data: {
        title_role: contact.title ?? null,
        display_in_investigation_ind: contact.displayInInvestigation ?? true,
        is_primary: contact.isPrimary ?? false,
        update_user_id: this.user.getIdirUsername(),
        update_utc_timestamp: new Date(),
      },
    });

    const existingInvestigationPerson = existingContact.person as InvestigationPerson | undefined;
    if (contact.person && existingInvestigationPerson) {
      await this.updatePerson(tx, existingInvestigationPerson, contact.person);
    }

    // contact methods live on the contact's own party
    const contactPartyGuid = existingInvestigationPerson?.partyGuid;
    if (contactPartyGuid) {
      const cmOps = this._buildInvestigationContactMethodOperations(
        contact.contactMethods ?? [],
        (existingContact.contactMethods as InvestigationContactMethod[] | undefined) ?? [],
      );
      if (Object.keys(cmOps).length) {
        await tx.investigation_party.update({
          where: { investigation_party_guid: contactPartyGuid },
          data: {
            investigation_contact_method: cmOps,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });
      }

      await this._createContactMethods(
        tx,
        { investigation_party_guid: contactPartyGuid },
        contact.contactMethods ?? [],
      );
    }

    await this._mapOfficeLinks(
      tx,
      contact.businessPersonXrefGuid,
      contact.officeAddressGuids ?? [],
      (existingContact.associatedAddresses as InvestigationBusinessPersonAddressXref[] | undefined) ?? [],
    );
  }

  private async _mapOfficeLinks(
    tx: any,
    xrefGuid: string,
    officeAddressGuids: string[],
    existingLinks: InvestigationBusinessPersonAddressXref[],
  ) {
    const incoming = new Set(officeAddressGuids);
    const existingAddressGuids = new Set(existingLinks.map((l) => l.address?.addressGuid).filter(Boolean));

    for (const link of existingLinks) {
      if (link.address?.addressGuid && !incoming.has(link.address.addressGuid)) {
        await tx.investigation_business_person_address_xref.update({
          where: { investigation_business_person_address_xref_guid: link.businessPersonAddressXrefGuid },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });
      }
    }

    const toAdd = [...incoming].filter((guid) => !existingAddressGuids.has(guid));
    await this._createOfficeLinks(tx, xrefGuid, toAdd);
  }

  /**
   * Sort contact methods so that the primary contact methods are last to preven updates
   * from violating the unique constraint in the database.
   */
  private _sortContactMethodsPrimaryLast(
    contactMethods: UpdateInvestigationContactMethodInput[],
  ): UpdateInvestigationContactMethodInput[] {
    const nonPrimary = contactMethods.filter((m) => !m.isPrimary);
    const primary = contactMethods.filter((m) => m.isPrimary);
    return [...nonPrimary, ...primary];
  }

  // updates and deletes only
  private _buildInvestigationContactMethodOperations(
    incoming: UpdateInvestigationContactMethodInput[],
    existing: InvestigationContactMethod[],
  ) {
    const toUpdate = this._sortContactMethodsPrimaryLast(incoming.filter((cm) => cm.contactMethodGuid));
    const existingGuids = new Set(incoming.map((cm) => cm.contactMethodGuid).filter(Boolean));
    const toDelete = existing.filter((cm) => !existingGuids.has(cm.contactMethodGuid));

    const operations: any = {};

    if (toUpdate.length || toDelete.length) {
      operations.update = [
        ...toDelete.map((cm) => ({
          where: { investigation_contact_method_guid: cm.contactMethodGuid },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
        ...toUpdate.map((cm) => ({
          where: { investigation_contact_method_guid: cm.contactMethodGuid },
          data: {
            contact_value: cm.value,
            is_primary: cm.isPrimary,
            active_ind: true,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
      ];
    }

    return operations;
  }

  private _buildInvestigationBusinessIdentifierOperations(
    tx: any,
    investigationBusinessGuid: string,
    incoming: UpdateInvestigationBusinessIdentifierInput[],
    existing: InvestigationBusinessIdentifier[],
  ) {
    const toCreate = incoming.filter((bi) => !bi.businessIdentifierGuid);
    const toUpdate = incoming.filter((bi) => bi.businessIdentifierGuid);
    const existingGuids = new Set(incoming.map((bi) => bi.businessIdentifierGuid).filter(Boolean));
    const toDelete = existing.filter((bi) => !existingGuids.has(bi.businessIdentifierGuid));

    const operations: Promise<any>[] = [];

    for (const bi of toCreate) {
      operations.push(
        tx.investigation_business_identifier.create({
          data: {
            investigation_business_guid: investigationBusinessGuid,
            business_identifier_code_ref: bi.identifierCode,
            identifier_value: bi.identifierValue,
            business_identifier_guid_ref: bi.businessIdentifierReference ?? null,
            create_user_id: this.user.getIdirUsername(),
            create_utc_timestamp: new Date(),
          },
        }),
      );
    }

    for (const bi of toUpdate) {
      operations.push(
        tx.investigation_business_identifier.update({
          where: { investigation_business_identifier_guid: bi.businessIdentifierGuid },
          data: {
            business_identifier_code_ref: bi.identifierCode,
            identifier_value: bi.identifierValue,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        }),
      );
    }

    for (const bi of toDelete) {
      operations.push(
        tx.investigation_business_identifier.update({
          where: { investigation_business_identifier_guid: bi.businessIdentifierGuid },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        }),
      );
    }

    return operations;
  }

  private _buildInvestigationAliasOperations(
    incoming: UpdateInvestigationAliasInput[],
    existing: InvestigationAlias[],
  ) {
    const toCreate = incoming.filter((a) => !a.aliasGuid);
    const toUpdate = incoming.filter((a) => a.aliasGuid);
    const existingGuids = new Set(incoming.map((a) => a.aliasGuid).filter(Boolean));
    const toDelete = existing.filter((a) => !existingGuids.has(a.aliasGuid));

    const operations: any = {};

    if (toCreate.length) {
      operations.create = toCreate.map((a) => ({
        name: a.name,
        alias_guid_ref: a.aliasReference ?? null,
        active_ind: true,
        create_user_id: this.user.getIdirUsername(),
        create_utc_timestamp: new Date(),
      }));
    }

    if (toUpdate.length || toDelete.length) {
      operations.update = [
        ...toUpdate.map((a) => ({
          where: { investigation_alias_guid: a.aliasGuid },
          data: {
            name: a.name,
            active_ind: true,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
        ...toDelete.map((a) => ({
          where: { investigation_alias_guid: a.aliasGuid },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
      ];
    }

    return operations;
  }

  // updates and deletes only
  private _buildInvestigationPartyExternalIdOperations(
    incoming: UpdateInvestigationPartyExternalIdInput[],
    existing: InvestigationPartyExternalId[],
  ) {
    const toUpdate = incoming.filter((eid) => eid.partyExternalIdGuid);
    const existingGuids = new Set(incoming.map((eid) => eid.partyExternalIdGuid).filter(Boolean));
    const toDelete = existing.filter((eid) => !existingGuids.has(eid.partyExternalIdGuid));
    const existingCodes = new Map(existing.map((eid) => [eid.partyExternalIdGuid, eid.externalIdCode]));
    const retyped = toUpdate.filter((eid) => existingCodes.get(eid.partyExternalIdGuid!) !== eid.externalIdCode);

    const operations: any = {};

    if (toUpdate.length || toDelete.length) {
      operations.update = [
        // Deactivations must come before the updates to avoid violating the one-active-identifier
        // -per-type constraint when an identifier takes the type of one being removed.
        ...[...toDelete, ...retyped].map((eid) => ({
          where: { investigation_party_external_id_guid: eid.partyExternalIdGuid },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
        ...toUpdate.map((eid) => ({
          where: { investigation_party_external_id_guid: eid.partyExternalIdGuid },
          data: {
            party_external_id_code_ref: eid.externalIdCode,
            external_id_value: this._normalizeExternalIdValue(eid.externalIdValue),
            active_ind: true,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
      ];
    }

    return operations;
  }

  private _buildInvestigationAddressOperations(
    incoming: CreateInvestigationAddressInput[],
    existing: InvestigationAddress[],
  ) {
    const toUpdate = this._sortAddressesPrimaryLast(incoming.filter((a) => a.addressGuid));
    const existingGuids = new Set(incoming.map((a) => a.addressGuid).filter(Boolean));
    const toDelete = existing.filter((a) => !existingGuids.has(a.addressGuid));

    const operations: any = {};

    if (toUpdate.length || toDelete.length) {
      operations.update = [
        // Deactivations must come before primary-flag updates to avoid violating the
        // unique-active-primary-per-business constraint when the deleted address is primary.
        ...toDelete.map((a) => ({
          where: { investigation_address_guid: a.addressGuid },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
        ...toUpdate.map((a) => {
          const existingAddress = existing.find((e) => e.addressGuid === a.addressGuid);
          const contactMethodOps = this._buildInvestigationContactMethodOperations(
            a.contactMethods ?? [],
            (existingAddress?.contactMethods as InvestigationContactMethod[] | undefined) ?? [],
          );

          return {
            where: { investigation_address_guid: a.addressGuid },
            data: {
              address_name: a.addressName.trim(),
              address: a.address?.trim() || null,
              city: a.city?.trim() || null,
              country_subdivision_code_ref: a.province?.trim() || null,
              postal_code: a.postalCode?.trim() || null,
              country_code_ref: a.country?.trim() || null,
              is_primary: a.isPrimary ?? false,
              display_in_investigation_ind: a.displayInInvestigation ?? true,
              active_ind: true,
              update_user_id: this.user.getIdirUsername(),
              update_utc_timestamp: new Date(),
              ...(Object.keys(contactMethodOps).length ? { investigation_contact_method: contactMethodOps } : {}),
            },
          };
        }),
      ];
    }

    return operations;
  }

  private _buildFacialHairStyleOperations(
    incomingFacialHairStyles: InvestigationPersonFacialHairStyleCodeRefInput[],
    existingFacialHairStyles: InvestigationPersonFacialHairStyleCodeRef[],
  ): any {
    const fhsToCreate = incomingFacialHairStyles.filter((fhs) => !fhs.personFacialStyleHairCodeGuid);
    const fhsToUpdate = incomingFacialHairStyles.filter((fhs) => fhs.personFacialStyleHairCodeGuid);
    const fhsToDelete = existingFacialHairStyles.filter(
      (fhs) =>
        !new Set(incomingFacialHairStyles.map((fhs) => fhs.personFacialStyleHairCodeGuid)).has(
          fhs.personFacialStyleHairCodeGuid,
        ),
    );

    const operations: any = {};

    if (fhsToCreate.length) {
      operations.create = fhsToCreate.map((fhs) => ({
        facial_hair_style_code_ref: fhs.facialHairStyleCode,
        investigation_person_guid: fhs.personGuid,
        active_ind: true,
        person_facial_hair_style_code_guid_ref: fhs.personFacialHairStyleCodeReference ?? null,
        create_user_id: this.user.getIdirUsername(),
        create_utc_timestamp: new Date(),
      }));
    }

    if (fhsToUpdate.length || fhsToDelete.length) {
      operations.update = [
        ...fhsToUpdate.map((fhs) => ({
          where: {
            investigation_person_facial_hair_style_code_ref_guid: fhs.personFacialStyleHairCodeGuid,
          },
          data: {
            facial_hair_style_code_ref: fhs.facialHairStyleCode,
            investigation_person_guid: fhs.personGuid,
            active_ind: true,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
        ...fhsToDelete.map((fhs) => ({
          where: {
            investigation_person_facial_hair_style_code_ref_guid: fhs.personFacialStyleHairCodeGuid,
          },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        })),
      ];
    }

    return operations;
  }
}
