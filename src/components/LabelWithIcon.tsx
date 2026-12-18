import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  type FC,
  type ReactElement,
  type ReactNode,
} from "react";

interface Props {
  children: ReactNode;
  icon: ReactNode;
}

// Inspect text only in native markup and fragments. Custom components and
// portals are opaque: keep them intact and group them with the icon as a unit.
const canSplit = (
  node: ReactNode,
): node is ReactElement<{ children?: ReactNode }> =>
  isValidElement<{ children?: ReactNode }>(node) &&
  (typeof node.type === "string" || node.type === Fragment);

const labelText = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number") {
        return String(child);
      }
      if (canSplit(child)) {
        return labelText(child.props.children);
      }
      return "\uFFFC";
    })
    .join("");

// Split only the element crossing the boundary, retaining its markup and props.
const splitLabel = (
  node: ReactNode,
  offset: number,
): [ReactNode[], ReactNode[]] => {
  const before: ReactNode[] = [];
  const after: ReactNode[] = [];

  Children.toArray(node).forEach((child) => {
    const length = labelText(child).length;
    if (offset <= 0) {
      after.push(child);
    } else if (offset >= length) {
      before.push(child);
    } else if (typeof child === "string" || typeof child === "number") {
      before.push(String(child).slice(0, offset));
      after.push(String(child).slice(offset));
    } else if (canSplit(child)) {
      const [start, end] = splitLabel(child.props.children, offset);
      before.push(cloneElement(child, undefined, start));
      after.push(cloneElement(child, undefined, end));
    }
    offset -= length;
  });

  return [before, after];
};

const LabelWithIcon: FC<Props> = ({ children, icon }) => {
  // Use breakable whitespace, not \s: NBSP-connected words must stay together.
  // Trailing whitespace belongs to the final word and is preserved verbatim.
  const text = labelText(children);
  const lastWord = /[^ \t\r\n\f]+[ \t\r\n\f]*$/.exec(text);
  const [before, last] = splitLabel(children, lastWord?.index ?? 0);

  return (
    <>
      {before}
      <span className="u-nowrap">
        {last}
        {icon}
      </span>
    </>
  );
};

export default LabelWithIcon;
