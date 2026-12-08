import { createContext, useContext } from "react";
export const WorkspaceContext = createContext(null);
export const useWorkspace = () => useContext(WorkspaceContext);
export function navigate(path) {
  window.location.hash = "/" + path;
}
