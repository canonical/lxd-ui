import type { FC } from "react";
import { Button, Modal } from "@canonical/react-components";
import { useModal } from "context/useModal";
import type { ReplicatorRunStep } from "util/replicator";

interface Props {
  instanceName: string;
  step: ReplicatorRunStep;
  error: string;
}

const STEP_NAMES: Record<ReplicatorRunStep, string> = {
  snapshot: "Snapshot",
  copy: "Copy",
  restore: "Restore",
};

const ReplicatorRunStepError: FC<Props> = ({ instanceName, step, error }) => {
  const { showModal, hideModal } = useModal();
  const title = `${STEP_NAMES[step]} failed: ${instanceName}`;

  return (
    <Button
      type="button"
      appearance="link"
      className="replicator-run__error-link u-no-margin--bottom"
      aria-label={`See error for ${instanceName}: ${STEP_NAMES[step]}`}
      onClick={(event) => {
        showModal(
          <Modal close={hideModal} title={title}>
            <p className="u-no-margin--bottom">{error}</p>
          </Modal>,
          event,
        );
      }}
    >
      See error
    </Button>
  );
};

export default ReplicatorRunStepError;
