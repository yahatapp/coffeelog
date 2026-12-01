import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Icon,
  Loading,
  PageHeading,
  Tag,
  useAppBack,
} from "@yahatapp/ui";
import { getFirstValidationError } from "@/components/forms/formValidation";
import styles from "./equipment.module.css";
import { mutationNotices } from "@/lib/mutationNotices";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { dripperCreateSchema, dripperUpdateSchema } from "@/contracts";
import { dripperQueries, mutations, queryKeys, type Dripper } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
type DripperFormValues = {
  name: string;
  isDefault: boolean;
};
const emptyValues: DripperFormValues = {
  name: "",
  isDefault: false,
};
const Drippers = () => {
  const goBack = useAppBack("/settings");
  const queryClient = useQueryClient();
  const drippersQuery = useQuery(dripperQueries.all());
  const drippers = drippersQuery.data ?? [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [defaultValues, setDefaultValues] = useState(emptyValues);
  const [deleteTarget, setDeleteTarget] = useState<Dripper | null>(null);
  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      const parsed = editingId
        ? dripperUpdateSchema.safeParse(value)
        : dripperCreateSchema.safeParse(value);
      if (!parsed.success) throw new Error("ドリッパー名を入力してください。");
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          value,
        });
      } else {
        await createMutation.mutateAsync(value);
      }
    },
  });
  const createMutation = useMutation({
    meta: mutationNotices.createDripper,
    mutationFn: (value: DripperFormValues) =>
      mutations.createDripper({
        json: value,
      }),
    onSuccess: async () => {
      setDefaultValues(emptyValues);
      form.reset(emptyValues);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.drippers,
      });
    },
  });
  const updateMutation = useMutation({
    meta: mutationNotices.updateDripper,
    mutationFn: ({ id, value }: { id: string; value: DripperFormValues }) =>
      mutations.updateDripper({
        param: {
          id,
        },
        json: value,
      }),
    onSuccess: async () => {
      setEditingId(null);
      setDefaultValues(emptyValues);
      form.reset(emptyValues);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.drippers,
      });
    },
  });
  const defaultMutation = useMutation({
    meta: mutationNotices.defaultDripper,
    mutationFn: (id: string) =>
      mutations.updateDripper({
        param: {
          id,
        },
        json: {
          isDefault: true,
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.drippers,
      });
    },
  });
  const deleteMutation = useMutation({
    meta: mutationNotices.deleteDripper,
    mutationFn: (id: string) => mutations.deleteDripper(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.drippers,
      });
    },
  });
  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const handleStartEdit = (dripper: Dripper) => {
    setEditingId(dripper.id);
    const values = {
      name: dripper.name,
      isDefault: dripper.isDefault,
    };
    setDefaultValues(values);
    form.reset(values);
    window.scrollTo({
      top: 0,
      behavior: "auto",
    });
  };
  const handleCancelEdit = () => {
    setEditingId(null);
    setDefaultValues(emptyValues);
    form.reset(emptyValues);
  };
  const formError = createMutation.error ?? updateMutation.error;
  return (
    <div className={styles.stack}>
      <div className={styles.row}>
        <Button variant="ghost" size="icon" onClick={goBack} type="button" aria-label="戻る">
          <Icon name="arrow_back" size="md" />
        </Button>
        <PageHeading variant="page">ドリッパー管理</PageHeading>
      </div>

      <Card>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            // Mutation errors are shown by the shared notices and the form error state.
            void form.handleSubmit().catch(() => undefined);
          }}
          className={styles.form}
        >
          <CardHeader>
            <CardTitle as="h2">
              {editingId ? "ドリッパーの設定を編集" : "新規ドリッパー登録"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={styles.formFields}>
              <div className={styles.fieldStack}>
                <form.Field name="name">
                  {(field) => (
                    <Field
                      label="ドリッパー名"
                      required
                      error={getFirstValidationError(field.state.meta.errors)}
                    >
                      {(control) => (
                        <Input
                          {...control}
                          placeholder="新しいドリッパー名..."
                          enterKeyHint="done"
                          value={field.state.value}
                          onChange={(event) => field.handleChange(event.target.value)}
                          onBlur={field.handleBlur}
                          required
                          disabled={isSubmitting}
                        />
                      )}
                    </Field>
                  )}
                </form.Field>
              </div>
              <form.Field name="isDefault">
                {(field) => (
                  <label className={styles.checkboxLabel}>
                    <Checkbox
                      type="checkbox"
                      checked={field.state.value}
                      onChange={(event) => field.handleChange(event.target.checked)}
                    />
                    <span>このドリッパーをデフォルトに設定する</span>
                  </label>
                )}
              </form.Field>
              <div className={styles.formActions}>
                {editingId && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleCancelEdit}
                    disabled={isSubmitting}
                  >
                    キャンセル
                  </Button>
                )}
                <Button type="submit" disabled={isSubmitting} loading={isSubmitting}>
                  {!isSubmitting && <Icon name={editingId ? "edit" : "add"} size="xs" />}
                  {isSubmitting ? "保存中..." : editingId ? "保存" : "追加"}
                </Button>
              </div>
              {formError && (
                <p className={[styles.helper, styles.dangerText].join(" ")}>保存に失敗しました。</p>
              )}
            </div>
          </CardContent>
        </form>
      </Card>

      {drippersQuery.isPending ? (
        <Loading className={styles.state} />
      ) : drippersQuery.isError ? (
        <div className={[styles.roomy, styles.center, styles.muted].join(" ")}>
          <ErrorState
            message={<>ドリッパー一覧の取得に失敗しました。</>}
            onRetry={() => void drippersQuery.refetch()}
          />
        </div>
      ) : drippers.length === 0 ? (
        <EmptyState title="登録されているドリッパーはありません。" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle as="h2">登録済みのドリッパー</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={styles.divided}>
              {drippers.map((dripper) => (
                <div
                  key={dripper.id}
                  role="group"
                  aria-label={dripper.name}
                  className={styles.masterEntry}
                >
                  <div className={styles.masterHeading}>
                    <Button
                      type="button"
                      onClick={() => defaultMutation.mutate(dripper.id)}
                      title={dripper.isDefault ? "デフォルト" : "デフォルトに設定"}
                      disabled={editingId !== null || defaultMutation.isPending}
                      aria-label={dripper.isDefault ? "デフォルト" : "デフォルトに設定"}
                      aria-pressed={dripper.isDefault}
                      variant="ghost"
                      size="icon"
                    >
                      <Icon
                        name="check_circle"
                        size="sm"
                        filled={dripper.isDefault}
                        className={dripper.isDefault ? styles.accent : undefined}
                      />
                    </Button>
                    <span className={styles.masterName}>
                      {dripper.name}
                      {dripper.isDefault && <Tag tone="tertiary">デフォルト</Tag>}
                    </span>
                  </div>
                  <div className={styles.masterActions}>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleStartEdit(dripper)}
                      title="編集"
                      aria-label="編集"
                    >
                      <Icon name="edit" size="xs" />
                      編集
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className={styles.dangerButton}
                      onClick={() => setDeleteTarget(dripper)}
                      title="削除"
                      disabled={editingId !== null || deleteMutation.isPending}
                      aria-label="削除"
                    >
                      <Icon name="delete" size="xs" />
                      削除
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="このドリッパーを削除しますか？"
        description={deleteTarget ? `「${deleteTarget.name}」を削除します。` : undefined}
        confirmLabel="削除する"
        confirmVariant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteMutation.mutate(deleteTarget.id, {
            onSettled: () => setDeleteTarget(null),
          });
        }}
      />
    </div>
  );
};
export default Drippers;
