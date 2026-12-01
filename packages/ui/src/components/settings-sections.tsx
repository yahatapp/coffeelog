import { useState, type ReactNode } from "react";
import { Card, CardContent } from "./card";
import { ConfirmDialog } from "./form-behavior";
import { Icon } from "./icons";
import styles from "./settings-sections.module.css";

type SettingsProfileProps = {
  profile: { displayName: string; pictureUrl?: string } | null;
  fallbackIcon: ReactNode;
};

export function SettingsProfile({ profile, fallbackIcon }: SettingsProfileProps) {
  return (
    <Card>
      <CardContent>
        <div className={styles.profile}>
          <div className={styles.avatar} aria-hidden="true">
            {profile?.pictureUrl ? (
              <img src={profile.pictureUrl} alt="" className={styles.avatarImage} />
            ) : (
              fallbackIcon
            )}
          </div>
          <div className={styles.profileText}>
            <h2 className={styles.name}>{profile?.displayName || "ゲストユーザー"}</h2>
            {profile && <p className={styles.caption}>LINE連携済み</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

type SettingsAboutProps = {
  appName: "Brewlog" | "Cafelog";
  onLogout: () => void;
  logoutIcon: ReactNode;
  logoutLabel?: string;
};

export function SettingsAbout({
  appName,
  onLogout,
  logoutIcon,
  logoutLabel = "ログアウト",
}: SettingsAboutProps) {
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  return (
    <section className={styles.about}>
      <h2 className={styles.caption}>アプリについて</h2>
      <Card>
        <ul className={styles.menu} role="list">
          {["利用規約", "プライバシーポリシー"].map((label) => (
            <li className={styles.item} key={label}>
              <button className={styles.action} type="button" disabled>
                {label}
                <Icon name="chevron_right" size="md" />
              </button>
            </li>
          ))}
          <li className={styles.item}>
            <button
              className={`${styles.action} ${styles.logout}`}
              type="button"
              onClick={() => setConfirmLogoutOpen(true)}
            >
              {logoutIcon}
              {logoutLabel}
            </button>
          </li>
        </ul>
      </Card>
      <p className={styles.version}>{appName} v0.1.0</p>
      <ConfirmDialog
        open={confirmLogoutOpen}
        onOpenChange={setConfirmLogoutOpen}
        title={`${logoutLabel}しますか？`}
        description="再度利用するにはログインが必要になります。"
        confirmLabel={logoutLabel}
        confirmVariant="danger"
        onConfirm={() => {
          setConfirmLogoutOpen(false);
          onLogout();
        }}
      />
    </section>
  );
}
