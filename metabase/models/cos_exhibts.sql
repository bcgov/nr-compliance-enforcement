SELECT
  "source"."Investigation ID" AS "Investigation ID",
  "source"."Investigation Status" AS "Investigation Status",
  "source"."Region" AS "Region",
  "source"."Zone" AS "Zone",
  "source"."Office" AS "Office",
  "source"."Community" AS "Community",
  "source"."Primary Investigator" AS "Primary Investigator",
  "source"."Date Opened (Pacific)" AS "Date Opened (Pacific)",
  "source"."Investigation Source" AS "Investigation Source",
  "source"."Task Number" AS "Task Number",
  "source"."Task Category" AS "Task Category",
  "source"."Exhibit Number" AS "Exhibit Number",
  "source"."Property Type" AS "Property Type",
  "source"."Party" AS "Party",
  "source"."First Name" AS "First Name",
  "source"."Last Name" AS "Last Name",
  "source"."Address" AS "Address",
  "source"."Phone Number" AS "Phone Number",
  "source"."Item Description" AS "Item Description",
  "source"."Quantity" AS "Quantity",
  "source"."Date/Time of Intake (Pacific)" AS "Date/Time of Intake (Pacific)",
  "source"."Property Tag Number" AS "Property Tag Number",
  "source"."Location of Intake" AS "Location of Intake",
  "source"."Officer" AS "Officer",
  "source"."Date Logged (Pacific)" AS "Date Logged (Pacific)"
FROM
  (
    select
      inv.name as "Investigation ID",
      isc.short_description as "Investigation Status",
      gfv.region_name as "Region",
      gfv.zone_name as "Zone",
      gfv.offloc_name as "Office",
      gfv.area_name as "Community",
      per.last_name || ', ' || per.first_name as "Primary Investigator",
      inv.investigation_opened_utc_timestamp at time zone 'UTC' at time zone 'America/Vancouver' as "Date Opened (Pacific)",
      src.short_description as "Investigation Source",
      tsk.task_number as "Task Number",
      tcc.short_description as "Task Category",
      exh.exhibit_display_number as "Exhibit Number",
      case
        exh.property_type
        when 'S' then 'Seized'
        when 'F' then 'Found'
        else exh.property_type
      end as "Property Type",
      -- exhibits recorded before they were linked to a party only have the seized from details that were typed in
      coalesce(
        nullif(
          concat_ws(
            ', ',
            upper(nullif(trim(sfr.last_name), '')),
            nullif(
              concat_ws(
                ' ',
                nullif(trim(sfr.first_name), ''),
                nullif(trim(ipe.middle_names), '')
              ),
              ''
            )
          ),
          ''
        ),
        ibu.name,
        ipa.placeholder_name || coalesce(' ' || ipa.placeholder_number, '')
      ) as "Party",
      sfr.first_name as "First Name",
      sfr.last_name as "Last Name",
      sfr.address as "Address",
      case
        when sfr.phone_number ~ '^[+]1[0-9]{10}$' then '(' || substr(sfr.phone_number, 3, 3) || ') ' || substr(sfr.phone_number, 6, 3) || '-' || substr(sfr.phone_number, 9, 4)
        else sfr.phone_number
      end as "Phone Number",
      exh.description_text as "Item Description",
      exh.quantity_amount as "Quantity",
      -- a date without a time is shown as entered, as in the exhibit list
      case
        when exh.collected_utc_time is null then to_char(exh.collected_utc_date, 'YYYY-MM-DD')
        else to_char(
          (exh.collected_utc_date + exh.collected_utc_time) at time zone 'UTC' at time zone 'America/Vancouver',
          'YYYY-MM-DD HH24:MI'
        )
      end as "Date/Time of Intake (Pacific)",
      exh.property_tag_number as "Property Tag Number",
      exh.location_of_intake_text as "Location of Intake",
      col.last_name || ', ' || col.first_name as "Officer",
      exh.create_utc_timestamp at time zone 'UTC' at time zone 'America/Vancouver' as "Date Logged (Pacific)"
    from
      investigation.exhibit exh
      join investigation.investigation inv on inv.investigation_guid = exh.investigation_guid
      join investigation.investigation_status_code isc on isc.investigation_status_code = inv.investigation_status
      join investigation.task tsk on tsk.task_guid = exh.task_guid
      left join investigation.task_category_type_code tcc on tcc.task_category_type_code = tsk.task_category_type_code
      left join investigation.investigation_source_code src on src.investigation_source_code = inv.investigation_source
      left join shared.cos_geo_org_unit_flat_mvw gfv on gfv.area_code = inv.geo_organization_unit_code_ref
      left join shared.app_user_activity_xref asg on asg.activity_identifier_ref = inv.investigation_guid::text
      and asg.activity_type = 'INVSTGTN'
      and asg.app_user_activity_xref_code = 'ASSIGNEE'
      and asg.active_ind = true
      left join shared.app_user per on per.app_user_guid = asg.app_user_guid
      left join shared.app_user col on col.app_user_guid = exh.collected_by_app_user_guid_ref
      left join investigation.investigation_party ipa on ipa.investigation_party_guid = exh.investigation_party_guid
      left join investigation.investigation_person ipe on ipe.investigation_party_guid = ipa.investigation_party_guid
      and ipe.active_ind = true
      left join investigation.investigation_business ibu on ibu.investigation_party_guid = ipa.investigation_party_guid
      and ibu.active_ind = true
      -- a party can have several addresses and phone numbers, so only the primary one is used
      left join lateral (
        select
          adr.investigation_address_guid,
          concat_ws(
            ', ',
            nullif(trim(adr.address), ''),
            nullif(trim(adr.city), ''),
            csc.short_description,
            nullif(trim(adr.postal_code), ''),
            adr.country_code_ref
          ) as full_address
        from
          investigation.investigation_address adr
          left join shared.country_subdivision_code csc on csc.country_subdivision_code = adr.country_subdivision_code_ref
        where
          adr.investigation_party_guid = ipa.investigation_party_guid
          and adr.active_ind = true
        order by
          adr.is_primary desc,
          adr.create_utc_timestamp asc
        limit
          1
      ) iad on true
      left join lateral (
        select
          icm.contact_value
        from
          investigation.investigation_contact_method icm
        where
          (
            icm.investigation_party_guid = ipa.investigation_party_guid
            or icm.investigation_address_guid = iad.investigation_address_guid
          )
          and icm.contact_method_type_code_ref = 'PHONE'
          and icm.active_ind = true
        order by
          -- the party's own number is used ahead of the number for its address
          (icm.investigation_party_guid is not null) desc,
          icm.is_primary desc,
          icm.create_utc_timestamp asc
        limit
          1
      ) iph on true
      cross join lateral (
        select
          case when ipa.investigation_party_guid is null then exh.seized_from_first_name else ipe.first_name end as first_name,
          case when ipa.investigation_party_guid is null then exh.seized_from_last_name else ipe.last_name end as last_name,
          case when ipa.investigation_party_guid is null then exh.seized_from_address else nullif(iad.full_address, '') end as address,
          case when ipa.investigation_party_guid is null then exh.seized_from_phone_number else iph.contact_value end as phone_number
      ) sfr
    where
      exh.active_ind = true
      and inv.owned_by_agency_ref = 'COS'
    order by
      inv.name asc,
      tsk.task_number asc,
      exh.exhibit_number asc
  ) AS "source"
LIMIT
  1048575