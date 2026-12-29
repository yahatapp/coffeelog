import { useSyncExternalStore } from "react";
import {
  Button,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Icon,
  Loading,
  PageHeading,
  SettingsAbout,
  SettingsProfile,
} from "@yahatapp/ui";
import styles from "./content.module.css";
import menuStyles from "./settings.module.css";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { useLineMiniApp } from "../hooks/useLineMiniApp";
import { Card } from "../components/ui/card";
import { dripperQueries, grinderQueries } from "@/lib/queries";
import { analytics } from "@/lib/analytics";
const Settings = () => {
  const { profile, liff } = useLineMiniApp();
  const navigate = useNavigate();
  const drippersQuery = useQuery(dripperQueries.all());
  const grindersQuery = useQuery(grinderQueries.all());
  const drippers = drippersQuery.data ?? [];
  const grinders = grindersQuery.data ?? [];
  const isLoading = drippersQuery.isPending || grindersQuery.isPending;
  const analyticsConsent = useSyncExternalStore(analytics.subscribe, analytics.getConsent);
  const isAnalyticsEnabled = analyticsConsent === "enabled";
  const handleLogout = () => {
    if (liff && !liff.isInClient() && liff.isLoggedIn()) {
      liff.logout();
    }
    window.location.reload();
  };
  return (
    <div className={[styles.stack, styles.separated].join(" ")}>
      <PageHeading variant="page">設定</PageHeading>

      <SettingsProfile profile={profile} fallbackIcon={<Icon name="coffee" size="lg" />} />

      {isLoading && <Loading label="器具を読み込み中" />}
      {(drippersQuery.isError || grindersQuery.isError) && (
        <ErrorState
          message="器具一覧を取得できませんでした。"
          onRetry={() => {
            void drippersQuery.refetch();
            void grindersQuery.refetch();
          }}
        />
      )}
      {/* Equipment manager section */}
      <section className={styles.fieldStack}>
        <div className={styles.row}>
          <Icon name="tune" size="xs" className={styles.accent} />
          <h2 className={[styles.body, styles.strong, styles.accent].join(" ")}>器具マスタ管理</h2>
        </div>
        <Card>
          <div className={menuStyles.menu}>
            <button
              onClick={() => navigate("/settings/drippers")}
              className={menuStyles.item}
              type="button"
            >
              <span className={styles.foreground}>ドリッパー管理</span>
              <div className={styles.row}>
                <span className={[styles.helper, styles.muted, styles.tabular].join(" ")}>
                  {isLoading ? "-" : drippers.length}個
                </span>
                <Icon name="chevron_right" size="xs" className={styles.muted} />
              </div>
            </button>
            <button
              onClick={() => navigate("/settings/grinders")}
              className={menuStyles.item}
              type="button"
            >
              <span className={styles.foreground}>グラインダー管理</span>
              <div className={styles.row}>
                <span className={[styles.helper, styles.muted, styles.tabular].join(" ")}>
                  {isLoading ? "-" : grinders.length}個
                </span>
                <Icon name="chevron_right" size="xs" className={styles.muted} />
              </div>
            </button>
          </div>
        </Card>
      </section>

      <Link
        to="/stores"
        viewTransition
        className={[
          styles.surface,
          styles.border,
          styles.rounded,
          styles.content,
          styles.row,
          styles.spread,
          styles.body,
          styles.strong,
          styles.accent,
        ].join(" ")}
      >
        <span>お店・コーヒー記録</span>
        <Icon name="chevron_right" size="xs" />
      </Link>

      {analytics.configured && (
        <Card>
          <CardHeader>
            <CardTitle as="h2">利用状況の計測</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={styles.fieldStack}>
              <p className={[styles.helper, styles.muted, styles.separated].join(" ")}>
                {analytics.servicesLabel}
                による利用状況の計測を、改善のために利用します。入力内容やLINE
                IDをイベントとして送信しません。
              </p>
              <p className={[styles.helper, styles.muted, styles.separated].join(" ")}>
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
                onClick={() => analytics.setConsent(isAnalyticsEnabled ? "disabled" : "enabled")}
                aria-pressed={isAnalyticsEnabled}
              >
                {isAnalyticsEnabled ? "計測を停止する" : "計測を許可する"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <SettingsAbout
        appName="Brewlog"
        onLogout={handleLogout}
        logoutIcon={<Icon name="logout" size="xs" />}
      />
    </div>
  );
};
export default Settings;
