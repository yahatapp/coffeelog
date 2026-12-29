import { useSyncExternalStore } from "react";
import { useLineMiniApp } from "@/hooks/useLineMiniApp";
import { Link } from "react-router-dom";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Icon,
  PageHeading,
  SettingsAbout,
  SettingsProfile,
} from "@yahatapp/ui";
import { analytics } from "@/lib/analytics";
import styles from "./content.module.css";

const SettingsPage = () => {
  const { profile, relogin } = useLineMiniApp();
  const analyticsConsent = useSyncExternalStore(analytics.subscribe, analytics.getConsent);
  const isAnalyticsEnabled = analyticsConsent === "enabled";

  return (
    <div className={styles.page}>
      <header className={styles.titleRow}>
        <Icon name="settings" size="lg" />
        <PageHeading variant="page" className={styles.heading}>
          設定
        </PageHeading>
      </header>
      <SettingsProfile profile={profile} fallbackIcon={<Icon name="settings" size="xl" />} />
      <Link to="/stores" viewTransition className={`${styles.recordLink} ${styles.menuLink}`}>
        <span className={styles.menuLinkLabel}>
          <Icon name="storefront" size="md" />
          お店・コーヒー記録
        </span>
        <Icon name="chevron_right" size="md" />
      </Link>
      {analytics.configured && (
        <Card>
          <CardHeader>
            <CardTitle as="h2">利用状況の計測</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={styles.section}>
              <p className={styles.muted}>
                {analytics.servicesLabel}
                による利用状況の計測を、改善のために利用します。入力内容やLINE
                IDをイベントとして送信しません。
              </p>
              <p className={styles.muted}>
                現在:{" "}
                {isAnalyticsEnabled
                  ? "許可中"
                  : analyticsConsent === "disabled"
                    ? "停止中"
                    : "未選択"}
              </p>
              <Button
                type="button"
                variant={isAnalyticsEnabled ? "outline" : "primary"}
                fullWidth
                aria-pressed={isAnalyticsEnabled}
                onClick={() => analytics.setConsent(isAnalyticsEnabled ? "disabled" : "enabled")}
              >
                {isAnalyticsEnabled ? "計測を停止する" : "計測を許可する"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      <SettingsAbout
        appName="Cafelog"
        onLogout={relogin}
        logoutLabel="ログアウト / 再ログイン"
        logoutIcon={<Icon name="logout" size="xs" />}
      />
    </div>
  );
};
export default SettingsPage;
