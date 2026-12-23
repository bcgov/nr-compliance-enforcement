import { FC } from "react";
import { CompInput } from "@/app/components/common/comp-input";
import { formatPostalCode } from "@/app/common/postal-code-utils";

interface PostalCodeInputProps {
  id: string;
  divid: string;
  value?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  inputClass?: string;
  disabled?: boolean;
}

// Formats as the user types: uppercases letters and adds the middle space, so the value is always saved as A1A 1A1
export const PostalCodeInput: FC<PostalCodeInputProps> = ({
  id,
  divid,
  value,
  onChange,
  onBlur,
  error,
  inputClass = "comp-form-control",
  disabled,
}) => (
  <CompInput
    id={id}
    divid={divid}
    type="input"
    inputClass={inputClass}
    value={formatPostalCode(value)}
    error={error}
    maxLength={7}
    onChange={(evt: any) => onChange(formatPostalCode(evt?.target?.value))}
    onBlur={onBlur}
    placeholder="A1A 1A1"
    disabled={disabled}
  />
);
