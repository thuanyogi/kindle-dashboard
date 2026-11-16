import vocabData from "./vocab-data.json";

export interface VocabCard {
  word: string;
  meaning: string;
  ipa?: string;
  pos?: string;
  example?: string;
  status?: string;
  image?: string;
  antonym?: string;
  synonym?: string;
}

export function getWordOfTheDay(date?: Date): VocabCard {
  const now = date || new Date();
  // Accept an absolute instant; determine its Vietnam calendar date once.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((value) => value.type === type)!.value);
  const year = part("year");
  const dayOfYear = Math.floor(
    (Date.UTC(year, part("month") - 1, part("day")) - Date.UTC(year, 0, 1)) / 86400000,
  );

  const list: VocabCard[] = (vocabData as VocabCard[]) || [];
  if (list.length === 0) {
    return {
      word: "negotiate",
      meaning: "thương lượng",
      ipa: "/nəˈɡoʊʃieɪt/",
      pos: "verb",
      example: "The union will negotiate higher wages with management next week.",
      status: "To Learn",
      image: "/vocab/154_negotiate.png",
      antonym: "refuse, disagree",
      synonym: "bargain, consult, mediate"
    };
  }

  const idx = Math.abs(dayOfYear) % list.length;
  return list[idx];
}
