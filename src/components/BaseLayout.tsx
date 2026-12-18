import type { FC, ReactNode } from "react";
import { AppMain, Panel } from "@canonical/react-components";

interface Props {
  title: string | ReactNode;
  titleLabel?: string;
  controls?: ReactNode;
  children: ReactNode;
  mainClassName?: string;
  contentClassName?: string;
}

const BaseLayout: FC<Props> = ({
  title,
  titleLabel,
  controls,
  children,
  mainClassName,
  contentClassName,
}: Props) => {
  return (
    <AppMain className={mainClassName} id="main-content">
      <Panel
        {...(titleLabel === undefined
          ? { title, controls }
          : {
              header: (
                <div className="p-panel__header">
                  <h4 className="p-panel__title" aria-label={titleLabel}>
                    {title}
                  </h4>
                  <div className="p-panel__controls">{controls}</div>
                </div>
              ),
            })}
        wrapContent
        contentClassName={contentClassName}
      >
        {children}
      </Panel>
    </AppMain>
  );
};

export default BaseLayout;
