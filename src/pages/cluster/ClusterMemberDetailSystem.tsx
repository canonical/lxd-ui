import type { FC } from "react";
import type { LxdResources } from "types/resources";
import { formatSeconds } from "util/seconds";
import type { LxdClusterMemberState } from "types/cluster";
import { useSettings } from "context/useSettings";

interface Props {
  resources: LxdResources;
  state?: LxdClusterMemberState;
}

const ClusterMemberDetailSystem: FC<Props> = ({ resources, state }) => {
  const { data: settings } = useSettings();
  // all members of a cluster share the cluster certificate
  const certificateFingerprint = settings?.environment?.certificate_fingerprint;

  return (
    <table>
      <tbody>
        {state && (
          <>
            <tr>
              <th className="u-text--muted">Uptime</th>
              <td>
                {state?.sysinfo.uptime
                  ? formatSeconds(state?.sysinfo.uptime)
                  : "-"}
              </td>
            </tr>
            <tr>
              <th className="u-text--muted">Load averages</th>
              <td>{state?.sysinfo.load_averages.join(" ")}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Processes</th>
              <td>{state?.sysinfo.processes}</td>
            </tr>
          </>
        )}
        <tr>
          <th className="u-text--muted">UUID</th>
          <td>{resources?.system.uuid}</td>
        </tr>
        <tr>
          <th className="u-text--muted">Vendor</th>
          <td>{resources?.system.vendor}</td>
        </tr>
        <tr>
          <th className="u-text--muted">Product</th>
          <td>{resources?.system.product}</td>
        </tr>
        <tr>
          <th className="u-text--muted">Family</th>
          <td>{resources?.system.family || "N/A"}</td>
        </tr>
        <tr>
          <th className="u-text--muted">Version</th>
          <td>{resources?.system.version}</td>
        </tr>
        <tr>
          <th className="u-text--muted">SKU</th>
          <td>{resources?.system.sku || "N/A"}</td>
        </tr>
        <tr>
          <th className="u-text--muted">Type</th>
          <td>{resources?.system.type}</td>
        </tr>

        {/* Firmware section */}
        {resources?.system.firmware && (
          <>
            <tr>
              <th className="u-text--muted">Firmware vendor</th>
              <td>{resources.system.firmware.vendor}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Firmware date</th>
              <td>{resources.system.firmware.date}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Firmware version</th>
              <td>{resources.system.firmware.version}</td>
            </tr>
          </>
        )}

        {/* Chassis section */}
        {resources?.system.chassis && (
          <>
            <tr>
              <th className="u-text--muted">Chassis vendor</th>
              <td>{resources.system.chassis.vendor}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Chassis type</th>
              <td>{resources.system.chassis.type}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Chassis serial</th>
              <td>{resources.system.chassis.serial || "N/A"}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Chassis version</th>
              <td>{resources.system.chassis.version || "N/A"}</td>
            </tr>
          </>
        )}

        {/* Motherboard section */}
        {resources?.system.motherboard && (
          <>
            <tr>
              <th className="u-text--muted">Motherboard vendor</th>
              <td>{resources.system.motherboard.vendor}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Motherboard product</th>
              <td>{resources.system.motherboard.product}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Motherboard serial</th>
              <td>{resources.system.motherboard.serial || "N/A"}</td>
            </tr>
            <tr>
              <th className="u-text--muted">Motherboard version</th>
              <td>{resources.system.motherboard.version || "N/A"}</td>
            </tr>
          </>
        )}

        {certificateFingerprint && (
          <tr>
            <th className="u-text--muted">Certificate fingerprint</th>
            <td className="u-break-all">{certificateFingerprint}</td>
          </tr>
        )}
      </tbody>
    </table>
  );
};

export default ClusterMemberDetailSystem;
