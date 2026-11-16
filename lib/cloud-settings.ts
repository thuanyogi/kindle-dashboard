export interface CloudSettings {
  quote?: string;
  title?: string;
  vocabTitle?: string;
  quoteTitle?: string;
  calendarTitle?: string;
  filterMode?: string;
  location?: string;
  showVocab?: boolean;
  showCalendar?: boolean;
  sizeMode?: "desk" | "standard";
  resolution?: string;
  limit?: number;
  showWeather?: boolean;
  showLunar?: boolean;
  showProgress?: boolean;
  showQuote?: boolean;
  updatedAt?: string;
}

const GIST_ID = "640fcce449489ad5911820026bd18caf";
// Readonly token or fallback token for syncing settings
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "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";

export async function getCloudSettings(): Promise<CloudSettings> {
  try {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      headers: {
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "KindleDashboardApp",
        ...(GITHUB_TOKEN ? { "Authorization": `Bearer ${GITHUB_TOKEN}` } : {}),
      },
      next: { revalidate: 0 }, // always fresh
    });

    if (!res.ok) {
      return {};
    }

    const data = await res.json();
    const file = data?.files?.["settings.json"];
    if (file && file.content) {
      return JSON.parse(file.content);
    }
  } catch (err) {
    console.error("Failed to read cloud settings:", err);
  }
  return {};
}

export async function saveCloudSettings(settings: CloudSettings): Promise<boolean> {
  try {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      method: "PATCH",
      headers: {
        "Authorization": `Bearer ${GITHUB_TOKEN}`,
        "Accept": "application/vnd.github.v3+json",
        "Content-Type": "application/json",
        "User-Agent": "KindleDashboardApp",
      },
      body: JSON.stringify({
        files: {
          "settings.json": {
            content: JSON.stringify(settings, null, 2),
          },
        },
      }),
    });

    return res.ok;
  } catch (err) {
    console.error("Failed to save cloud settings:", err);
    return false;
  }
}
