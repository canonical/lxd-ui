import type { FC } from "react";
import {
  Button,
  CheckboxInput,
  ContextualMenu,
} from "@canonical/react-components";

interface StatusFilterOption {
  value: string;
  label: string;
}

interface Props {
  options: StatusFilterOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

const ReplicatorRunStatusFilter: FC<Props> = ({
  options,
  selected,
  onChange,
}) => {
  const selectedOptions = options.filter((option) =>
    selected.includes(option.value),
  );
  const summary =
    selectedOptions.length === 0 || selectedOptions.length === options.length
      ? "All"
      : selectedOptions.map((option) => option.label).join(", ");

  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    );
  };

  return (
    <div className="replicator-run-table-filter">
      <span aria-hidden="true">Instance status:</span>
      <ContextualMenu
        position="left"
        hasToggleIcon
        toggleAppearance="base"
        toggleClassName="u-no-margin--bottom"
        toggleLabel={summary}
        toggleProps={{
          "aria-label": `Instance status: ${summary}`,
          "aria-haspopup": "dialog",
          dense: true,
        }}
        dropdownProps={{
          role: "dialog",
          "aria-label": "Filter instances by status",
        }}
      >
        <div className="replicator-run-status-filter-menu">
          {options.map((option) => (
            <CheckboxInput
              key={option.value}
              label={option.label}
              checked={selected.includes(option.value)}
              onChange={() => {
                toggle(option.value);
              }}
            />
          ))}
          <Button
            appearance="base"
            dense
            className="u-no-margin--bottom"
            disabled={selected.length === 0}
            onClick={() => {
              onChange([]);
            }}
          >
            Clear
          </Button>
        </div>
      </ContextualMenu>
    </div>
  );
};

export default ReplicatorRunStatusFilter;
