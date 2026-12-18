import { useSearchParams } from "react-router-dom";
import { useCallback, useMemo } from "react";
import { SORT_TYPES } from "@constants/sort-direction";
import UserService, { getUserAgency } from "@service/user-service";
import { useAppSelector } from "@hooks/hooks";
import { selectInvestigationListUrl } from "@store/reducers/investigation-list-url";
import { appUserGuid as selectAppUserGuid, selectDefaultRegion } from "@store/reducers/app";
import { Roles } from "@/app/types/app/roles";
import { formatDateObjectAsString, parseUTCDateToLocal } from "@/app/common/date-utils";
import { NO_ENFORCEMENT_ACTION } from "@/app/components/containers/investigations/details/investigation-contravention/enforcement-action-constants";

export interface InvestigationSearchParams {
  search: string;
  investigationStatus: string | null;
  region: string | null;
  zone: string | null;
  community: string | null;
  primaryInvestigator: string | null;
  fileCoordinator: string | null;
  adminSupport: string | null;
  supervisor: string | null;
  startDate: Date | null;
  endDate: Date | null;
  investigationSource: string | null;
  act: string | null;
  regulation: string | null;
  decision: string | null;
  decisionReason: string | null;
  sortBy: string;
  sortOrder: string;
  page: number;
  pageSize: number;
  viewType: "list" | "map";
}

const DEFAULT_SEARCH_VALUES: InvestigationSearchParams = {
  search: "",
  investigationStatus: null,
  region: null,
  zone: null,
  community: null,
  primaryInvestigator: null,
  fileCoordinator: null,
  adminSupport: null,
  supervisor: null,
  startDate: null,
  endDate: null,
  investigationSource: null,
  act: null,
  regulation: null,
  decision: null,
  decisionReason: null,
  sortBy: "openedTimestamp",
  sortOrder: SORT_TYPES.DESC,
  page: 1,
  pageSize: 50,
  viewType: "list",
};

// Keys that count as filters (as opposed to search, sort, paging or view type).
const FILTER_KEYS: (keyof InvestigationSearchParams)[] = [
  "investigationStatus",
  "region",
  "zone",
  "community",
  "primaryInvestigator",
  "fileCoordinator",
  "adminSupport",
  "supervisor",
  "startDate",
  "endDate",
  "investigationSource",
  "act",
  "regulation",
  "decision",
  "decisionReason",
];

const serializeDate = (date: Date | null): string | undefined =>
  date ? formatDateObjectAsString(date, { format: "date" }) : undefined;

const deserializeDate = (dateString: string | null): Date | null => parseUTCDateToLocal(dateString, null);

const serializeSearchValueToUrl = (key: keyof InvestigationSearchParams, value: any): string | undefined => {
  if (value == null) {
    return undefined;
  }

  // If value equals default we don't need to include it in the URL
  if (value === DEFAULT_SEARCH_VALUES[key]) {
    return undefined;
  }

  if (value instanceof Date) {
    return serializeDate(value);
  }

  switch (typeof value) {
    case "string":
      return value.trim() || undefined;
    case "number":
      return value.toString();
    case "boolean":
      return value.toString();
    default:
      return value ? String(value) : undefined;
  }
};

export const useInvestigationSearch = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const appUserGuid = useAppSelector(selectAppUserGuid);
  const defaultRegion = useAppSelector(selectDefaultRegion);

  const searchValues: InvestigationSearchParams = useMemo(
    () => ({
      search: searchParams.get("search") || DEFAULT_SEARCH_VALUES.search,
      investigationStatus: searchParams.get("investigationStatus"),
      region: searchParams.get("region"),
      zone: searchParams.get("zone"),
      community: searchParams.get("community"),
      primaryInvestigator: searchParams.get("primaryInvestigator"),
      fileCoordinator: searchParams.get("fileCoordinator"),
      adminSupport: searchParams.get("adminSupport"),
      supervisor: searchParams.get("supervisor"),
      startDate: deserializeDate(searchParams.get("startDate")),
      endDate: deserializeDate(searchParams.get("endDate")),
      investigationSource: searchParams.get("investigationSource"),
      act: searchParams.get("act"),
      regulation: searchParams.get("act") ? searchParams.get("regulation") : null,
      decision: searchParams.get("decision"),
      decisionReason:
        searchParams.get("decision") === NO_ENFORCEMENT_ACTION ? searchParams.get("decisionReason") : null,
      sortBy: searchParams.get("sortBy") || DEFAULT_SEARCH_VALUES.sortBy,
      sortOrder: searchParams.get("sortOrder") || DEFAULT_SEARCH_VALUES.sortOrder,
      page: parseInt(searchParams.get("page") || "1", 10),
      pageSize: parseInt(searchParams.get("pageSize") || "50", 10),
      viewType: (searchParams.get("viewType") as "list" | "map") || DEFAULT_SEARCH_VALUES.viewType,
    }),
    [searchParams],
  );

  const setValues = useCallback(
    (
      values:
        Partial<InvestigationSearchParams> | { [K in keyof InvestigationSearchParams]: InvestigationSearchParams[K] },
    ) => {
      setSearchParams(
        (currentParams) => {
          const newParams = new URLSearchParams(currentParams);

          Object.entries(values).forEach(([key, value]) => {
            const serialized = serializeSearchValueToUrl(key as keyof InvestigationSearchParams, value);

            if (serialized !== undefined) {
              newParams.set(key, serialized);
            } else {
              newParams.delete(key);
            }
          });

          // Reset to page 1 when filters change (except for page/pageSize/sort changes)
          const filterFields = Object.keys(values).filter(
            (key) => !["page", "pageSize", "sortBy", "sortOrder"].includes(key),
          );
          if (filterFields.length > 0) {
            newParams.delete("page");
          }

          return newParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearValues = useCallback(
    (keys: keyof InvestigationSearchParams | (keyof InvestigationSearchParams)[]) => {
      const keysArray = Array.isArray(keys) ? keys : [keys];
      const valuesToClear: Partial<InvestigationSearchParams> = {};

      keysArray.forEach((key) => {
        (valuesToClear as any)[key] = DEFAULT_SEARCH_VALUES[key];
      });

      setValues(valuesToClear);
    },
    [setValues],
  );

  const setSort = useCallback(
    (sortBy: string, sortOrder: string) => {
      setValues({ sortBy, sortOrder });
    },
    [setValues],
  );

  const resetSearch = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  // Role-based default filters. COS: Open + Primary Investigator = current user.
  // Inspector: Open + their region.
  const getDefaultFilters = useCallback((): Partial<InvestigationSearchParams> => {
    if (UserService.hasRole(Roles.COS)) {
      if (UserService.hasRole(Roles.INSPECTOR) && defaultRegion) {
        return { investigationStatus: "OPEN", region: defaultRegion.value };
      }
      if (appUserGuid) {
        return { investigationStatus: "OPEN", primaryInvestigator: appUserGuid };
      }
    } else if (UserService.hasRole(Roles.NROS) && appUserGuid) {
      return { investigationStatus: "OPEN", primaryInvestigator: appUserGuid };
    }
    return {};
  }, [appUserGuid, defaultRegion]);

  // Every filter at its default value, with the role-based defaults applied on top.
  const getDefaultFilterValues = useCallback((): Partial<InvestigationSearchParams> => {
    const values: Partial<InvestigationSearchParams> = {};
    FILTER_KEYS.forEach((key) => {
      (values as any)[key] = DEFAULT_SEARCH_VALUES[key];
    });
    return { ...values, ...getDefaultFilters() };
  }, [getDefaultFilters]);

  // Resets filters to the role-based defaults while preserving search, sort and view type.
  // Done in a single setValues call so the URL is updated once.
  const resetFilters = useCallback(() => {
    setValues(getDefaultFilterValues());
  }, [setValues, getDefaultFilterValues]);

  // True when every filter matches the role-based defaults. Used to hide the inline reset button.
  const isDefaultFilters = useMemo(() => {
    const defaults = getDefaultFilterValues();
    return FILTER_KEYS.every((key) => (searchValues[key] ?? null) === (defaults[key] ?? null));
  }, [searchValues, getDefaultFilterValues]);

  // "No enforcement action" is not a decision code: search by its reason's code, or by any reason when none is picked
  const getFilters = useCallback(() => {
    const { viewType, page, pageSize, decision, decisionReason, ...filters } = searchValues;
    const isNoEnforcementAction = decision === NO_ENFORCEMENT_ACTION;
    return {
      ...filters,
      decision: isNoEnforcementAction ? decisionReason : decision,
      noEnforcementAction: isNoEnforcementAction && !decisionReason ? true : null,
      leadAgency: getUserAgency(),
    };
  }, [searchValues]);

  return {
    searchValues,
    setValues,
    setSort,
    clearValues,
    resetSearch,
    getDefaultFilters,
    resetFilters,
    isDefaultFilters,
    getFilters,
    searchURL: useAppSelector(selectInvestigationListUrl),
  };
};
