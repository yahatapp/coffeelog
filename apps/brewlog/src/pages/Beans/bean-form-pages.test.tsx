import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { queryKeys, type BeanResponse } from "@/lib/queries";
import EditBean from "./EditBean";
import AddBean from "./AddBean";

const sampleBean: BeanResponse = {
  id: "00000000-0000-4000-8000-000000000001",
  parentBeanId: null,
  version: "2026.10.31",
  householdId: "00000000-0000-4000-8000-000000000010",
  name: "検証用コーヒー豆",
  coffeeType: "specialty",
  origin: "エチオピア",
  region: "シダマ",
  variety: "ゲイシャ",
  farm: "検証用農園",
  producer: "検証用生産者",
  purchaseStore: "検証用の店舗",
  storeId: "00000000-0000-4000-8000-000000000005",
  store: {
    id: "00000000-0000-4000-8000-000000000005",
    name: "検証用の店舗",
    nameKey: "検証用の店舗",
    prefecture: "東京都",
    prefectureKey: "東京都",
    links: [],
    createdAt: "2026-10-31T03:00:00Z",
  },
  roastLevel: 3,
  roastDate: "2026-10-25",
  purchaseDate: "2026-10-31",
  imageUrl: null,
  processMethod: "ウォッシュド",
  note: "検証用のメモ",
  isArchived: false,
  deletedAt: null,
  createdAt: "2026-10-31T03:00:00Z",
};

const createTestClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        retryOnMount: false,
      },
    },
  });

const seedFailedQuery = async (client: QueryClient, beanId: string, cached?: BeanResponse) => {
  if (cached) {
    client.setQueryData(queryKeys.bean(beanId), cached);
  }
  await client
    .fetchQuery({
      queryKey: queryKeys.bean(beanId),
      queryFn: () => Promise.reject(new Error("network error")),
    })
    .catch(() => undefined);
};

const renderRoute = (client: QueryClient, initialEntry: string) => {
  const router = createMemoryRouter(
    [
      { path: "/beans/:id/edit", element: <EditBean /> },
      { path: "/beans/new", element: <AddBean /> },
    ],
    { initialEntries: [initialEntry] },
  );
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  client.clear();
  return html;
};

describe("豆フォームの再取得エラー時の状態保持", () => {
  it("EditBeanはキャッシュ済みデータがある再取得エラー時にもフォームを保持してエラーを表示する", async () => {
    const client = createTestClient();
    await seedFailedQuery(client, sampleBean.id, sampleBean);

    const html = renderRoute(client, `/beans/${sampleBean.id}/edit`);

    expect(html).toContain("豆の編集");
    expect(html).toContain('value="検証用コーヒー豆"');
    expect(html).toContain('value="エチオピア"');
    expect(html).toContain("検証用のメモ");
    expect(html).toContain("最新の豆情報の再取得に失敗しました。入力内容は保持されています。");
    expect(html).toContain("再読み込み");
    expect(html).not.toContain("豆が見つかりませんでした。");
  });

  it("EditBeanは初回取得が失敗しデータがない場合にフォールバックを表示する", async () => {
    const client = createTestClient();
    await seedFailedQuery(client, sampleBean.id);

    const html = renderRoute(client, `/beans/${sampleBean.id}/edit`);

    expect(html).toContain("豆が見つかりませんでした。");
    expect(html).not.toContain("変更を保存する");
  });

  it("AddBeanのバージョン追加はキャッシュ済み親データがある再取得エラー時にもフォームを保持してエラーを表示する", async () => {
    const client = createTestClient();
    await seedFailedQuery(client, sampleBean.id, sampleBean);

    const html = renderRoute(client, `/beans/new?parentBeanId=${sampleBean.id}`);

    expect(html).toContain("豆のバージョンを追加");
    expect(html).toContain('value="検証用コーヒー豆"');
    expect(html).toContain('value="エチオピア"');
    expect(html).toContain("元の豆情報の再取得に失敗しました。入力内容は保持されています。");
    expect(html).toContain("再読み込み");
    expect(html).not.toContain("元の豆情報を取得できませんでした。");
  });

  it("AddBeanのバージョン追加は初回取得が失敗しデータがない場合にフォールバックを表示する", async () => {
    const client = createTestClient();
    await seedFailedQuery(client, sampleBean.id);

    const html = renderRoute(client, `/beans/new?parentBeanId=${sampleBean.id}`);

    expect(html).toContain("元の豆情報を取得できませんでした。");
    expect(html).not.toContain("保存する");
  });
});
