import { FC, useEffect, useRef, useState } from "react";
import DatePicker from "react-datepicker";
import { enGB } from "date-fns/locale";

// Accepts callbacks that take Date, Date | undefined, or Date | null. We always invoke with Date | undefined
// null gets normalized to undefined below.
export type ValidationDatePickerOnChange =
  ((date: Date) => void) | ((date: Date | undefined) => void) | ((date: Date | null) => void);

interface ValidationDatePickerProps {
  className: string;
  selectedDate: Date | undefined | null;
  selectedTime?: string | null;
  maxDate?: Date;
  minDate?: Date;
  onChange: ((date: Date, time: string | null) => void) | ValidationDatePickerOnChange;
  id: string;
  classNamePrefix: string;
  errMsg: string;
  isDisabled?: boolean;
  showPreviousMonths?: boolean;
  showTimePicker?: boolean;
  nullableTime?: boolean;
  onTimeWithoutDate?: () => void;
  vertical?: boolean;
  showYearDropdown?: boolean; // When true, shows a year dropdown for year selection
  yearDropdownItemNumber?: number; // Number of years to show in year dropdown
}

type TimeSegment = "hour" | "minute";

// Hour and minute are tracked separately so a partially entered time (one segment filled)
// can be displayed without clearing or auto-filling the other segment.
interface TimeDraft {
  hour: string;
  minute: string;
}

const EMPTY_TIME_DRAFT: TimeDraft = { hour: "", minute: "" };

const toTimeDraft = (time: string | null): TimeDraft => {
  if (!time) {
    return EMPTY_TIME_DRAFT;
  }
  const [hour, minute] = time.split(":");
  return { hour, minute };
};

const dateWithTime = (date: Date | string, time: string | null): Date => {
  if (!time) {
    // Date-only: read the LOCAL date parts, not toISOString (which shifts west of UTC)
    if (typeof date === "string") {
      const [y, m, d] = date.split("T")[0].split("-").map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }
  const result = new Date(date);
  const [hh, mm] = time.split(":").map(Number);
  result.setHours(hh, mm, 0, 0);
  return result;
};

const isSameCalendarDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// Allows the user to type dates like '2025 02 02' and have it parse out to the standard
// date format of '2025-02-02'
const parseDateInput = (raw: string): Date | null => {
  const stripped = raw.replaceAll(/[\s\-/.]/g, "");
  if (stripped.length !== 8 || !/^\d{8}$/.test(stripped)) {
    return null;
  }
  const year = Number.parseInt(stripped.substring(0, 4), 10);
  const month = Number.parseInt(stripped.substring(4, 6), 10);
  const day = Number.parseInt(stripped.substring(6, 8), 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
};

const getSegmentFromPickerDate = (date: Date, segment: TimeSegment): string =>
  (segment === "hour" ? date.getHours() : date.getMinutes()).toString().padStart(2, "0");

const handleTimeRawInput = (
  event: React.FocusEvent<HTMLInputElement>,
  segment: TimeSegment,
  onSegmentChange: (value: string) => void,
): void => {
  const digits = event.target.value.replaceAll(/\D/g, "");
  if (digits.length > 2) {
    event.preventDefault();
    const truncated = digits.slice(-2);
    event.target.value = truncated;
    const value = Number.parseInt(truncated, 10);
    const max = segment === "hour" ? 23 : 59;
    if (value >= 0 && value <= max) {
      onSegmentChange(truncated.padStart(2, "0"));
    }
  }
};

export const ValidationDatePicker: FC<ValidationDatePickerProps> = ({
  className,
  selectedDate,
  selectedTime = null,
  maxDate,
  minDate,
  onChange,
  id,
  classNamePrefix,
  errMsg,
  isDisabled,
  showPreviousMonths = true,
  showTimePicker = false,
  nullableTime = false,
  onTimeWithoutDate,
  vertical = false,
  showYearDropdown = false,
  yearDropdownItemNumber = null,
}) => {
  // Internal emit: when showTimePicker is enabled, callers pass (date, time).
  // Date-only callers use the simpler (date) => void signature; extra args are ignored at runtime.
  const emit = onChange as (date: Date, time: string | null) => void;
  const emitClear = () => (onChange as (date: Date | undefined) => void)(undefined);

  const displayDate = selectedDate ? dateWithTime(selectedDate, selectedTime) : undefined;

  const [timeDraft, setTimeDraft] = useState<TimeDraft>(() => toTimeDraft(selectedTime));

  const hourPickerRef = useRef<DatePicker>(null);
  const minutePickerRef = useRef<DatePicker>(null);
  // Scopes input lookups to this instance, since ids are not guaranteed unique on the page
  const timeContainerRef = useRef<HTMLDivElement>(null);

  // Keep the draft in sync with time changes made outside this component (e.g. loading or resetting the form).
  // A null time with only one segment filled is the partial state emitted by this component, so it is kept.
  useEffect(() => {
    if (selectedTime) {
      setTimeDraft(toTimeDraft(selectedTime));
    } else {
      setTimeDraft((prev) => (prev.hour && prev.minute ? EMPTY_TIME_DRAFT : prev));
    }
  }, [selectedTime]);

  // Non-nullable time pickers show 00:00 when no time is set (existing behaviour)
  const emptySegmentDate = nullableTime || !selectedDate ? undefined : new Date(0, 0, 0, 0, 0);
  // Time inputs stay blank when there is no date (existing behaviour)
  const hourSelected = selectedDate && timeDraft.hour ? new Date(0, 0, 0, Number(timeDraft.hour), 0) : emptySegmentDate;
  const minuteSelected =
    selectedDate && timeDraft.minute ? new Date(0, 0, 0, 0, Number(timeDraft.minute)) : emptySegmentDate;

  const handleDatePickerBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const rawValue = event.target.value;
    if (rawValue === "" && selectedDate) {
      emitClear();
    } else if (rawValue) {
      const parsed = parseDateInput(rawValue);
      // Blur fires whenever focus leaves the input — including when a consumer opens a confirmation
      // modal from onChange, at which point the input still shows the previously selected date.
      // Re-emitting that unchanged value clobbers the consumer's pending state, so only emit on a
      // genuine change.
      if (parsed && !(selectedDate && isSameCalendarDay(parsed, selectedDate))) {
        emit(parsed, selectedTime);
      }
    }
  };

  // Only emits a full time once both segments are filled; otherwise the parent sees no time.
  const updateTimeSegment = (segment: TimeSegment, value: string) => {
    if (!selectedDate) {
      if (onTimeWithoutDate) onTimeWithoutDate();
      return;
    }
    const nextDraft = { ...timeDraft, [segment]: value };
    setTimeDraft(nextDraft);
    if (nextDraft.hour && nextDraft.minute) {
      emit(selectedDate, `${nextDraft.hour}:${nextDraft.minute}`);
    } else if (selectedTime) {
      emit(selectedDate, null);
    }
  };

  // When focus leaves both time inputs: an hour on its own gets :00, minutes on their own are cleared.
  const handleTimeBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
      return;
    }
    if (timeDraft.hour && !timeDraft.minute) {
      updateTimeSegment("minute", "00");
    } else if (!timeDraft.hour && timeDraft.minute) {
      updateTimeSegment("minute", "");
    }
  };

  // Finds this instance's input for the given time segment
  const getTimeInput = (segment: TimeSegment): HTMLInputElement | null => {
    const inputId = CSS.escape(`${id}-${segment}`);
    const input = timeContainerRef.current?.querySelector(`#${inputId}`);
    return input instanceof HTMLInputElement ? input : null;
  };

  // Moves focus to the given time input, closing the other input's dropdown so the two don't overlap
  const focusTimeSegment = (segment: TimeSegment): HTMLInputElement | null => {
    const [leavingRef, enteringRef] =
      segment === "minute" ? [hourPickerRef, minutePickerRef] : [minutePickerRef, hourPickerRef];
    leavingRef.current?.setOpen(false);
    enteringRef.current?.setFocus();
    return getTimeInput(segment);
  };

  // Selects a clicked segment's value so typing replaces it rather than inserting into it.
  // Done on click rather than focus, since the mouseup after focusing would clear the selection.
  const selectTimeSegment = (segment: TimeSegment) => {
    getTimeInput(segment)?.select();
  };

  // Moves focus to the minute input once two valid hour digits are typed, so entry can continue uninterrupted.
  const advanceToMinuteIfHourComplete = (event: React.FocusEvent<HTMLInputElement>) => {
    const digits = event.target.value.replaceAll(/\D/g, "");
    if (selectedDate && digits.length === 2 && Number.parseInt(digits, 10) <= 23) {
      // Select any existing minutes so continued typing replaces them rather than appending
      focusTimeSegment("minute")?.select();
    }
  };

  // Moves on to the minutes after an hour is picked from the dropdown, mirroring typed entry.
  // The hour picker has shouldCloseOnSelect off so react-datepicker doesn't pull focus back to the hour input.
  const handleHourPickedFromList = () => {
    if (selectedDate) {
      focusTimeSegment("minute")?.select();
    } else {
      hourPickerRef.current?.setOpen(false);
    }
  };

  // Moves focus to the start of the minute input when pressing ArrowRight at the end of the hour input.
  const handleHourKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const input = event.target;
    if (
      event.key !== "ArrowRight" ||
      !(input instanceof HTMLInputElement) ||
      input.selectionStart !== input.value.length ||
      input.selectionEnd !== input.value.length
    ) {
      return;
    }
    event.preventDefault();
    focusTimeSegment("minute")?.setSelectionRange(0, 0);
  };

  // Moves focus back to the hour input when backspacing in an empty minute input, mirroring the forward advance,
  // or when pressing ArrowLeft at the start of the minute input.
  const handleMinuteKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    const isBackspaceOnEmpty = event.key === "Backspace" && input.value === "";
    const isArrowLeftAtStart = event.key === "ArrowLeft" && input.selectionStart === 0 && input.selectionEnd === 0;
    if (!isBackspaceOnEmpty && !isArrowLeftAtStart) {
      return;
    }
    // Prevents the browser from applying this key to the hour input once focus moves there
    event.preventDefault();
    const hourInput = focusTimeSegment("hour");
    // Place the cursor at the end so continued backspacing removes hour digits one at a time
    hourInput?.setSelectionRange(hourInput.value.length, hourInput.value.length);
  };

  const calculatedClass = errMsg === "" ? "" : "error-message";
  const calculatedBorderClass = errMsg === "" ? "" : "error-border";

  return (
    <>
      <div className={`comp-date-time-input ${vertical ? "d-flex flex-column" : ""}`}>
        <div className="d-flex flex-row gap-2">
          <div
            className={`d-flex comp-date-time-picker align-items-center ${calculatedBorderClass}`}
            style={vertical ? undefined : { maxWidth: "180px" }}
          >
            <i className="bi bi-calendar" />
            <DatePicker
              selected={displayDate}
              onChange={(date) => {
                if (date) {
                  emit(date, selectedTime);
                }
              }}
              onBlur={handleDatePickerBlur}
              placeholderText="yyyy-mm-dd"
              className={`${calculatedBorderClass} ${classNamePrefix}`}
              id={`${id}-date`}
              dateFormat="yyyy-MM-dd"
              {...(maxDate && { maxDate })}
              minDate={minDate}
              autoComplete="false"
              monthsShown={2}
              disabled={isDisabled}
              showIcon={false}
              showPreviousMonths={showPreviousMonths}
              showYearDropdown={showYearDropdown}
              scrollableYearDropdown={showYearDropdown}
              {...(yearDropdownItemNumber != null && { yearDropdownItemNumber })}
            />
          </div>

          {showTimePicker && (
            <div
              className={`d-flex comp-date-time-picker comp-date-time-picker-split align-items-center ${calculatedBorderClass}`}
              ref={timeContainerRef}
              onBlur={handleTimeBlur}
            >
              <i className="bi bi-clock" />
              <DatePicker
                id={`${id}-hour`}
                ref={hourPickerRef}
                onKeyDown={handleHourKeyDown}
                onInputClick={() => selectTimeSegment("hour")}
                selected={hourSelected}
                shouldCloseOnSelect={false}
                onChange={(date, event) => {
                  updateTimeSegment("hour", date ? getSegmentFromPickerDate(date, "hour") : "");
                  // A pick from the dropdown arrives without an event (typed entry passes one)
                  if (date && !event) {
                    handleHourPickedFromList();
                  }
                }}
                onChangeRaw={(event) => {
                  handleTimeRawInput(event, "hour", (value) => updateTimeSegment("hour", value));
                  advanceToMinuteIfHourComplete(event);
                }}
                showTimeSelect
                showTimeSelectOnly
                timeIntervals={60}
                timeCaption="Hour"
                timeFormat="HH"
                dateFormat="HH"
                placeholderText="HH"
                locale={enGB}
              />
              <span>:</span>
              <DatePicker
                id={`${id}-minute`}
                ref={minutePickerRef}
                onKeyDown={handleMinuteKeyDown}
                onInputClick={() => selectTimeSegment("minute")}
                selected={minuteSelected}
                onChange={(date) => {
                  updateTimeSegment("minute", date ? getSegmentFromPickerDate(date, "minute") : "");
                }}
                onChangeRaw={(event) => {
                  handleTimeRawInput(event, "minute", (value) => updateTimeSegment("minute", value));
                }}
                showTimeSelect
                showTimeSelectOnly
                // Note that we have to use custom css to hide the rest of the repeating minutes due to a lib limitation
                calendarClassName="minute-picker"
                timeIntervals={5}
                timeCaption="Min"
                timeFormat="mm"
                dateFormat="mm"
                placeholderText="mm"
                minTime={new Date(0, 0, 0, 0, 0)}
                maxTime={new Date(0, 0, 0, 0, 55)}
              />
            </div>
          )}
        </div>
      </div>
      <div className={calculatedClass}>{errMsg}</div>
    </>
  );
};
