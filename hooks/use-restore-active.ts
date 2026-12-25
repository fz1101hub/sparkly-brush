import { useSyncExternalStore } from "react";

import { isRestoreOperationActive, subscribeRestoreOperation } from "@/lib/history-operation";

/**
 * True while a backup is being restored. Settings come back before the history: whatever derives
 * lasting records from both must wait, or it would save the old child's results in the new data.
 */
export function useRestoreActive(): boolean {
  return useSyncExternalStore(subscribeRestoreOperation, isRestoreOperationActive, isRestoreOperationActive);
}
