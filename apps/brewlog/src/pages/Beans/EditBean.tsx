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
import { useNavigate, useParams } from "react-router-dom";
import { beanUpdateSchema } from "@/contracts";
import { beanQueries, mutations, queryKeys, type BeanResponse } from "@/lib/queries";
import { toBeanEditFormValues, toBeanUpdateInput, type BeanFormValues } from "@/lib/form-values";
import { BeanFields } from "@/components/forms/BeanFields";
import { Button } from "@/components/ui/button";

type EditBeanFormProps = {
  id: string;
  bean: BeanResponse;
  refetchError: boolean;
  onRetryRefetch: () => void;
};

const EditBeanForm = ({ id, bean, refetchError, onRetryRefetch }: EditBeanFormProps) => {
  const goBack = useAppBack(`/beans/${id}`);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saved = useRef(false);
  const [originalValues] = useState<BeanFormValues>(() => toBeanEditFormValues(bean));
  const updateMutation = useMutation({
    meta: mutationNotices.updateBean,
    mutationFn: (values: BeanFormValues) => {
      const payload = toBeanUpdateInput(values);
      const parsed = beanUpdateSchema.safeParse(payload);
      if (!parsed.success) throw new Error("入力内容を確認してください。");
      return mutations.updateBean({
        param: {
          id,
        },
        json: parsed.data,
      });
    },
    onSuccess: async (updatedBean) => {
      queryClient.setQueryData(queryKeys.bean(updatedBean.id), updatedBean);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.beans,
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.stores,
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.logs,
      });
      saved.current = true;
      void navigate("/beans");
    },
  });
  const form = useForm({
    defaultValues: originalValues,
    onSubmit: async ({ value }) => {
      await updateMutation.mutateAsync(value);
    },
  });
  const { confirmation } = useUnsavedChanges(
    () => JSON.stringify(form.state.values) !== JSON.stringify(originalValues),
    () => form.state.isSubmitting || updateMutation.isPending,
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
          disabled={updateMutation.isPending}
        >
          <Icon name="arrow_back" size="md" />
        </Button>
        <PageHeading variant="toolbar">豆の編集</PageHeading>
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
        <BeanFields form={form} isVersionMode={false} />
        {refetchError && (
          <div className={styles.error} role="alert">
            <p>最新の豆情報の再取得に失敗しました。入力内容は保持されています。</p>
            <Button type="button" variant="ghost" onClick={onRetryRefetch}>
              再読み込み
            </Button>
          </div>
        )}
        {updateMutation.isError && (
          <p className={styles.error}>
            {updateMutation.error instanceof Error
              ? updateMutation.error.message
              : "保存に失敗しました。"}
          </p>
        )}
        <Button
          type="submit"
          disabled={updateMutation.isPending}
          fullWidth
          size="lg"
          loading={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            "保存中..."
          ) : (
            <>
              <Icon name="check" size="sm" />
              変更を保存する
            </>
          )}
        </Button>
      </form>
    </div>
  );
};

const EditBean = () => {
  const { id } = useParams<{
    id: string;
  }>();
  const navigate = useNavigate();
  const beanQuery = useQuery(beanQueries.detail(id ?? ""));
  if (!id) {
    return (
      <PageStatus>
        <div className={styles.fallback}>
          <p>豆が見つかりませんでした。</p>
          <Button onClick={() => void navigate("/beans")}>豆一覧へ戻る</Button>
        </div>
      </PageStatus>
    );
  }
  if (beanQuery.isPending) {
    return (
      <PageStatus>
        <Loading />
      </PageStatus>
    );
  }
  if (!beanQuery.data) {
    return (
      <PageStatus>
        <div className={styles.fallback}>
          <p>豆が見つかりませんでした。</p>
          <Button onClick={() => void navigate("/beans")}>豆一覧へ戻る</Button>
        </div>
      </PageStatus>
    );
  }
  return (
    <EditBeanForm
      key={beanQuery.data.id}
      id={beanQuery.data.id}
      bean={beanQuery.data}
      refetchError={beanQuery.isError}
      onRetryRefetch={() => void beanQuery.refetch()}
    />
  );
};
export default EditBean;
