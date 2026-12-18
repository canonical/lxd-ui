import type { FC, ReactNode } from "react";
import classnames from "classnames";

export type Detail = (
  | { label: string; id?: string }
  | { label: Exclude<ReactNode, string>; id: string }
) & { value: ReactNode };

interface Props {
  details: Detail[];
  caption: string;
  className?: string;
}

const DetailsList: FC<Props> = ({ details, caption, className }) => {
  return (
    <dl className={classnames("details-list", className)} aria-label={caption}>
      {details.map(({ id, label, value }) => (
        <div
          key={typeof label === "string" ? (id ?? label) : id}
          className="details-list-row"
        >
          <dt className="u-text--muted u-no-padding u-no-margin">{label}</dt>
          <dd className="u-no-padding u-no-margin">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

export default DetailsList;
