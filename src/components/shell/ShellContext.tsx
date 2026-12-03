"use client";
import { createContext, useContext } from "react";

export type ShellApi = {
  openSearch: () => void;
  /** Open the appearance / lock sheet (phone). */
  openSettings: () => void;
  /** Create a note (optionally inside a folder) and open it. */
  newNote: (folderId?: string | null) => void;
};

export const ShellContext = createContext<ShellApi>({ openSearch: () => {}, openSettings: () => {}, newNote: () => {} });
export const useShell = () => useContext(ShellContext);
