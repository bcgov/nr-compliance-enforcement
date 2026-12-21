import { agency_code as _agency_code } from "./agency_code";
import { alias as _alias } from "./alias";
import { alias_h as _alias_h } from "./alias_h";
import { app_user as _app_user } from "./app_user";
import { app_user_h as _app_user_h } from "./app_user_h";
import { app_user_team_xref as _app_user_team_xref } from "./app_user_team_xref";
import { app_user_team_xref_h as _app_user_team_xref_h } from "./app_user_team_xref_h";
import { business as _business } from "./business";
import { business_h as _business_h } from "./business_h";
import { business_identifier as _business_identifier } from "./business_identifier";
import { business_identifier_code as _business_identifier_code } from "./business_identifier_code";
import { business_identifier_h as _business_identifier_h } from "./business_identifier_h";
import { business_person_xref as _business_person_xref } from "./business_person_xref";
import { business_person_xref_code as _business_person_xref_code } from "./business_person_xref_code";
import { business_person_xref_h as _business_person_xref_h } from "./business_person_xref_h";
import { case_activity as _case_activity } from "./case_activity";
import { case_activity_h as _case_activity_h } from "./case_activity_h";
import { case_activity_type_code as _case_activity_type_code } from "./case_activity_type_code";
import { case_file as _case_file } from "./case_file";
import { case_file_h as _case_file_h } from "./case_file_h";
import { contact_method as _contact_method } from "./contact_method";
import { contact_method_h as _contact_method_h } from "./contact_method_h";
import { contact_method_type_code as _contact_method_type_code } from "./contact_method_type_code";
import { event as _event } from "./event";
import { event_entity_type_code as _event_entity_type_code } from "./event_entity_type_code";
import { event_verb_type_code as _event_verb_type_code } from "./event_verb_type_code";
import { flyway_schema_history as _flyway_schema_history } from "./flyway_schema_history";
import { geo_org_unit_structure as _geo_org_unit_structure } from "./geo_org_unit_structure";
import { geo_org_unit_structure_h as _geo_org_unit_structure_h } from "./geo_org_unit_structure_h";
import { geo_org_unit_type_code as _geo_org_unit_type_code } from "./geo_org_unit_type_code";
import { geo_organization_unit_code as _geo_organization_unit_code } from "./geo_organization_unit_code";
import { legislation as _legislation } from "./legislation";
import { legislation_configuration as _legislation_configuration } from "./legislation_configuration";
import { legislation_h as _legislation_h } from "./legislation_h";
import { legislation_source as _legislation_source } from "./legislation_source";
import { legislation_type_code as _legislation_type_code } from "./legislation_type_code";
import { office as _office } from "./office";
import { office_h as _office_h } from "./office_h";
import { park as _park } from "./park";
import { park_area as _park_area } from "./park_area";
import { park_area_mapping as _park_area_mapping } from "./park_area_mapping";
import { park_area_xref as _park_area_xref } from "./park_area_xref";
import { party as _party } from "./party";
import { party_association_role_code as _party_association_role_code } from "./party_association_role_code";
import { party_h as _party_h } from "./party_h";
import { party_type_code as _party_type_code } from "./party_type_code";
import { party_external_id as _party_external_id } from "./party_external_id";
import { party_external_id_h as _party_external_id_h } from "./party_external_id_h";
import { party_external_id_code as _party_external_id_code } from "./party_external_id_code";
import { person as _person } from "./person";
import { person_h as _person_h } from "./person_h";
import { team as _team } from "./team";
import { team_code as _team_code } from "./team_code";
import { team_h as _team_h } from "./team_h";
import { country_code as _country_code } from "./country_code";
import { country_subdivision_code as _country_subdivision_code } from "./country_subdivision_code";
import { approximate_age_code as _approximate_age_code } from "./approximate_age_code";
import { gender_code as _gender_code } from "./gender_code";
import { sex_code as _sex_code } from "./sex_code";
import { address as _address } from "./address";
import { build_code as _build_code } from "./build_code";
import { complexion_code as _complexion_code } from "./complexion_code";
import { hair_colour_code as _hair_colour_code } from "./hair_colour_code";
import { hair_length_code as _hair_length_code } from "./hair_length_code";
import { eye_colour_code as _eye_colour_code } from "./eye_colour_code";
import { facial_hair_style_code as _facial_hair_style_code } from "./facial_hair_style_code";
import { person_facial_hair_style_code as _person_facial_hair_style_code } from "./person_facial_hair_style_code";
import { person_facial_hair_style_code_h as _person_facial_hair_style_code_h } from "./person_facial_hair_style_code_h";
import { business_person_address_xref as _business_person_address_xref } from "./business_person_address_xref";
import { business_person_address_xref_h as _business_person_address_xref_h } from "./business_person_address_xref_h";
import { legislation_configuration_h as _legislation_configuration_h } from "./legislation_configuration_h";
import { legislation_source_h as _legislation_source_h } from "./legislation_source_h";
import { legislation_version as _legislation_version } from "./legislation_version";
import { legislation_version_h as _legislation_version_h } from "./legislation_version_h";
import { nickname as _nickname } from "./nickname";
import { species_code as _species_code } from "./species_code";
import { wildlife_management_unit_code as _wildlife_management_unit_code } from "./wildlife_management_unit_code";
import { app_user_activity_xref as _app_user_activity_xref } from "./app_user_activity_xref";
import { app_user_activity_xref_code as _app_user_activity_xref_code } from "./app_user_activity_xref_code";
import { app_user_activity_xref_h as _app_user_activity_xref_h } from "./app_user_activity_xref_h";
import { notification as _notification } from "./notification";
import { subscription as _subscription } from "./subscription";
import { subscription_h as _subscription_h } from "./subscription_h";

export namespace PrismaModel {
  export class agency_code extends _agency_code {}
  export class alias extends _alias {}
  export class alias_h extends _alias_h {}
  export class app_user extends _app_user {}
  export class app_user_h extends _app_user_h {}
  export class app_user_team_xref extends _app_user_team_xref {}
  export class app_user_team_xref_h extends _app_user_team_xref_h {}
  export class business extends _business {}
  export class business_h extends _business_h {}
  export class business_identifier extends _business_identifier {}
  export class business_identifier_code extends _business_identifier_code {}
  export class business_identifier_h extends _business_identifier_h {}
  export class business_person_xref extends _business_person_xref {}
  export class business_person_xref_code extends _business_person_xref_code {}
  export class business_person_xref_h extends _business_person_xref_h {}
  export class case_activity extends _case_activity {}
  export class case_activity_h extends _case_activity_h {}
  export class case_activity_type_code extends _case_activity_type_code {}
  export class case_file extends _case_file {}
  export class case_file_h extends _case_file_h {}
  export class contact_method extends _contact_method {}
  export class contact_method_h extends _contact_method_h {}
  export class contact_method_type_code extends _contact_method_type_code {}
  export class event extends _event {}
  export class event_entity_type_code extends _event_entity_type_code {}
  export class event_verb_type_code extends _event_verb_type_code {}
  export class flyway_schema_history extends _flyway_schema_history {}
  export class geo_org_unit_structure extends _geo_org_unit_structure {}
  export class geo_org_unit_structure_h extends _geo_org_unit_structure_h {}
  export class geo_org_unit_type_code extends _geo_org_unit_type_code {}
  export class geo_organization_unit_code extends _geo_organization_unit_code {}
  export class legislation extends _legislation {}
  export class legislation_configuration extends _legislation_configuration {}
  export class legislation_h extends _legislation_h {}
  export class legislation_source extends _legislation_source {}
  export class legislation_type_code extends _legislation_type_code {}
  export class office extends _office {}
  export class office_h extends _office_h {}
  export class park extends _park {}
  export class park_area extends _park_area {}
  export class park_area_mapping extends _park_area_mapping {}
  export class park_area_xref extends _park_area_xref {}
  export class party extends _party {}
  export class party_association_role_code extends _party_association_role_code {}
  export class party_h extends _party_h {}
  export class party_type_code extends _party_type_code {}
  export class party_external_id extends _party_external_id {}
  export class party_external_id_h extends _party_external_id_h {}
  export class party_external_id_code extends _party_external_id_code {}
  export class person extends _person {}
  export class person_h extends _person_h {}
  export class team extends _team {}
  export class team_code extends _team_code {}
  export class team_h extends _team_h {}
  export class country_code extends _country_code {}
  export class country_subdivision_code extends _country_subdivision_code {}
  export class approximate_age_code extends _approximate_age_code {}
  export class gender_code extends _gender_code {}
  export class sex_code extends _sex_code {}
  export class address extends _address {}
  export class build_code extends _build_code {}
  export class complexion_code extends _complexion_code {}
  export class hair_colour_code extends _hair_colour_code {}
  export class hair_length_code extends _hair_length_code {}
  export class eye_colour_code extends _eye_colour_code {}
  export class facial_hair_style_code extends _facial_hair_style_code {}
  export class person_facial_hair_style_code extends _person_facial_hair_style_code {}
  export class person_facial_hair_style_code_h extends _person_facial_hair_style_code_h {}
  export class business_person_address_xref extends _business_person_address_xref {}
  export class business_person_address_xref_h extends _business_person_address_xref_h {}
  export class legislation_configuration_h extends _legislation_configuration_h {}
  export class legislation_source_h extends _legislation_source_h {}
  export class legislation_version extends _legislation_version {}
  export class legislation_version_h extends _legislation_version_h {}
  export class nickname extends _nickname {}
  export class species_code extends _species_code {}
  export class wildlife_management_unit_code extends _wildlife_management_unit_code {}
  export class app_user_activity_xref extends _app_user_activity_xref {}
  export class app_user_activity_xref_code extends _app_user_activity_xref_code {}
  export class app_user_activity_xref_h extends _app_user_activity_xref_h {}
  export class notification extends _notification {}
  export class subscription extends _subscription {}
  export class subscription_h extends _subscription_h {}

  export const extraModels = [
    agency_code,
    alias,
    alias_h,
    app_user,
    app_user_h,
    app_user_team_xref,
    app_user_team_xref_h,
    business,
    business_h,
    business_identifier,
    business_identifier_code,
    business_identifier_h,
    business_person_xref,
    business_person_xref_code,
    business_person_xref_h,
    case_activity,
    case_activity_h,
    case_activity_type_code,
    case_file,
    case_file_h,
    contact_method,
    contact_method_h,
    contact_method_type_code,
    event,
    event_entity_type_code,
    event_verb_type_code,
    flyway_schema_history,
    geo_org_unit_structure,
    geo_org_unit_structure_h,
    geo_org_unit_type_code,
    geo_organization_unit_code,
    legislation,
    legislation_configuration,
    legislation_h,
    legislation_source,
    legislation_type_code,
    office,
    office_h,
    park,
    park_area,
    park_area_mapping,
    park_area_xref,
    party,
    party_association_role_code,
    party_h,
    party_type_code,
    party_external_id,
    party_external_id_h,
    party_external_id_code,
    person,
    person_h,
    team,
    team_code,
    team_h,
    country_code,
    country_subdivision_code,
    approximate_age_code,
    gender_code,
    sex_code,
    address,
    build_code,
    complexion_code,
    hair_colour_code,
    hair_length_code,
    eye_colour_code,
    facial_hair_style_code,
    person_facial_hair_style_code,
    person_facial_hair_style_code_h,
    business_person_address_xref,
    business_person_address_xref_h,
    legislation_configuration_h,
    legislation_source_h,
    legislation_version,
    legislation_version_h,
    nickname,
    species_code,
    wildlife_management_unit_code,
    app_user_activity_xref,
    app_user_activity_xref_code,
    app_user_activity_xref_h,
    notification,
    subscription,
    subscription_h,
  ];
}
