import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Outlet } from "react-router-dom";

import { sessionQueryKey } from "../queries/session-query";

export function AuthRoot() {
  const queryClient = useQueryClient();

  useEffect(() => {
    // The browser may show this page again from its back/forward cache after
    // the session ended. Forget the kept session so protected pages hide at
    // once and ask the back end again.
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        void queryClient.resetQueries({ queryKey: sessionQueryKey });
      }
    }

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [queryClient]);

  return <Outlet />;
}
