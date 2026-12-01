import {
  PageHeading,
  PageStatus,
  useAppBack,
  Loading,
  ErrorState,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  ConfirmDialog,
  Icon,
  formatDisplayDate,
} from "@yahatapp/ui";
import styles from "./bean-detail.module.css";
import type { MutationNoticeResult } from "@yahatapp/ui";
import { mutationNotices } from "@/lib/mutationNotices";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { beanQueries, mutations, queryKeys } from "@/lib/queries";
import { OriginFlag } from "@/components/ui/OriginFlag";
import { RoastLevelIndicator } from "@/components/ui/RoastLevelIndicator";
import { BeanVersionHistory } from "@/components/BeanVersionHistory";
import { getBeanVersionLabel } from "@/lib/bean-versions";
const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className={styles.detailRow}>
    <dt>{label}</dt>
    <dd>{value || "未設定"}</dd>
  </div>
);
const BeanDetail = () => {
  const { id } = useParams<{
    id: string;
  }>();
  const goBack = useAppBack("/beans");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const beanQuery = useQuery(beanQueries.detail(id ?? ""));
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const archiveMutation = useMutation({
    meta: mutationNotices.setBeanArchived,
    mutationFn: async ({ beanId, isArchived }: { beanId: string; isArchived: boolean }) => {
      const bean = await mutations.setBeanArchived({
        id: beanId,
        isArchived,
      });
      return {
        data: bean,
        notice: {
          variant: "success",
          message: isArchived ? "豆をアーカイブしました。" : "豆をアーカイブから戻しました。",
        },
      } satisfies MutationNoticeResult<typeof bean>;
    },
    onSuccess: async ({ data: bean }) => {
      queryClient.setQueryData(queryKeys.bean(bean.id), bean);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.beans,
      });
    },
  });
  const deleteMutation = useMutation({
    meta: mutationNotices.deleteBean,
    mutationFn: mutations.deleteBean,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.beans,
      });
      void navigate("/beans");
    },
  });
  if (beanQuery.isPending) {
    return (
      <PageStatus>
        <Loading />
      </PageStatus>
    );
  }
  if (beanQuery.isError || !beanQuery.data) {
    return (
      <PageStatus>
        <ErrorState
          message="豆の詳細を取得できませんでした。"
          onRetry={() => void beanQuery.refetch()}
        />
      </PageStatus>
    );
  }
  const bean = beanQuery.data;
  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.titleRow}>
          <Button variant="ghost" size="icon" aria-label="豆一覧へ戻る" onClick={goBack}>
            <Icon name="arrow_back" size="md" />
          </Button>
          <PageHeading variant="page">豆の詳細</PageHeading>
        </div>
        <Button
          size="sm"
          variant="outline-variant"
          disabled={bean.isArchived}
          onClick={() => navigate(`/beans/${bean.id}/edit`)}
          type="button"
        >
          <Icon name="edit" size="xs" />
          編集
        </Button>
      </div>

      {bean.isArchived && (
        <p className={styles.archiveNotice}>
          この豆はアーカイブ済みのため、編集・抽出記録はできません。再購入したらバージョンを追加できます。
        </p>
      )}

      <Card>
        <CardContent>
          <div className={styles.overview}>
            <div className={styles.metadata}>
              <span className={styles.coffeeType}>
                {bean.coffeeType === "specialty" ? "スペシャルティコーヒー" : "レギュラーコーヒー"}
              </span>
              {bean.roastLevel != null && <RoastLevelIndicator level={bean.roastLevel} />}
            </div>
            <h2 className={styles.beanName}>{bean.name}</h2>
            {bean.origin && (
              <div className={styles.origin}>
                <OriginFlag origin={bean.origin} size="sm" decorative />
                <span>{bean.origin}</span>
              </div>
            )}
            <p className={styles.version}>バージョン: {getBeanVersionLabel(bean)}</p>
            <div className={styles.primaryActions}>
              <Button
                disabled={bean.isArchived}
                onClick={() => navigate(`/logs/new?beanId=${bean.id}`)}
                fullWidth
                type="button"
              >
                <Icon name="coffee" size="sm" />
                淹れる
              </Button>
              <Button asChild variant="outline-variant" fullWidth>
                <Link to={`/beans/new?parentBeanId=${bean.parentBeanId ?? bean.id}`} viewTransition>
                  <Icon name="add" size="xs" />
                  バージョン追加
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2">購入・焙煎情報</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className={styles.details}>
            <DetailRow
              label="購入店"
              value={
                bean.storeId ? (
                  <Link to={`/stores/${bean.storeId}`} viewTransition className={styles.storeLink}>
                    <span>{bean.purchaseStore || "店舗の記録を見る"}</span>
                    <Icon name="chevron_right" size="xs" />
                  </Link>
                ) : (
                  bean.purchaseStore
                )
              }
            />
            <DetailRow label="購入日" value={formatDisplayDate(bean.purchaseDate)} />
            <DetailRow label="焙煎日" value={formatDisplayDate(bean.roastDate)} />
            <DetailRow label="精製方法" value={bean.processMethod} />
          </dl>
        </CardContent>
      </Card>

      {bean.coffeeType === "specialty" &&
        (bean.region || bean.variety || bean.farm || bean.producer) && (
          <Card>
            <CardHeader>
              <CardTitle as="h2">生産情報</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className={styles.details}>
                <DetailRow label="地域" value={bean.region} />
                <DetailRow label="品種" value={bean.variety} />
                <DetailRow label="農園" value={bean.farm} />
                <DetailRow label="生産者" value={bean.producer} />
              </dl>
            </CardContent>
          </Card>
        )}

      <Card>
        <CardHeader>
          <CardTitle as="h2">メモ</CardTitle>
        </CardHeader>
        <CardContent>
          <p className={styles.note}>{bean.note || "メモはありません。"}</p>
        </CardContent>
      </Card>

      <BeanVersionHistory bean={bean} />

      <div className={styles.secondaryActions}>
        <Button
          variant="ghost"
          loading={archiveMutation.isPending}
          disabled={deleteMutation.isPending}
          onClick={() =>
            archiveMutation.mutate({
              beanId: bean.id,
              isArchived: !bean.isArchived,
            })
          }
          type="button"
        >
          {!archiveMutation.isPending && (
            <Icon name={bean.isArchived ? "unarchive" : "archive"} size="xs" />
          )}
          {archiveMutation.isPending
            ? bean.isArchived
              ? "戻しています..."
              : "アーカイブ中..."
            : bean.isArchived
              ? "アーカイブから戻す"
              : "アーカイブする"}
        </Button>
        <Button
          loading={deleteMutation.isPending}
          disabled={archiveMutation.isPending}
          onClick={() => setConfirmDeleteOpen(true)}
          variant="danger"
          type="button"
        >
          {!deleteMutation.isPending && <Icon name="delete" size="xs" />}
          {deleteMutation.isPending ? "削除中..." : "削除する"}
        </Button>
      </div>
      {(archiveMutation.isError || deleteMutation.isError) && (
        <p className={styles.operationError} role="alert">
          操作に失敗しました。もう一度お試しください。
        </p>
      )}
      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="この豆を削除しますか？"
        description="抽出記録は削除されません。"
        confirmLabel="削除する"
        confirmVariant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          deleteMutation.mutate(bean.id, {
            onSettled: () => setConfirmDeleteOpen(false),
          });
        }}
      />
    </div>
  );
};
export default BeanDetail;
