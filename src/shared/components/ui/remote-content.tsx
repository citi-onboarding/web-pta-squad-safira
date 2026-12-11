import type { ReactNode } from "react";

import { ErrorState } from "./error-state";
import { LoadingState } from "./loading-state";

type RemoteContentProps<Data> = {
  // The server data; undefined until it arrives.
  data: Data | undefined;
  isFetching: boolean;
  isError: boolean;
  loadingLabel: string;
  errorMessage: string;
  onRetry: () => void;
  children: (data: Data) => ReactNode;
};

// The loading and error states of a region that shows server data
// (DESIGN.md, "States"). Data kept on screen while it refreshes stays shown.
export function RemoteContent<Data>({
  data,
  isFetching,
  isError,
  loadingLabel,
  errorMessage,
  onRetry,
  children,
}: RemoteContentProps<Data>) {
  if (data !== undefined) {
    return children(data);
  }
  // A paused or disabled query has not failed: it still waits.
  return isError && !isFetching ? (
    <ErrorState message={errorMessage} onRetry={onRetry} />
  ) : (
    <LoadingState label={loadingLabel} />
  );
}
