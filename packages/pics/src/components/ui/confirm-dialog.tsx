import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button } from "./button";
import {
  ModalActions,
  ModalBody,
  ModalPanel,
  ModalRoot,
  ModalTitle,
} from "./modal";

export type ConfirmOptions = {
  message: string;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
};

type ConfirmRequest = ConfirmOptions & {
  resolve: (accepted: boolean) => void;
};

type ConfirmContextValue = {
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
  confirmOpen: boolean;
};

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

const toOptions = (input: ConfirmOptions | string): ConfirmOptions =>
  typeof input === "string" ? { message: input } : input;

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ConfirmRequest | null>(null);
  const queueRef = useRef<ConfirmRequest[]>([]);

  const pump = useCallback(() => {
    setActive((current) => current ?? queueRef.current.shift() ?? null);
  }, []);

  const confirm = useCallback(
    (input: ConfirmOptions | string): Promise<boolean> =>
      new Promise((resolve) => {
        queueRef.current.push({ ...toOptions(input), resolve });
        pump();
      }),
    [pump],
  );

  const settle = useCallback((accepted: boolean) => {
    setActive((current) => {
      current?.resolve(accepted);
      return null;
    });
  }, []);

  useEffect(() => {
    if (active == null && queueRef.current.length > 0) pump();
  }, [active, pump]);

  const value = useMemo(
    () => ({ confirm, confirmOpen: active != null }),
    [confirm, active],
  );

  const title = active?.title ?? "Confirm";
  const confirmLabel = active?.confirmLabel ?? "OK";
  const cancelLabel = active?.cancelLabel ?? "Cancel";
  const confirmVariant = active?.variant === "danger" ? "danger" : "primary";

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {active != null && (
        <ModalRoot
          className="confirm-modal"
          onBackdropClick={() => settle(false)}
        >
          <ModalPanel
            onEscape={() => settle(false)}
            aria-labelledby="confirm-title"
          >
            <ModalTitle id="confirm-title">{title}</ModalTitle>
            <ModalBody>
              <p className="confirm-modal__message">{active.message}</p>
            </ModalBody>
            <ModalActions>
              <Button
                type="button"
                variant="secondary"
                onClick={() => settle(false)}
              >
                {cancelLabel}
              </Button>
              <Button
                type="button"
                variant={confirmVariant}
                autoFocus
                onClick={() => settle(true)}
              >
                {confirmLabel}
              </Button>
            </ModalActions>
          </ModalPanel>
        </ModalRoot>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within a ConfirmProvider");
  }
  return ctx;
}
