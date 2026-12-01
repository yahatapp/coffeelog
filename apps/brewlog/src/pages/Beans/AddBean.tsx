import { PageHeading, PageStatus, useAppBack, useUnsavedChanges } from "@yahatapp/ui";
import { Loading } from "@yahatapp/ui";
import styles from "../form-page.module.css";
import { mutationNotices } from "@/lib/mutationNotices";
import { useEffect, useRef, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { beanCreateSchema } from "@/contracts";
import { beanQueries, mutations, queryKeys } from "@/lib/queries";
import { getTodayJSTString, toBeanCreateInput, type BeanFormValues } from "@/lib/form-values";
import { BeanFields } from "@/components/forms/BeanFields";
import { Button } from "@/components/ui/button";
import { analytics } from "@/lib/analytics";
const AddBean = () => {
  const goBack = useAppBack("/beans");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const parentBeanId = searchParams.get("parentBeanId");
  const isVersionMode = Boolean(parentBeanId);
  const parentQuery = useQuery(beanQueries.detail(parentBeanId ?? ""));
  const saved = useRef(false);
  const initializedParentId = useRef<string | null>(null);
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
  const [defaultValues] = useState<BeanFormValues>(() => {
    const today = getTodayJSTString();
    return {
      name: "",
      coffeeType: "regular",
      origin: "",
      region: "",
      variety: "",
      farm: "",
      producer: "",
      purchaseStore: "",
      storeId: "",
      storeName: "",
      storePrefecture: "",
      storeLinks: [""],
      roastLevel: 3,
      roastDate: "",
      purchaseDate: today,
      processMethod: "",
      note: "",
      version: today.replace(/-/g, "."),
      isArchived: false,
    };
  });
  const initialValues = useRef(defaultValues);
  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      await createMutation.mutateAsync(value);
    },
  });
  useEffect(() => {
    if (!isVersionMode || !parentQuery.data) return;
    if (initializedParentId.current === parentQuery.data.id) return;
    initializedParentId.current = parentQuery.data.id;
    const populatedValues: BeanFormValues = {
      ...defaultValues,
      name: parentQuery.data.name,
      coffeeType: parentQuery.data.coffeeType,
      origin: parentQuery.data.origin ?? "",
      region: parentQuery.data.region ?? "",
      variety: parentQuery.data.variety ?? "",
      farm: parentQuery.data.farm ?? "",
      producer: parentQuery.data.producer ?? "",
      purchaseStore: parentQuery.data.purchaseStore ?? "",
      storeId: parentQuery.data.storeId ?? "",
      roastLevel: parentQuery.data.roastLevel ?? 3,
      processMethod: parentQuery.data.processMethod ?? "",
    };
    initialValues.current = populatedValues;
    form.reset(populatedValues);
  }, [defaultValues, form, isVersionMode, parentQuery.data]);
  const { confirmation } = useUnsavedChanges(
    () => JSON.stringify(form.state.values) !== JSON.stringify(initialValues.current),
    () => form.state.isSubmitting || createMutation.isPending,
    saved,
  );
  if (isVersionMode && parentQuery.isPending) {
    return (
      <PageStatus>
        <Loading />
      </PageStatus>
    );
  }
  if (isVersionMode && parentQuery.isError) {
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
    <div className={styles.page}>
      <div className={styles.row}>
        <Button
          variant="ghost"
          size="icon"
          onClick={goBack}
          aria-label="戻る"
          disabled={createMutation.isPending}
        >
          <ArrowLeft size={20} aria-hidden={true} />
        </Button>
        <PageHeading className={styles.pageHeading}>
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
              <Save size={18} className={styles.icon} aria-hidden={true} />
              保存する
            </>
          )}
        </Button>
      </form>
    </div>
  );
};
export default AddBean;
