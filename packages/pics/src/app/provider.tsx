import type { ReactNode } from "react";
import { ActivityProvider } from "@/components/activity/activity-provider";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";
import { ToastProvider } from "@/components/ui/toast";

/** Global providers for the authenticated shell (activity WebSocket, toasts, etc.). */
export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <ActivityProvider>
      <ConfirmProvider>
        <ToastProvider>{children}</ToastProvider>
      </ConfirmProvider>
    </ActivityProvider>
  );
}
