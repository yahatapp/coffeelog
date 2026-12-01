import { Dialog } from "@base-ui/react/dialog";
import { Icon } from "@yahatapp/ui";
import { useState, type RefObject } from "react";
import styles from "./image-preview.module.css";

export type ImagePreviewItem = {
  url: string;
  label: string;
  download?: string;
};

export const ImagePreview = ({
  preview,
  returnFocus,
  onClose,
}: {
  preview: ImagePreviewItem | null;
  returnFocus?: RefObject<HTMLElement | null>;
  onClose: () => void;
}) => {
  const [rendered, setRendered] = useState<ImagePreviewItem | null>(preview);
  if (preview && preview !== rendered) {
    setRendered(preview);
  }
  const active = preview ?? rendered;

  return (
    <Dialog.Root
      open={Boolean(preview)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) setRendered(null);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={styles.backdrop} />
        <Dialog.Viewport className={styles.viewport}>
          <Dialog.Popup data-image-preview className={styles.popup} finalFocus={returnFocus}>
            {active && (
              <>
                <div className={styles.imageArea}>
                  <img src={active.url} alt={active.label} className={styles.image} />
                </div>
                {active.download && (
                  <a href={active.url} download={active.download} className={styles.download}>
                    <Icon name="download" size="md" />
                    写真をダウンロード
                  </a>
                )}
                <header className={styles.header}>
                  <Dialog.Title className={styles.title}>{active.label}</Dialog.Title>
                  <Dialog.Close className={styles.close} aria-label="プレビューを閉じる">
                    <Icon name="close" size="lg" />
                  </Dialog.Close>
                </header>
              </>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
