import { MainTable } from "@canonical/react-components";
import DetailsList, { type Detail } from "components/DetailsList";
import { useIsScreenBelow } from "context/useIsScreenBelow";
import type { FC } from "react";

interface Props {
  details: Detail[];
  caption: string;
}

export const detailsListBreakpoint = 1090;

const DetailsTable: FC<Props> = ({ details, caption }) => {
  const isListView = useIsScreenBelow(detailsListBreakpoint);

  if (isListView) {
    return <DetailsList details={details} caption={caption} />;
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
