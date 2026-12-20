import raw from "./country-imf-wb.json";

export type ImfDevTag = "advanced" | "emerging";
export type WbIncomeId = "high" | "upper_middle" | "lower_middle" | "low" | "unknown";

export type CountryImfWbRow = {
  imfDevTag: ImfDevTag;
  imfDevTagZh: string;
  wbIncome: WbIncomeId;
  wbIncomeZh: string;
  wbIncomeEn?: string | null;
  iso3?: string | null;
};

export type CountryImfWbDataset = {
  asOf: string;
  note: string;
  imfOptions: { id: string; labelZh: string }[];
  wbOptions: { id: string; labelZh: string }[];
  byCode: Record<string, CountryImfWbRow>;
};

export const COUNTRY_IMF_WB = raw as CountryImfWbDataset;

