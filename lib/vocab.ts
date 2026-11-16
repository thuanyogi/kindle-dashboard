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
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const vnTime = new Date(utc + 7 * 3600000);

  // Day of year in Vietnam time (Asia/Ho_Chi_Minh)
  const startOfYear = new Date(vnTime.getFullYear(), 0, 1);
  const diff = vnTime.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));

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
