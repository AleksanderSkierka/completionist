import { useContext } from "react";

import {
  ProfileContext,
} from "../context/ProfileContext";

export function useProfile() {
  const context = useContext(ProfileContext);

  if (!context) {
    throw new Error(
      "useProfile musi być używany " +
      "wewnątrz ProfileProvider."
    );
  }

  return context;
}