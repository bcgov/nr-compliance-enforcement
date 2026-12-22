-- Link a seized exhibit to the investigation party it was seized from
ALTER TABLE investigation.exhibit
ADD COLUMN investigation_party_guid UUID;

ALTER TABLE investigation.exhibit
ADD CONSTRAINT fk_exhibit__investigation_party FOREIGN KEY (investigation_party_guid) REFERENCES investigation.investigation_party (investigation_party_guid);

CREATE INDEX idx_exhibit__investigation_party_guid ON investigation.exhibit (investigation_party_guid);

COMMENT ON COLUMN investigation.exhibit.investigation_party_guid IS 'Foreign key references investigation.investigation_party.investigation_party_guid. The party the item was seized from. Required by the application when property_type is S (Seized). Null for found items, and for seized items recorded before exhibits were linked to parties.';

-- The free-text columns are kept so that exhibits recorded before this change do not lose who they were seized from
COMMENT ON COLUMN investigation.exhibit.seized_from_first_name IS 'Legacy. The first name of the person the item was seized from, for exhibits recorded before exhibits were linked to a party. Superseded by investigation_party_guid.';

COMMENT ON COLUMN investigation.exhibit.seized_from_last_name IS 'Legacy. The last name of the person the item was seized from, for exhibits recorded before exhibits were linked to a party. Superseded by investigation_party_guid.';

COMMENT ON COLUMN investigation.exhibit.seized_from_address IS 'Legacy. The address of the person the item was seized from, for exhibits recorded before exhibits were linked to a party. Superseded by investigation_party_guid.';

COMMENT ON COLUMN investigation.exhibit.seized_from_phone_number IS 'Legacy. The phone number of the person the item was seized from, for exhibits recorded before exhibits were linked to a party. Superseded by investigation_party_guid.';
