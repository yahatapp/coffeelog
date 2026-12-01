import { useEffect, useId, useRef, useState } from "react";
import { Button, Icon } from "@yahatapp/ui";
import { ImagePreview } from "./ImagePreview";
import { analytics } from "@/lib/analytics";
import styles from "./image-picker.module.css";

export type SelectedImage = { file: File; previewUrl: string };

export const ImagePicker = ({
  images,
  onChange,
  onError,
  maxImages = 5,
}: {
  images: SelectedImage[];
  onChange: (images: SelectedImage[]) => void;
  onError: (message: string | null) => void;
  maxImages?: number;
}) => {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const imagesRef = useRef(images);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(
    () => () => imagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl)),
    [],
  );

  const select = (files: FileList | null) => {
    if (!files) return;
    onError(null);
    const available = Math.max(0, maxImages - images.length);
    if (files.length > available) onError("写真は1つの記録につき5枚までです。");
    const additions = Array.from(files)
      .slice(0, available)
      .map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    if (additions.length > 0) analytics.trackEvent("photo_add");
    onChange([...images, ...additions]);
  };

  const remove = (index: number) => {
    onError(null);
    URL.revokeObjectURL(images[index].previewUrl);
    onChange(images.toSpliced(index, 1));
  };

  const preview = previewIndex === null ? null : images[previewIndex];

  return (
    <section className={styles.root} aria-labelledby={`${id}-heading`}>
      <div className={styles.header}>
        <h2 id={`${id}-heading`} className={styles.heading}>
          <Icon name="photo_camera" size="xs" />
          写真
        </h2>
        <span className={styles.count} aria-live="polite">
          {images.length} / {maxImages}枚
        </span>
      </div>
      <div className={styles.grid}>
        {images.map((image, index) => (
          <div key={image.previewUrl} className={styles.tile}>
            <button
              type="button"
              className={styles.preview}
              aria-label={`選択した写真 ${index + 1} を拡大表示`}
              onClick={(event) => {
                previewTriggerRef.current = event.currentTarget;
                setPreviewIndex(index);
              }}
            >
              <img
                src={image.previewUrl}
                alt={`選択した写真 ${index + 1}`}
                className={styles.image}
              />
            </button>
            <div className={styles.remove}>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={() => remove(index)}
                aria-label={`写真 ${index + 1} を削除`}
              >
                <Icon name="close" size="sm" />
              </Button>
            </div>
          </div>
        ))}
        {images.length < maxImages && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={styles.add}
            aria-label="写真を追加"
            aria-describedby={`${id}-hint`}
          >
            <Icon name="add_a_photo" size="lg" />
            <span>追加</span>
          </button>
        )}
      </div>
      <input
        ref={input}
        id={id}
        aria-label="写真を選択"
        className={styles.file}
        tabIndex={-1}
        type="file"
        accept="image/*"
        multiple
        onChange={(event) => {
          select(event.target.files);
          event.target.value = "";
        }}
      />
      <p id={`${id}-hint`} className={styles.hint}>
        写真は保存時に、端末内で長辺1600px・JPEG（1MB以下）に縮小します。
      </p>
      <ImagePreview
        preview={
          preview
            ? {
                url: preview.previewUrl,
                label: `選択した写真 ${(previewIndex ?? 0) + 1} のプレビュー`,
              }
            : null
        }
        returnFocus={previewTriggerRef}
        onClose={() => setPreviewIndex(null)}
      />
    </section>
  );
};
