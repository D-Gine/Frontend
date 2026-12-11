import Dropdown from "../../DropDown/Dropdown";
import type { ChooserProps } from "./types";

export default function DropdownChooser({ options, value, onChange }: ChooserProps) {
  return (
    <Dropdown
      current_value={value as never}
      value_list={options.map((o) => o.raw) as never}
      onChange={onChange}
    />
  );
}