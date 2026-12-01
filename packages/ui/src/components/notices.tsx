import css from "./notices.module.css";
import type { ReactNode } from "react";
import { Toast } from "@base-ui/react/toast";
import { Icon, type IconName } from "./icons";
import { noticeManager, type NoticeVariant } from "../lib/notices";

const styles = {
  success: css.success,
  warning: css.warning,
  error: css.error,
} satisfies Record<NoticeVariant, string>;

const VARIANT_ICONS = {
  success: "check_circle",
  warning: "warning",
  error: "error",
} as const satisfies Record<NoticeVariant, IconName>;

const NoticeIcon = ({ variant }: { variant: NoticeVariant }) => (
  <Icon name={VARIANT_ICONS[variant]} size="md" filled className={css.icon} />
);

const NoticeViewport = () => {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport aria-label="操作結果の通知" className={css.viewport}>
        {toasts.map((toast) => {
          const variant =
            toast.type === "warning" || toast.type === "error" ? toast.type : "success";
          return (
            <Toast.Root
              key={toast.id}
              toast={toast}
              swipeDirection={["up", "right"]}
              className={`${css.toast} ${styles[variant]}`}
            >
              <Toast.Content className={css.content}>
                <div className={css.header}>
                  <NoticeIcon variant={variant} />
                  <Toast.Title className={css.title} />
                  <Toast.Close aria-label="通知を閉じる" className={css.close}>
                    <Icon name="close" size="xs" />
                  </Toast.Close>
                </div>
                <Toast.Description className={css.description} />
              </Toast.Content>
            </Toast.Root>
          );
        })}
      </Toast.Viewport>
    </Toast.Portal>
  );
};

export const NoticeProvider = ({ children }: { children: ReactNode }) => (
  <Toast.Provider toastManager={noticeManager} limit={Infinity}>
    {children}
    <NoticeViewport />
  </Toast.Provider>
);
