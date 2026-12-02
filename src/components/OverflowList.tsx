import { Fragment, type FC, type ReactNode } from "react";
import { ContextualMenu } from "@canonical/react-components";
import classnames from "classnames";
import { capitalizeFirstLetter } from "util/helpers";

interface Item {
  key: string;
  content: ReactNode;
}

interface Props {
  items: Item[];
  label: string;
  collapseAbove?: number;
  className?: string;
}

const OverflowList: FC<Props> = ({
  items,
  label,
  collapseAbove = 1,
  className,
}) => {
  const wrapperClassName = classnames("overflow-list", className);

  if (items.length <= collapseAbove) {
    return (
      <div className={wrapperClassName}>
        {items.map((item) => (
          <Fragment key={item.key}>{item.content}</Fragment>
        ))}
      </div>
    );
  }

  const [first, ...hidden] = items;

  return (
    <div className={wrapperClassName}>
      {first.content}
      <ContextualMenu
        position="left"
        scrollOverflow
        toggleAppearance="base"
        toggleClassName="overflow-list__toggle u-no-margin--bottom u-text--muted"
        toggleLabel={`+${hidden.length}`}
        toggleProps={{
          "aria-label": `Show ${hidden.length} more ${label}`,
          "aria-haspopup": "dialog",
          dense: true,
          small: true,
        }}
        dropdownProps={{
          role: "dialog",
          "aria-label": capitalizeFirstLetter(label),
        }}
        dropdownClassName="overflow-list__menu"
      >
        <ul className="p-list u-no-margin--bottom">
          {hidden.map((item) => (
            <li key={item.key} className="p-list__item overflow-list__item">
              {item.content}
            </li>
          ))}
        </ul>
      </ContextualMenu>
    </div>
  );
};

export default OverflowList;
