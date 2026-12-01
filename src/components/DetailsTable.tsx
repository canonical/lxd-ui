import { MainTable } from "@canonical/react-components";
import { useIsScreenBelow } from "context/useIsScreenBelow";
import type { FC, ReactNode } from "react";

type Detail = (
  | { label: string; id?: string }
  | { label: Exclude<ReactNode, string>; id: string }
) & { value: ReactNode };

interface Props {
  details: Detail[];
  caption: string;
}

const DetailsTable: FC<Props> = ({ details, caption }) => {
  const isListView = useIsScreenBelow(1090);

  if (isListView) {
    return (
      <dl className="details-list" aria-label={caption}>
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
  }

  return (
    <MainTable
      className="details-table"
      hiddenCaption={caption}
      headers={details.map(({ label }) => ({ content: label, scope: "col" }))}
      rows={[{ columns: details.map(({ value }) => ({ content: value })) }]}
    />
  );
};

export default DetailsTable;
