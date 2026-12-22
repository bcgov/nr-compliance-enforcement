import { bcUtmZoneNumbers } from "@/app/common/methods";
import { ValidationTextArea } from "@/app/common/validation-textarea";
import { CompCoordinateInput } from "@/app/components/common/comp-coordinate-input";
import { CompSelect } from "@/app/components/common/comp-select";
import { ValidationMultiSelect } from "@/app/common/validation-multiselect";
import { FormErrorBanner } from "@/app/components/common/form-error-banner";
import { FormField } from "@/app/components/common/form-field";
import { useAppSelector } from "@/app/hooks/hooks";
import { getUserAgency } from "@/app/service/user-service";
import {
  selectCommunityCodeDropdown,
  selectComplaintStatusCodeDropdown,
  selectInvestigationSourceCodeDropdown,
} from "@/app/store/reducers/code-table";
import { selectOfficers, selectOfficersByAgency, toOfficerOption } from "@/app/store/reducers/officer";
import { RootState } from "@/app/store/store";
import { AppUser } from "@/app/types/app/app_user/app_user";
import Option from "@apptypes/app/option";
import { useSelector } from "react-redux";
import z from "zod";
import { ValidationDatePicker } from "@/app/common/validation-date-picker";
import { useState } from "react";
import { formatDateObjectAsString, parseUTCDateToLocal } from "@/app/common/date-utils";

interface InvestigationFormProps {
  form: any;
  isDisabled: boolean;
  discoveryDate?: string;
  onDirtyChange?: (index: number, isDirty: boolean) => void;
  discoveryTime?: string;
  isEditMode?: boolean;
}

export const InvestigationForm = ({
  form,
  isDisabled,
  discoveryDate,
  onDirtyChange,
  discoveryTime,
  isEditMode = false,
}: InvestigationFormProps) => {
  const communityOptions = useAppSelector(selectCommunityCodeDropdown);
  const [selectedDiscoveryDate, setSelectedDiscoveryDate] = useState<Date | null>(() =>
    parseUTCDateToLocal(discoveryDate, discoveryTime),
  );
  const [selectedDiscoveryTime, setSelectedDiscoveryTime] = useState<string | null>(() => {
    const d = parseUTCDateToLocal(discoveryDate, discoveryTime);
    return d && discoveryTime ? formatDateObjectAsString(d, { format: "time" }) : null;
  });

  const leadAgency = getUserAgency();
  const officersInAgencyList = useSelector((state: RootState) => selectOfficersByAgency(state, leadAgency));
  const allOfficers = useAppSelector(selectOfficers) ?? [];
  const statusOptions = useAppSelector(selectComplaintStatusCodeDropdown);
  const investigationSourceOptions = useAppSelector(selectInvestigationSourceCodeDropdown);
  const assignableOfficers: Option[] =
    officersInAgencyList && officersInAgencyList.length > 0
      ? officersInAgencyList.map((officer: AppUser) => toOfficerOption(officer))
      : [];

  // The officers are filtered by agency/role, but a previously-assigned officer from a complaint for example
  // may not be in the list. Fall back to the full officer list in this case.
  const resolveOfficerOption = (guid: string | null | undefined): Option | undefined => {
    if (!guid) return undefined;
    const inPool = assignableOfficers.find((opt) => opt.value === guid);
    if (inPool) return inPool;
    const officer = allOfficers.find((o: AppUser) => o.app_user_guid === guid);
    return officer ? { value: officer.app_user_guid, label: `${officer.last_name}, ${officer.first_name}` } : undefined;
  };

  const handleDiscoveryDateTimeChange = (date: Date | null, time: string | null) => {
    setSelectedDiscoveryDate(date);
    setSelectedDiscoveryTime(time);
    if (date && time) {
      // Timed: both columns derived from one UTC instant so they can't disagree across UTC midnight.
      const combined = new Date(date);
      const [hh, mm] = time.split(":").map(Number);
      combined.setHours(hh, mm, 0, 0);
      form.setFieldValue("discoveryDate", combined.toISOString());
      form.setFieldValue("discoveryTime", combined.toISOString());
    } else if (date) {
      // Date-only: store the literal calendar date, no time.
      form.setFieldValue("discoveryDate", formatDateObjectAsString(date, { format: "date" }));
      form.setFieldValue("discoveryTime", null);
    } else {
      form.setFieldValue("discoveryDate", "");
      form.setFieldValue("discoveryTime", null);
    }
    form.setFieldMeta("discoveryDate", (meta: any) => ({ ...meta, isDirty: false, isTouched: false }));
  };

  return (
    <>
      <FormErrorBanner form={form} />
      <form onSubmit={form.handleSubmit}>
        <fieldset>
          {isEditMode && (
            <FormField
              form={form}
              name="investigationStatus"
              label="Investigation status"
              required
              validators={{ onChange: z.string().min(1, "Investigation status is required") }}
              render={(field) => (
                <CompSelect
                  id="investigation-status-select"
                  classNamePrefix="comp-select"
                  className="comp-details-input"
                  options={statusOptions}
                  value={statusOptions.find((opt) => opt.value === field.state.value)}
                  onChange={(option) => field.handleChange(option?.value || "")}
                  placeholder="Select investigation status"
                  isClearable={true}
                  showInactive={false}
                  enableValidation={true}
                  errorMessage={field.state.meta.errors?.[0]?.message || ""}
                />
              )}
            />
          )}
          <FormField
            form={form}
            name="primaryInvestigator"
            label="Primary investigator"
            required
            validators={{ onSubmit: z.string().min(1, "Primary investigator is required") }}
            render={(field) => (
              <CompSelect
                id="primary-investigator-select"
                classNamePrefix="comp-select"
                className="comp-details-input"
                options={assignableOfficers}
                value={resolveOfficerOption(field.state.value)}
                onChange={(option) => field.handleChange(option?.value || "")}
                placeholder="Select investigator"
                isClearable={true}
                showInactive={false}
                enableValidation={true}
                errorMessage={field.state.meta.errors?.[0]?.message || ""}
                isDisabled={isDisabled}
              />
            )}
          />
          <FormField
            form={form}
            name="supervisor"
            label="Supervisor"
            required
            validators={{ onChange: z.string().min(1, "Supervisor is required") }}
            render={(field) => (
              <CompSelect
                id="supervisor-select"
                classNamePrefix="comp-select"
                className="comp-details-input"
                options={assignableOfficers}
                value={resolveOfficerOption(field.state.value)}
                onChange={(option) => field.handleChange(option?.value || "")}
                placeholder="Select supervisor"
                isClearable={true}
                showInactive={false}
                enableValidation={true}
                errorMessage={field.state.meta.errors?.[0]?.message || ""}
                isDisabled={isDisabled}
              />
            )}
          />
          <FormField
            form={form}
            name="fileCoordinator"
            label="File coordinator"
            render={(field) => (
              <CompSelect
                id="file-coordinator-select"
                classNamePrefix="comp-select"
                className="comp-details-input"
                options={assignableOfficers}
                value={resolveOfficerOption(field.state.value)}
                onChange={(option) => field.handleChange(option?.value || "")}
                placeholder="Select coordinator"
                isClearable={true}
                showInactive={false}
                enableValidation={true}
                errorMessage={field.state.meta.errors?.[0]?.message || ""}
                isDisabled={isDisabled}
              />
            )}
          />
          <FormField
            form={form}
            name="adminSupports"
            label="Admin support"
            render={(field) => (
              <ValidationMultiSelect
                id="admin-support-select"
                classNamePrefix="comp-select"
                className="comp-details-input"
                options={assignableOfficers}
                values={((field.state.value as string[]) ?? [])
                  .map((guid) => resolveOfficerOption(guid))
                  .filter((option): option is Option => !!option)}
                onChange={(options: Option[] | null) =>
                  field.handleChange((options ?? []).map((option) => option.value as string))
                }
                placeholder="Select admin support"
                isClearable={true}
                showInactive={false}
                errMsg={field.state.meta.errors?.[0]?.message || ""}
                isDisabled={isDisabled}
              />
            )}
          />
          <FormField
            form={form}
            name="investigationSourceCode"
            label="Source"
            required
            validators={{ onChange: z.string().min(1, "Source is required") }}
            render={(field) => (
              <CompSelect
                id="investigation-source-select"
                classNamePrefix="comp-select"
                className="comp-details-input"
                options={investigationSourceOptions}
                value={investigationSourceOptions.find((opt) => opt.value === field.state.value)}
                onChange={(option) => field.handleChange(option?.value || "")}
                placeholder="Select source"
                isClearable={true}
                showInactive={false}
                enableValidation={true}
                errorMessage={field.state.meta.errors?.[0]?.message || ""}
                isDisabled={isDisabled}
              />
            )}
          />
          <FormField
            form={form}
            name="discoveryDate"
            label="Discovery date"
            required
            validators={{
              onSubmit: ({ value }: { value: string }) => {
                const dateValue = value || discoveryDate || "";
                if (!dateValue || dateValue.length < 1) {
                  return "Discovery date is required";
                } else if (new Date(dateValue) > new Date()) {
                  return "Date and time cannot be in the future";
                } else {
                  return undefined;
                }
              },
            }}
            render={(field) => {
              // Flush state to rendered comp if it's available so no-edit saves work
              if (!field.state.value && selectedDiscoveryDate) {
                field.handleChange(selectedDiscoveryDate.toISOString());
              }
              return (
                <ValidationDatePicker
                  id="investigation-discovery-date"
                  selectedDate={selectedDiscoveryDate}
                  selectedTime={selectedDiscoveryTime}
                  onChange={(date: Date, time: string | null) => {
                    handleDiscoveryDateTimeChange(date, time);
                    if (date) {
                      field.setMeta({ errorMap: {} });
                    }
                  }}
                  className="comp-details-edit-calendar-input"
                  classNamePrefix="comp-select"
                  errMsg={field.state.meta.errors?.[0] || ""}
                  maxDate={new Date()}
                  showTimePicker={true}
                  nullableTime={true}
                  onTimeWithoutDate={() =>
                    field.setMeta({ errorMap: { onChange: "Select a date before entering a time" } })
                  }
                />
              );
            }}
          />
          <FormField
            form={form}
            name="description"
            label="Investigation description"
            required
            validators={{ onChange: z.string().min(1, "Description is required") }}
            render={(field) => (
              <ValidationTextArea
                id="description"
                className="comp-form-control comp-details-input"
                rows={4}
                defaultValue={field.state.value}
                onChange={(value: string) => field.handleChange(value)}
                placeholderText="Enter investigation description..."
                maxLength={4000}
                errMsg={field.state.meta.errors?.[0]?.message || ""}
              />
            )}
          />
          <FormField
            form={form}
            name="locationAddress"
            label="Location/address"
            // required
            // validators={{ onChange: z.string().min(1, "Location address is required") }}
            render={(field) => (
              <ValidationTextArea
                id="locationAddress"
                className="comp-form-control comp-details-input"
                rows={1}
                defaultValue={field.state.value}
                onChange={(value: string) => field.handleChange(value)}
                placeholderText="Enter the address of the investigation..."
                maxLength={120}
                errMsg={field.state.meta.errors?.[0]?.message || ""}
              />
            )}
          />
          <FormField
            form={form}
            name="locationDescription"
            label="Location description"
            // required
            // validators={{ onChange: z.string().min(1, "Location description is required") }}
            render={(field) => (
              <ValidationTextArea
                id="locationDescription"
                className="comp-form-control comp-details-input"
                rows={4}
                defaultValue={field.state.value}
                onChange={(value: string) => field.handleChange(value)}
                placeholderText="Enter a description of the location of this investigation..."
                maxLength={4000}
                errMsg={field.state.meta.errors?.[0]?.message || ""}
              />
            )}
          />
          <FormField
            form={form}
            name="locationGeometry"
            label="Location"
            render={(field) => {
              const coordinates = field.state.value?.coordinates;
              const longitude = coordinates?.[0]?.toString() || "";
              const latitude = coordinates?.[1]?.toString() || "";

              return (
                <form.Subscribe selector={(state: any) => state.values.community}>
                  {(communityCode: string | undefined) => (
                    <CompCoordinateInput
                      id="investigation-coordinates"
                      mode="investigation"
                      utmZones={bcUtmZoneNumbers.map((zone: string) => ({ value: zone, label: zone }) as Option)}
                      initXCoordinate={longitude}
                      initYCoordinate={latitude}
                      syncCoordinates={(yCoordinate, xCoordinate) => {
                        const yIsEmpty = !yCoordinate || yCoordinate === "";
                        const xIsEmpty = !xCoordinate || xCoordinate === "";

                        if (yIsEmpty && xIsEmpty) {
                          field.handleChange(null);
                        } else if (!yIsEmpty && !xIsEmpty) {
                          field.handleChange({
                            type: "Point",
                            coordinates: [Number.parseFloat(xCoordinate), Number.parseFloat(yCoordinate)],
                          });
                        }
                      }}
                      throwError={(hasError: boolean) =>
                        hasError
                          ? field.setMeta({ errorMap: { onChange: "Location Coordinates are invalid" } })
                          : field.setMeta({ errorMap: {} })
                      }
                      communityName={communityOptions.find((o) => o.value === communityCode)?.label}
                      enableCopyCoordinates={false}
                      validationRequired={false}
                      sourceXCoordinate={longitude}
                      sourceYCoordinate={latitude}
                      onDirtyChange={onDirtyChange}
                    />
                  )}
                </form.Subscribe>
              );
            }}
          />
        </fieldset>
        <div className="pt-3">
          <FormField
            form={form}
            name="community"
            label="Community"
            required
            validators={{ onChange: z.string().min(1, "Community is required") }}
            render={(field) => (
              <CompSelect
                id="community-select"
                classNamePrefix="comp-select"
                className="comp-details-input"
                options={communityOptions}
                value={communityOptions.find((opt) => opt.value === field.state.value)}
                onChange={(option) => field.handleChange(option?.value || "")}
                placeholder="Select community"
                isClearable={true}
                showInactive={false}
                enableValidation={true}
                errorMessage={field.state.meta.errors?.[0]?.message || ""}
              />
            )}
          />
        </div>
      </form>
    </>
  );
};
