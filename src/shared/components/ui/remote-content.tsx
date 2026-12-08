import type { ReactNode } from "react";

import { ErrorState } from "./error-state";
import { LoadingState } from "./loading-state";

type RemoteContentProps<Data> = {
  // The server data; undefined until it arrives.
  data: Data | undefined;
  isFetching: boolean;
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
  loadingLabel,
  errorMessage,
  onRetry,
  children,
}: RemoteContentProps<Data>) {
  if (data !== undefined) {
    return children(data);
  }
  return isFetching ? (
    <LoadingState label={loadingLabel} />
  ) : (
    <ErrorState message={errorMessage} onRetry={onRetry} />
  );
}
