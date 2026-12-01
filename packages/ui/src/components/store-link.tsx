import type { MouseEventHandler } from "react";
import { Button, cn } from "./button";
import { ChipLink } from "./chip";
import { Icon } from "./icons";
import { classifyStoreLink } from "../lib/store-links";
import styles from "./store-link.module.css";

export type StoreLinkProps = {
  href: string;
  appearance?: "chip" | "icon";
  showExternalIndicator?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

const instagramGlyph = new URL("../assets/instagram-glyph-gradient.png", import.meta.url).href;

export function StoreLink({
  href,
  onClick,
  showExternalIndicator = false,
  appearance = "chip",
}: StoreLinkProps) {
  const type = classifyStoreLink(href);
  const iconOnly = appearance === "icon";
  const label =
    type === "instagram" ? "Instagram" : type === "google_maps" ? "Google Map" : "ホームページ";

  const linkProps = { href, target: "_blank", rel: "noopener noreferrer", onClick };
  const content = (
    <>
      {type === "instagram" ? (
        <img
          src={instagramGlyph}
          alt=""
          aria-hidden="true"
          width={16}
          height={16}
          className={cn(styles.brandIcon, iconOnly && styles.largeIcon)}
        />
      ) : (
        <Icon
          name={type === "google_maps" ? "map" : "language"}
          size={iconOnly ? "lg" : "xs"}
          className={cn(styles.icon, iconOnly && styles.largeIcon)}
        />
      )}
      {!iconOnly && <span>{label}</span>}
      {showExternalIndicator && !iconOnly && (
        <Icon name="open_in_new" size="xs" data-external-indicator="true" className={styles.icon} />
      )}
    </>
  );

  if (iconOnly) {
    return (
      <Button asChild variant="secondary" size="icon-lg">
        <a {...linkProps} aria-label={label} title={label}>
          {content}
        </a>
      </Button>
    );
  }
  return <ChipLink {...linkProps}>{content}</ChipLink>;
}
