import type {
  BeanCreateInput,
  BeanUpdateInput,
  CoffeeType,
  LogCreateInput,
  LogUpdateInput,
} from "@/contracts";
import { BREWLOG_PROCESS_METHODS, getRoastLabel } from "@yahatapp/coffee-reference";
import { storeInputSchema } from "@yahatapp/database/store-contracts";

export const PROCESS_METHODS = BREWLOG_PROCESS_METHODS;

export type BeanFormValues = {
  name: string;
  coffeeType: CoffeeType;
  origin: string;
  region: string;
  variety: string;
  farm: string;
  producer: string;
  purchaseStore: string;
  storeId: string;
  storeName: string;
  storePrefecture: string;
  storeLinks: string[];
  roastLevel: number;
  roastDate: string;
  purchaseDate: string;
  processMethod: string;
  note: string;
  version: string;
  isArchived: boolean;
};

export type BeanFormSource = {
  name: string;
  coffeeType: CoffeeType;
  origin: string | null;
  region: string | null;
  variety: string | null;
  farm: string | null;
  producer: string | null;
  purchaseStore: string | null;
  storeId: string | null;
  roastLevel: number | null;
  roastDate: string | null;
  purchaseDate: string | null;
  processMethod: string | null;
  note: string | null;
  version: string | null;
  isArchived: boolean;
};

export const toBeanEditFormValues = (bean: BeanFormSource): BeanFormValues => ({
  name: bean.name,
  coffeeType: bean.coffeeType,
  origin: bean.origin ?? "",
  region: bean.region ?? "",
  variety: bean.variety ?? "",
  farm: bean.farm ?? "",
  producer: bean.producer ?? "",
  purchaseStore: bean.purchaseStore ?? "",
  storeId: bean.storeId ?? "",
  storeName: "",
  storePrefecture: "",
  storeLinks: [""],
  roastLevel: bean.roastLevel ?? 3,
  roastDate: bean.roastDate ?? "",
  purchaseDate: bean.purchaseDate ?? "",
  processMethod: bean.processMethod ?? "",
  note: bean.note ?? "",
  version: bean.version ?? "",
  isArchived: bean.isArchived,
});

export const createBeanFormValues = (
  parentBean?: BeanFormSource,
  today = getTodayJSTString(),
): BeanFormValues => {
  const base: BeanFormValues = {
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
  if (!parentBean) return base;
  return {
    ...base,
    name: parentBean.name,
    coffeeType: parentBean.coffeeType,
    origin: parentBean.origin ?? "",
    region: parentBean.region ?? "",
    variety: parentBean.variety ?? "",
    farm: parentBean.farm ?? "",
    producer: parentBean.producer ?? "",
    purchaseStore: parentBean.purchaseStore ?? "",
    storeId: parentBean.storeId ?? "",
    roastLevel: parentBean.roastLevel ?? 3,
    processMethod: parentBean.processMethod ?? "",
  };
};

const beanStoreInput = (
  values: BeanFormValues,
): Pick<BeanCreateInput, "purchaseStore" | "storeId" | "store"> => {
  const result =
    values.coffeeType === "specialty" && values.storeId === "new"
      ? storeInputSchema.safeParse({
          name: values.storeName.trim(),
          prefecture: values.storePrefecture || null,
          links: values.storeLinks.some((url) => url.trim())
            ? values.storeLinks.map((url) => url.trim()).filter(Boolean)
            : undefined,
        })
      : null;
  if (result && !result.success) throw new Error("店舗名・都道府県・リンクを確認してください。");
  return {
    purchaseStore: values.coffeeType === "regular" ? values.purchaseStore.trim() || null : null,
    storeId:
      values.coffeeType === "specialty" && values.storeId !== "new" ? values.storeId || null : null,
    store: result?.data ?? null,
  };
};

export const toBeanCreateInput = (
  values: BeanFormValues,
  parentBeanId: string | null,
): BeanCreateInput => ({
  name: values.name.trim(),
  coffeeType: values.coffeeType,
  origin: values.origin.trim() || null,
  region: values.coffeeType === "specialty" ? values.region.trim() || null : null,
  variety: values.coffeeType === "specialty" ? values.variety.trim() || null : null,
  farm: values.coffeeType === "specialty" ? values.farm.trim() || null : null,
  producer: values.coffeeType === "specialty" ? values.producer.trim() || null : null,
  ...beanStoreInput(values),
  roastLevel: values.roastLevel,
  roastDate: values.roastDate || null,
  purchaseDate: values.purchaseDate || null,
  imageUrl: null,
  processMethod: values.processMethod || null,
  note: values.note.trim() || null,
  parentBeanId,
  version: values.version.trim() || null,
});

export const toBeanUpdateInput = (values: BeanFormValues): BeanUpdateInput => ({
  name: values.name.trim(),
  coffeeType: values.coffeeType,
  origin: values.origin.trim() || null,
  region: values.coffeeType === "specialty" ? values.region.trim() || null : null,
  variety: values.coffeeType === "specialty" ? values.variety.trim() || null : null,
  farm: values.coffeeType === "specialty" ? values.farm.trim() || null : null,
  producer: values.coffeeType === "specialty" ? values.producer.trim() || null : null,
  ...beanStoreInput(values),
  roastLevel: values.roastLevel,
  roastDate: values.roastDate || null,
  purchaseDate: values.purchaseDate || null,
  isArchived: values.isArchived,
  processMethod: values.processMethod || null,
  note: values.note.trim() || null,
});

export type PourFormValue = {
  pourNumber: number;
  waterAmount: number;
  duration: number;
  pourType: "all" | "center_around" | "center_only";
};

export type LogFormValues = {
  beanId: string;
  brewDate: string;
  dripperId: string;
  grinderId: string;
  grindSize: number;
  waterTemp: number | "";
  beanAmount: number | "";
  waterAmount: number | "";
  rating: number;
  brewComment: string;
  note: string;
  tempType: "hot" | "ice";
  iceAmount: number | "";
  drawdownTime: number | "";
  hasRinse: boolean | null;
  hasBypass: boolean;
  pours: PourFormValue[];
};

const numberOrNull = (value: number | ""): number | null => (value === "" ? null : value);

export const toLogCreateInput = (values: LogFormValues): LogCreateInput => ({
  beanId: values.beanId,
  method: null,
  grindSize: values.grindSize,
  waterTemp: numberOrNull(values.waterTemp),
  beanAmount: numberOrNull(values.beanAmount),
  waterAmount: numberOrNull(values.waterAmount),
  rating: values.rating,
  brewComment: values.brewComment.trim() || null,
  note: values.note.trim() || null,
  brewDate: values.brewDate || null,
  dripperId: values.dripperId || null,
  grinderId: values.grinderId || null,
  tempType: values.tempType,
  hasRinse: values.hasRinse,
  hasBypass: values.hasBypass,
  iceAmount: values.tempType === "ice" ? numberOrNull(values.iceAmount) : null,
  drawdownTime: numberOrNull(values.drawdownTime),
  pours: values.pours.map((pour, index) => ({
    pourNumber: pour.pourNumber,
    waterAmount: pour.waterAmount,
    duration: index === values.pours.length - 1 ? 0 : pour.duration,
    pourType: pour.pourType,
  })),
});

export const toLogUpdateInput = (values: LogFormValues): LogUpdateInput => toLogCreateInput(values);

export { getRoastLabel };

export const getGrindLabel = (
  clicks: number,
  grinder: {
    fineMax: number;
    mediumFineMax: number;
    mediumMax: number;
    mediumCoarseMax: number;
  } | null,
) => {
  const fineMax = grinder?.fineMax ?? 6;
  const mediumFineMax = grinder?.mediumFineMax ?? 9;
  const mediumMax = grinder?.mediumMax ?? 15;
  const mediumCoarseMax = grinder?.mediumCoarseMax ?? 22;
  if (clicks <= fineMax) return "細挽き";
  if (clicks <= mediumFineMax) return "中細挽き";
  if (clicks <= mediumMax) return "中挽き";
  if (clicks <= mediumCoarseMax) return "中粗挽き";
  return "粗挽き";
};

export const waterAmountOptions = Array.from({ length: 19 }, (_, index) => 10 + index * 5);
export const durationOptions = Array.from({ length: 13 }, (_, index) => index * 5);

export const optionsWithCurrent = (options: number[], current: number) => {
  if (!current || options.includes(current)) return options;
  return [...options, current].toSorted((a, b) => a - b);
};

export const getTodayJSTString = () => {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const jst = new Date(utc + 9 * 60 * 60 * 1000);
  return `${jst.getFullYear()}-${String(jst.getMonth() + 1).padStart(2, "0")}-${String(jst.getDate()).padStart(2, "0")}`;
};

export const makePour = (index: number): PourFormValue => ({
  pourNumber: index + 1,
  waterAmount: 30,
  duration: 30,
  pourType: "center_around",
});
