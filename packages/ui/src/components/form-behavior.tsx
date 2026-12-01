import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useBlocker } from "react-router-dom";
import { Button } from "./button";
import styles from "./form-behavior.module.css";

export type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: "primary" | "danger";
  loading?: boolean;
  onConfirm: () => void;
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "キャンセル",
  confirmVariant = "primary",
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && loading) return;
        onOpenChange(nextOpen);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={styles.backdrop} />
        <AlertDialog.Viewport className={styles.viewport}>
          <AlertDialog.Popup className={styles.dialog}>
            <AlertDialog.Title className={styles.title}>{title}</AlertDialog.Title>
            {description != null && (
              <AlertDialog.Description className={styles.description}>
                {description}
              </AlertDialog.Description>
            )}
            <div className={styles.actions}>
              <Button
                type="button"
                variant="outline-variant"
                disabled={loading}
                onClick={() => onOpenChange(false)}
              >
                {cancelLabel}
              </Button>
              <Button type="button" variant={confirmVariant} loading={loading} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function useUnsavedChanges(
  isDirty: () => boolean,
  isPending: () => boolean,
  saved: RefObject<boolean>,
) {
  const [discard, setDiscard] = useState<(() => void) | null>(null);
  const blockedDuringSave = useRef(false);
  const blocker = useBlocker(() => {
    if (saved.current) return false;
    blockedDuringSave.current = isPending();
    return blockedDuringSave.current || isDirty();
  });

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!saved.current && (isDirty() || isPending())) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, isPending, saved]);

  const blocked = blocker.state === "blocked";
  const confirmNavigation = blocked && !blockedDuringSave.current;
  useEffect(() => {
    if (blocker.state === "blocked" && blockedDuringSave.current) {
      blocker.reset();
      blockedDuringSave.current = false;
    }
  }, [blocker]);

  const close = () => {
    if (blocker.state === "blocked") blocker.reset();
    setDiscard(null);
  };

  return {
    cancel: (action: () => void) => {
      if (isPending()) return;
      if (isDirty()) setDiscard(() => action);
      else action();
    },
    confirmation: (
      <ConfirmDialog
        open={confirmNavigation || discard !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title="入力内容を破棄しますか？"
        description="保存していない変更が失われます。"
        cancelLabel="入力を続ける"
        confirmLabel="破棄する"
        confirmVariant="danger"
        onConfirm={() => {
          if (blocker.state === "blocked") blocker.proceed();
          else discard?.();
          setDiscard(null);
        }}
      />
    ),
  };
}

export function focusFirstInvalidField(form: HTMLFormElement) {
  requestAnimationFrame(() => {
    if (!form.isConnected) return;
    const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
    invalid?.closest("details")?.setAttribute("open", "");
    invalid?.focus({ preventScroll: true });
    invalid?.scrollIntoView({ block: "center" });
  });
}

export function FormNotice({ message, warning = false }: { message: string; warning?: boolean }) {
  return (
    <p className={warning ? styles.warning : styles.error} role={warning ? "status" : "alert"}>
      {message}
    </p>
  );
}
