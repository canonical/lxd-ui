import { useState, type FC } from "react";
import { Button, ContextualMenu } from "@canonical/react-components";

interface Props {
  options: string[];
  label: string;
  selectedOption?: string;
  onChange: (option: string) => void;
}

const DropdownSelect: FC<Props> = ({
  options,
  label,
  selectedOption,
  onChange,
}) => {
  const [selection, setSelection] = useState<string>();
  const activeOption = selectedOption ?? selection ?? options[0];

  return (
    <div className="u-flex">
      <span>{label}</span>
      <ContextualMenu
        toggleLabel={activeOption ?? "Nothing selected"}
        toggleAppearance="base"
        toggleClassName="u-no-margin--bottom dropdown-select-button"
        toggleDisabled={options.length === 0}
        toggleProps={{
          "aria-label": `${label}: ${activeOption ?? "Nothing selected"}`,
        }}
        position="left"
        hasToggleIcon
        title={label}
      >
        {(close: () => void) => (
          <span>
            {options.map((option) => (
              <Button
                key={option}
                type="button"
                className="p-contextual-menu__link"
                aria-pressed={option === activeOption}
                onClick={() => {
                  setSelection(option);
                  onChange(option);
                  close();
                }}
                dense
              >
                {option}
              </Button>
            ))}
          </span>
        )}
      </ContextualMenu>
    </div>
  );
};

export default DropdownSelect;
