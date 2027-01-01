import type { FC } from "react";
import { Button, MainTable } from "@canonical/react-components";
import type { NetworkAclRuleFormValues } from "types/forms/networkAcl";
import { capitalizeFirstLetter } from "util/helpers";
import DsIcon from "components/DsIcon";
import { wrapIpv6 } from "util/ipv6";

interface Props {
  editRestriction?: string;
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
  rules: Partial<Omit<NetworkAclRuleFormValues, "direction">>[];
}

const NetworkAclRuleTable: FC<Props> = ({
  editRestriction,
  onEdit,
  onRemove,
  rules,
}) => {
  const getPeer = (address?: string, port?: string) => {
    const peer = address ?? "*";
    return port ? `${wrapIpv6(peer)}:${port}` : peer;
  };

  return (
    <MainTable
      className="network-acl-rule-table"
      responsive
      sortable
      headers={[
        { content: "Action", sortKey: "action" },
        { content: "Protocol", sortKey: "protocol" },
        { content: "State", sortKey: "state" },
        { content: "Description", sortKey: "description" },
        { content: "Source", sortKey: "source" },
        { content: "Destination", sortKey: "destination" },
        { content: "" },
      ]}
      rows={rules.map((rule, index) => {
        const source = getPeer(rule.source, rule.source_port);
        const destination = getPeer(rule.destination, rule.destination_port);

        return {
          className: "u-row",
          columns: [
            {
              content: capitalizeFirstLetter(rule.action ?? ""),
              role: "rowheader",
              "aria-label": "Action",
            },
            {
              content: `${(rule.protocol ?? "").length === 0 ? "Any" : rule.protocol?.toUpperCase()}`,
              role: "cell",
              "aria-label": "Protocol",
            },
            {
              content: capitalizeFirstLetter(rule.state ?? ""),
              role: "cell",
              "aria-label": "State",
            },
            {
              content: rule.description,
              role: "cell",
              "aria-label": "Description",
            },
            {
              content: source,
              role: "cell",
              "aria-label": "Source",
            },
            {
              content: destination,
              role: "cell",
              "aria-label": "Destination",
            },
            {
              content: (
                <>
                  <Button
                    onClick={() => {
                      onEdit(index);
                    }}
                    dense
                    type="button"
                    hasIcon
                    appearance="base"
                    disabled={!!editRestriction}
                    title={
                      "Edit rule" +
                      (editRestriction ? ` - ${editRestriction}` : "")
                    }
                  >
                    <DsIcon icon="edit" />
                  </Button>
                  <Button
                    onClick={() => {
                      onRemove(index);
                    }}
                    dense
                    type="button"
                    hasIcon
                    appearance="base"
                    disabled={!!editRestriction}
                    title={
                      "Remove rule" +
                      (editRestriction ? ` - ${editRestriction}` : "")
                    }
                  >
                    <DsIcon icon="delete" />
                  </Button>
                </>
              ),
              role: "cell",
              className: "actions u-align--right",
            },
          ],
          sortData: {
            action: rule.action,
            protocol: rule.protocol,
            state: rule.state,
            description: rule.description,
            source: source,
            destination: destination,
          },
        };
      })}
    />
  );
};

export default NetworkAclRuleTable;
