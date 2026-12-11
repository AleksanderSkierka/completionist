import { useContext } from "react";

import {
  MessengerContext,
} from "../context/MessengerContext";

export function useMessenger() {
  const context = useContext(
    MessengerContext
  );

  if (!context) {
    throw new Error(
      "useMessenger requires MessengerProvider."
    );
  }

  return context;
}