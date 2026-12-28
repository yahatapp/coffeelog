import { describe, expect, it } from "vitest";
import {
  createBeanFormValues,
  toBeanCreateInput,
  toBeanEditFormValues,
  toBeanUpdateInput,
  toLogCreateInput,
  type BeanFormSource,
  type BeanFormValues,
  type LogFormValues,
} from "./form-values";

const beanValues = (coffeeType: BeanFormValues["coffeeType"]): BeanFormValues => ({
  name: "  エチオピア  ",
  coffeeType,
  origin: " エチオピア ",
  region: " シダマ ",
  variety: " 74158 ",
  farm: " ベンサ農園 ",
  producer: " アセファ・ドゥカモ ",
  purchaseStore: " ロースタリー ",
  storeId: "",
  storeName: "",
  storePrefecture: "",
  storeLinks: [""],
  roastLevel: 2,
  roastDate: "2026-09-01",
  purchaseDate: "2026-09-20",
  processMethod: "washed",
  note: " フローラル ",
  version: " 2026.09 ",
  isArchived: false,
});

describe("抽出記録フォームの変換", () => {
  it("抽出コメントを整形してテイスティングノートとは別に送信する", () => {
    const values: LogFormValues = {
      beanId: "0d46d52a-3b9d-440d-a156-6de187c59b73",
      brewDate: "2026-10-04",
      dripperId: "",
      grinderId: "",
      grindSize: 10,
      waterTemp: 85,
      beanAmount: 10,
      waterAmount: 150,
      rating: 3,
      brewComment: "  30秒でステア  ",
      note: "  フローラル  ",
      tempType: "hot",
      iceAmount: "",
      drawdownTime: "",
      hasRinse: false,
      hasBypass: false,
      pours: [
        { pourNumber: 1, waterAmount: 30, duration: 35, pourType: "center_only" },
        { pourNumber: 2, waterAmount: 120, duration: 45, pourType: "all" },
      ],
    };

    expect(toLogCreateInput(values)).toMatchObject({
      brewComment: "30秒でステア",
      note: "フローラル",
      pours: [
        { pourNumber: 1, waterAmount: 30, duration: 35, pourType: "center_only" },
        { pourNumber: 2, waterAmount: 120, duration: 0, pourType: "all" },
      ],
    });
    expect(toLogCreateInput(values)).not.toHaveProperty("bloomingTime");
    expect(toLogCreateInput(values)).not.toHaveProperty("yieldAmount");
  });
});

describe("豆フォームの変換", () => {
  it("スペシャルティコーヒーの生産情報を整形して送信する", () => {
    expect(toBeanCreateInput(beanValues("specialty"), null)).toMatchObject({
      region: "シダマ",
      variety: "74158",
      farm: "ベンサ農園",
      producer: "アセファ・ドゥカモ",
    });
  });

  it("レギュラーコーヒーへ変更したときは非表示の生産情報を消去する", () => {
    expect(toBeanUpdateInput(beanValues("regular"))).toMatchObject({
      region: null,
      variety: null,
      farm: null,
      producer: null,
      storeId: null,
      store: null,
    });
  });

  it("店舗なしのスペシャルティ、既存店舗の選択、新しい店舗の登録を変換する", () => {
    expect(toBeanCreateInput(beanValues("specialty"), null)).toMatchObject({
      storeId: null,
      store: null,
    });
    const storeId = "00000000-0000-4000-8000-000000000001";
    expect(toBeanCreateInput({ ...beanValues("specialty"), storeId }, null)).toMatchObject({
      storeId,
      store: null,
    });
    expect(
      toBeanCreateInput(
        {
          ...beanValues("specialty"),
          storeId: "new",
          storeName: " 店舗 ",
          storePrefecture: "東京都",
          storeLinks: [" https://example.com ", ""],
        },
        null,
      ),
    ).toMatchObject({
      storeId: null,
      purchaseStore: null,
      store: { name: "店舗", prefecture: "東京都", links: ["https://example.com"] },
    });
  });

  it("店舗登録を選んだときだけ店舗名・URLを検証する", () => {
    expect(() => toBeanCreateInput({ ...beanValues("specialty"), storeId: "new" }, null)).toThrow();
    expect(() =>
      toBeanCreateInput(
        {
          ...beanValues("specialty"),
          storeId: "new",
          storeName: "店舗",
          storeLinks: ["javascript:alert(1)"],
        },
        null,
      ),
    ).toThrow();
    expect(() =>
      toBeanCreateInput({ ...beanValues("regular"), storeId: "new" }, null),
    ).not.toThrow();
  });
});

describe("豆フォーム初期値の生成", () => {
  const sourceBean: BeanFormSource = {
    name: "エチオピア イルガチェフェ",
    coffeeType: "specialty",
    origin: "エチオピア",
    region: "シダマ",
    variety: "ゲイシャ",
    farm: "ベンサ農園",
    producer: "アセファ・ドゥカモ",
    purchaseStore: "検証用の店舗",
    storeId: "00000000-0000-4000-8000-000000000005",
    roastLevel: 2,
    roastDate: "2026-10-25",
    purchaseDate: "2026-10-31",
    processMethod: "ウォッシュド",
    note: "フローラルな香り",
    version: "2026.10.31",
    isArchived: true,
  };

  it("編集フォーム初期値に既存の豆情報をすべて反映する", () => {
    expect(toBeanEditFormValues(sourceBean)).toEqual({
      name: "エチオピア イルガチェフェ",
      coffeeType: "specialty",
      origin: "エチオピア",
      region: "シダマ",
      variety: "ゲイシャ",
      farm: "ベンサ農園",
      producer: "アセファ・ドゥカモ",
      purchaseStore: "検証用の店舗",
      storeId: "00000000-0000-4000-8000-000000000005",
      storeName: "",
      storePrefecture: "",
      storeLinks: [""],
      roastLevel: 2,
      roastDate: "2026-10-25",
      purchaseDate: "2026-10-31",
      processMethod: "ウォッシュド",
      note: "フローラルな香り",
      version: "2026.10.31",
      isArchived: true,
    });
  });

  it("編集フォーム初期値でnull項目を空文字・デフォルト焙煎度へ変換する", () => {
    const nullableBean: BeanFormSource = {
      name: "ブレンド",
      coffeeType: "regular",
      origin: null,
      region: null,
      variety: null,
      farm: null,
      producer: null,
      purchaseStore: null,
      storeId: null,
      roastLevel: null,
      roastDate: null,
      purchaseDate: null,
      processMethod: null,
      note: null,
      version: null,
      isArchived: false,
    };

    expect(toBeanEditFormValues(nullableBean)).toEqual({
      name: "ブレンド",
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
      purchaseDate: "",
      processMethod: "",
      note: "",
      version: "",
      isArchived: false,
    });
  });

  it("新規登録フォーム初期値は空の入力欄と当日の購入日・バージョンを返す", () => {
    expect(createBeanFormValues(undefined, "2026-12-28")).toEqual({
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
      purchaseDate: "2026-12-28",
      processMethod: "",
      note: "",
      version: "2026.12.28",
      isArchived: false,
    });
  });

  it("バージョン追加フォーム初期値は親の豆情報を引き継ぎ、焙煎日・メモ・アーカイブ状態を初期化する", () => {
    expect(createBeanFormValues(sourceBean, "2026-12-28")).toEqual({
      name: "エチオピア イルガチェフェ",
      coffeeType: "specialty",
      origin: "エチオピア",
      region: "シダマ",
      variety: "ゲイシャ",
      farm: "ベンサ農園",
      producer: "アセファ・ドゥカモ",
      purchaseStore: "検証用の店舗",
      storeId: "00000000-0000-4000-8000-000000000005",
      storeName: "",
      storePrefecture: "",
      storeLinks: [""],
      roastLevel: 2,
      roastDate: "",
      purchaseDate: "2026-12-28",
      processMethod: "ウォッシュド",
      note: "",
      version: "2026.12.28",
      isArchived: false,
    });
  });
});
