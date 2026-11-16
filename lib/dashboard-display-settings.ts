export const SECTION_TITLES = {
  title: "⚡ TẬP TRUNG HÔM NAY",
  vocabTitle: "📖 TỪ VỰNG HÔM NAY",
  quoteTitle: "💡 TÂM THẾ HÔM NAY",
  calendarTitle: "LỊCH TUẦN",
};

export function sectionTitle(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export interface DashboardDisplaySettings {
  title: string;
  vocabTitle: string;
  quoteTitle: string;
  calendarTitle: string;
  quote: string;
  filterMode: string;
  limit: number;
  showWeather: boolean;
  showLunar: boolean;
  showProgress: boolean;
  showVocab: boolean;
  showCalendar: boolean;
  showQuote: boolean;
  sizeMode: "desk" | "standard";
  location: string;
  resolution: string;
}

// Draft previews use explicit values; the stable device URL reads published settings.
export function dashboardPreviewUrl(settings: DashboardDisplaySettings, stamp: number): string {
  const query = new URLSearchParams({
    title: settings.title,
    vocabTitle: settings.vocabTitle,
    quoteTitle: settings.quoteTitle,
    calendarTitle: settings.calendarTitle,
    quote: settings.quote,
    filter: settings.filterMode,
    limit: String(settings.limit),
    weather: settings.showWeather ? "1" : "0",
    lunar: settings.showLunar ? "1" : "0",
    progress: settings.showProgress ? "1" : "0",
    vocab: settings.showVocab ? "1" : "0",
    calendar: settings.showCalendar ? "1" : "0",
    quoteBox: settings.showQuote ? "1" : "0",
    size: settings.sizeMode,
    loc: settings.location,
    res: settings.resolution,
    t: String(stamp),
  });
  return `/api/dashboard.png?${query}`;
}
