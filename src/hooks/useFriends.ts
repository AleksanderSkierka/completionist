import { useContext } from "react";

import {
  FriendsContext,
} from "../context/FriendsContext";

export function useFriends() {
  const context = useContext(FriendsContext);

  if (!context) {
    throw new Error(
      "useFriends musi być używany " +
      "wewnątrz FriendsProvider."
    );
  }

  return context;
}