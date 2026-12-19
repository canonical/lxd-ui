import type { FC } from "react";
import classnames from "classnames";

interface Props {
  percentage: number;
  className?: string;
  label?: string;
}

const ProgressBar: FC<Props> = ({
  percentage,
  className,
  label = "Progress",
}: Props) => {
  return (
    <div
      className={classnames("p-progress-bar", className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
    >
      <div className="progress-bar-fill" style={{ width: `${percentage}%` }} />
    </div>
  );
};

export default ProgressBar;
