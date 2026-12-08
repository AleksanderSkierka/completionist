import {
  useCallback,
  useEffect,
  useState,
} from "react";

const REFRESH_INTERVAL = 60_000;

export function useSocialAccessRefresh() {
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => {
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    let lastRefresh = Date.now();

    function revalidate(force = false) {
      if (document.visibilityState !== "visible") {
        return;
      }

      const now = Date.now();

      if (
        !force &&
        now - lastRefresh < REFRESH_INTERVAL
      ) {
        return;
      }

      lastRefresh = now;
      refresh();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        revalidate(true);
      }
    }

    function handleOnline() {
      revalidate(true);
    }

    const interval = window.setInterval(
      () => revalidate(),
      REFRESH_INTERVAL
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    window.addEventListener(
      "online",
      handleOnline
    );

    return () => {
      window.clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      window.removeEventListener(
        "online",
        handleOnline
      );
    };
  }, [refresh]);

  return {
    revision,
    refresh,
  };
}