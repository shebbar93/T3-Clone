import { isElectron } from "~/env";
import { useOwnerWindow } from "~/lib/ownerWindow";

export const useGlassEnabled = () => {
  const view = useOwnerWindow();
  return isElectron && view === window;
};
