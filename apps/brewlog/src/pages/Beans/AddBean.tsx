import {
  Icon,
  Loading,
  PageHeading,
  PageStatus,
  useAppBack,
  useUnsavedChanges,
} from "@yahatapp/ui";
import styles from "../form-page.module.css";
import { mutationNotices } from "@/lib/mutationNotices";
import { useRef, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { beanCreateSchema } from "@/contracts";
import { beanQueries, mutations, queryKeys, type BeanResponse } from "@/lib/queries";
import { createBeanFormValues, toBeanCreateInput, type BeanFormValues } from "@/lib/form-values";
import { BeanFields } from "@/components/forms/BeanFields";
import { Button } from "@/components/ui/button";
import { analytics } from "@/lib/analytics";

type AddBeanFormProps = {
  parentBeanId: string | null;
  parentBean?: BeanResponse;
  refetchError: boolean;
  onRetryRefetch: () => void;
};

const AddBeanForm = ({
  parentBeanId,
  parentBean,
  refetchError,
  onRetryRefetch,
}: AddBeanFormProps) => {
  const goBack = useAppBack("/beans");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isVersionMode = Boolean(parentBeanId);
  const saved = useRef(false);
  const [originalValues] = useState<BeanFormValues>(() => createBeanFormValues(parentBean));
  const createMutation = useMutation({
    meta: mutationNotices.createBean,
    mutationFn: (values: BeanFormValues) => {
      const payload = toBeanCreateInput(values, parentBeanId);
      const parsed = beanCreateSchema.safeParse(payload);
      if (!parsed.success) {
        throw new Error("入力内容を確認してください。");
      }
      return mutations.createBean({
        json: parsed.data,
      });
    },
    onSuccess: async () => {
      analytics.trackEvent("bean_create_success");
      await queryClient.invalidateQueries({
        queryKey: queryKeys.beans,
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.stores,
      });
      saved.current = true;
      void navigate("/beans");
    },
  });
  const form = useForm({
    defaultValues: originalValues,
    onSubmit: async ({ value }) => {
      await createMutation.mutateAsync(value);
    },
  });
  const { confirmation } = useUnsavedChanges(
    () => JSON.stringify(form.state.values) !== JSON.stringify(originalValues),
    () => form.state.isSubmitting || createMutation.isPending,
    saved,
  );
  return (
    <div className={styles.page}>
      <div className={styles.row}>
        <Button
          variant="ghost"
          size="icon"
          onClick={goBack}
          aria-label="戻る"
          disabled={createMutation.isPending}
        >
          <Icon name="arrow_back" size="md" />
        </Button>
        <PageHeading variant="toolbar">
          {isVersionMode ? "豆のバージョンを追加" : "豆を登録する"}
        </PageHeading>
      </div>
      {confirmation}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          // Mutation errors are shown by the shared notices and the form error state.
          void form.handleSubmit().catch(() => undefined);
        }}
        className={styles.stack}
      >
        <BeanFields form={form} isVersionMode={isVersionMode} />
        {refetchError && (
          <div className={styles.error} role="alert">
            <p>元の豆情報の再取得に失敗しました。入力内容は保持されています。</p>
            <Button type="button" variant="ghost" onClick={onRetryRefetch}>
              再読み込み
            </Button>
          </div>
        )}
        {createMutation.isError && (
          <p className={styles.error}>
            {createMutation.error instanceof Error
              ? createMutation.error.message
              : "保存に失敗しました。"}
          </p>
        )}
        <Button
          type="submit"
          disabled={createMutation.isPending}
          fullWidth
          size="lg"
          loading={createMutation.isPending}
        >
          {createMutation.isPending ? (
            "保存中..."
          ) : (
            <>
              <Icon name="check" size="sm" />
              保存する
            </>
          )}
        </Button>
      </form>
    </div>
  );
};

const AddBean = () => {
  const [searchParams] = useSearchParams();
  const parentBeanId = searchParams.get("parentBeanId");
  const isVersionMode = Boolean(parentBeanId);
  const parentQuery = useQuery(beanQueries.detail(parentBeanId ?? ""));
  if (isVersionMode && parentQuery.isPending) {
    return (
      <PageStatus>
        <Loading />
      </PageStatus>
    );
  }
  if (isVersionMode && !parentQuery.data) {
    return (
      <PageStatus>
        <div className={styles.fallback}>
          <p>元の豆情報を取得できませんでした。</p>
          <Button onClick={() => void parentQuery.refetch()}>再読み込み</Button>
        </div>
      </PageStatus>
    );
  }
  return (
    <AddBeanForm
      key={parentBeanId ?? "new"}
      parentBeanId={parentBeanId}
      parentBean={isVersionMode ? parentQuery.data : undefined}
      refetchError={isVersionMode && parentQuery.isError}
      onRetryRefetch={() => void parentQuery.refetch()}
    />
  );
};
export default AddBean;
