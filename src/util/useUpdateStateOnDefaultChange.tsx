import { useState } from "react";

/**
 * Calls updateState with the new default whenever defaultValue changes
 * between renders, so state seeded from a prop follows that prop.
 */
export const useUpdateStateOnDefaultChange = <T,>(
  defaultValue: T,
  updateState: (value: T) => void,
): void => {
  const [prevDefault, setPrevDefault] = useState(defaultValue);
  if (defaultValue !== prevDefault) {
    setPrevDefault(defaultValue);
    updateState(defaultValue);
  }
};
