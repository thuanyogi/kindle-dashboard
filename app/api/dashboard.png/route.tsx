import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { solarToLunar } from "@/lib/lunar";
import { fetchWeather, WeatherData } from "@/lib/weather";
import { fetchNotionTasks, NotionTask } from "@/lib/notion";
import { getCloudSettings } from "@/lib/cloud-settings";
import { getWordOfTheDay } from "@/lib/vocab";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Always check Cloud Settings first so web edits apply to Kindle automatically
    const cloud = await getCloudSettings();

    const title = searchParams.get("title") || cloud.title || "⚡ TẬP TRUNG HÔM NAY";
    const quote = searchParams.get("quote") || cloud.quote || "Tập trung cao độ vào những việc có giá trị lâu dài. Giảm bớt sự phân tâm một cách vô ích";
    const filterMode = searchParams.get("filter") || cloud.filterMode || "all_active";
    const limit = parseInt(searchParams.get("limit") || "5", 10);
    const showWeather = searchParams.get("weather") !== "0";
    const showLunar = searchParams.get("lunar") !== "0";
    const showProgress = searchParams.get("progress") !== "0";
    const showQuote = searchParams.get("quoteBox") !== "0";
    const showVocab = searchParams.get("vocab") !== null
      ? searchParams.get("vocab") !== "0"
      : cloud.showVocab !== undefined
      ? cloud.showVocab
      : true;
    const width = parseInt(searchParams.get("w") || "1072", 10);
    const height = parseInt(searchParams.get("h") || "1448", 10);

    let lat = 21.0285;
    let lon = 105.8542;
    const loc = searchParams.get("loc") || cloud.location;
    if (loc === "hcm") {
      lat = 10.7769;
      lon = 106.7009;
    } else if (loc === "danang") {
      lat = 16.0544;
      lon = 108.2022;
    } else if (searchParams.get("lat") && searchParams.get("lon")) {
      lat = parseFloat(searchParams.get("lat")!);
      lon = parseFloat(searchParams.get("lon")!);
    }

    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const vnTime = new Date(utc + 7 * 3600000);

    const daysOfWeek = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
    const dayName = daysOfWeek[vnTime.getDay()];
    const dateStr = `${dayName}, ${vnTime.getDate()} Th${vnTime.getMonth() + 1}`;
    const timeStr = `${String(vnTime.getHours()).padStart(2, "0")}:${String(vnTime.getMinutes()).padStart(2, "0")}`;

    const lunar = solarToLunar(vnTime.getDate(), vnTime.getMonth() + 1, vnTime.getFullYear(), 7);

    const startOfYear = new Date(vnTime.getFullYear(), 0, 1).getTime();
    const endOfYear = new Date(vnTime.getFullYear() + 1, 0, 1).getTime();
    const yearPct = (((vnTime.getTime() - startOfYear) / (endOfYear - startOfYear)) * 100).toFixed(1);
    const daysLeft = Math.ceil((endOfYear - vnTime.getTime()) / (1000 * 3600 * 24));
    const vocabCard = getWordOfTheDay(vnTime);

    let vocabImageDataUri: string | null = null;
    if (showVocab && vocabCard?.image) {
      try {
        const origin = req.nextUrl?.origin || "https://kindle-dashboard-sigma.vercel.app";
        const imgUrl = `${origin}${vocabCard.image}`;
        const imgRes = await fetch(imgUrl);
        if (imgRes.ok) {
          const ab = await imgRes.arrayBuffer();
          const b64 = Buffer.from(ab).toString("base64");
          const mime = vocabCard.image.endsWith(".png") ? "image/png" : "image/jpeg";
          vocabImageDataUri = `data:${mime};base64,${b64}`;
        }
      } catch (err) {
        console.warn("Failed to load vocab image data URI:", err);
      }
    }

    let weather: WeatherData | null = null;
    if (showWeather) {
      try {
        weather = await fetchWeather(lat, lon);
      } catch {
        weather = null;
      }
    }

    let tasks: NotionTask[] = [];
    try {
      tasks = await fetchNotionTasks(undefined, undefined, filterMode, limit);
    } catch {
      tasks = [];
    }

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#f5f4ef",
            color: "#000000",
            padding: "54px 48px",
            fontFamily: "sans-serif",
            boxSizing: "border-box",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              borderBottom: "4px solid #000000",
              paddingBottom: "24px",
              marginBottom: "32px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                width: "100%",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: "56px", fontWeight: 900, letterSpacing: "-1px", lineHeight: 1.1 }}>
                  {dateStr}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    fontSize: "26px",
                    fontWeight: 800,
                    color: "#000000",
                    marginTop: "8px",
                  }}
                >
                  <span style={{ display: "flex" }}>{timeStr}</span>
                  {showLunar && (
                    <span
                      style={{
                        display: "flex",
                        backgroundColor: "#000000",
                        color: "#f5f4ef",
                        padding: "2px 12px",
                        borderRadius: "6px",
                        fontSize: "20px",
                        fontWeight: 800,
                        marginLeft: "8px",
                      }}
                    >
                      {lunar.formatted}
                    </span>
                  )}
                </div>
              </div>

              {showWeather && weather && (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                  <div style={{ display: "flex", fontSize: "54px", fontWeight: 900, lineHeight: 1 }}>
                    {`${weather.temp}°C`}
                  </div>
                  <div style={{ display: "flex", fontSize: "22px", fontWeight: 800, color: "#000000", marginTop: "6px" }}>
                    {`${weather.desc} • ${weather.tmin}°-${weather.tmax}°`}
                  </div>
                  {weather.aqi && (
                    <div
                      style={{
                        display: "flex",
                        border: "3px solid #000000",
                        borderRadius: "14px",
                        padding: "2px 14px",
                        fontSize: "19px",
                        fontWeight: 800,
                        marginTop: "6px",
                      }}
                    >
                      {`AQI ${weather.aqi} (${weather.aqiText})`}
                    </div>
                  )}
                </div>
              )}
            </div>

            {showProgress && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "18px",
                  marginTop: "20px",
                  paddingTop: "16px",
                  borderTop: "3px dashed #777777",
                }}
              >
                <div style={{ display: "flex", fontSize: "21px", fontWeight: 800, color: "#000000" }}>
                  {`Năm ${vnTime.getFullYear()}: ${yearPct}%`}
                </div>
                <div
                  style={{
                    flex: 1,
                    height: "18px",
                    border: "3px solid #000000",
                    display: "flex",
                    padding: "2px",
                  }}
                >
                  <div style={{ width: `${yearPct}%`, height: "100%", backgroundColor: "#000000", display: "flex" }} />
                </div>
                <div style={{ display: "flex", fontSize: "21px", fontWeight: 800, color: "#000000" }}>
                  {`Còn ${daysLeft} ngày`}
                </div>
              </div>
            )}
          </div>

          {/* Tasks */}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "3px solid #000000",
                paddingBottom: "8px",
                marginBottom: "20px",
              }}
            >
              <div style={{ display: "flex", fontSize: "26px", fontWeight: 900, letterSpacing: "1.5px", textTransform: "uppercase" }}>
                {title}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "17px",
                  fontWeight: 800,
                  border: "2px solid #000000",
                  padding: "2px 10px",
                  borderRadius: "6px",
                }}
              >
                Notion Tasks
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {tasks.length > 0 ? (
                tasks.map((task, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: "24px",
                      lineHeight: "1.3",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "18px", flex: 1 }}>
                      <div
                        style={{
                          width: "24px",
                          height: "24px",
                          border: "3px solid #000000",
                          borderRadius: "4px",
                          display: "flex",
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ display: "flex", fontWeight: 800, color: "#000000" }}>
                        {task.title}
                      </div>
                    </div>
                    {task.tag && (
                      <div
                        style={{
                          display: "flex",
                          fontSize: "18px",
                          fontWeight: 800,
                          backgroundColor: task.status === "Doing" ? "#000000" : "#d5d5ce",
                          color: task.status === "Doing" ? "#f5f4ef" : "#000000",
                          padding: "4px 14px",
                          borderRadius: "6px",
                          marginLeft: "16px",
                          flexShrink: 0,
                          border: task.status === "Doing" ? "none" : "2px solid #000000",
                        }}
                      >
                        {task.tag}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div style={{ display: "flex", fontSize: "22px", fontStyle: "italic", color: "#333333", marginTop: "12px", fontWeight: 700 }}>
                  Không có công việc nào cần xử lý. Thảnh thơi đọc sách! ☕
                </div>
              )}
            </div>
          </div>

          {/* Vocabulary Card */}
          {showVocab && vocabCard && (
            <div
              style={{
                marginTop: "auto",
                marginBottom: showQuote ? "26px" : "0px",
                border: "3.5px solid #000000",
                borderRadius: "14px",
                padding: "18px 22px",
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#ffffff",
                boxShadow: "4px 4px 0px #000000",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "2px solid #e5e5e5",
                  paddingBottom: "8px",
                  marginBottom: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontSize: "17px",
                    fontWeight: 900,
                    letterSpacing: "1.5px",
                    textTransform: "uppercase",
                    color: "#000000",
                  }}
                >
                  📖 TỪ VỰNG HÔM NAY
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "15px",
                    fontWeight: 900,
                    backgroundColor: "#000000",
                    color: "#f5f4ef",
                    padding: "2px 10px",
                    borderRadius: "5px",
                  }}
                >
                  {vocabCard.status || "To Learn"}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: "16px" }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
                    <span style={{ display: "flex", fontSize: "32px", fontWeight: 900, fontFamily: "serif", color: "#000000" }}>
                      {vocabCard.word}
                    </span>
                    {vocabCard.ipa && (
                      <span style={{ display: "flex", fontSize: "19px", fontStyle: "italic", color: "#444444", fontWeight: 700 }}>
                        {vocabCard.ipa}
                      </span>
                    )}
                    {vocabCard.pos && (
                      <span style={{ display: "flex", fontSize: "17px", fontWeight: 800, color: "#666666" }}>
                        {`(${vocabCard.pos})`}
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", fontSize: "21px", fontWeight: 800, color: "#000000", marginTop: "4px" }}>
                    {vocabCard.meaning}
                  </div>

                  {vocabCard.example && (
                    <div
                      style={{
                        display: "flex",
                        fontSize: "18px",
                        fontStyle: "italic",
                        fontWeight: 700,
                        color: "#222222",
                        marginTop: "8px",
                        paddingLeft: "12px",
                        borderLeft: "4px solid #888888",
                        fontFamily: "serif",
                      }}
                    >
                      {`"${vocabCard.example}"`}
                    </div>
                  )}
                </div>

                {/* E-ink sketch drawing illustration from Notion */}
                <div
                  style={{
                    width: "150px",
                    height: "115px",
                    border: "2.5px solid #000000",
                    borderRadius: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#faf9f6",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  {vocabImageDataUri ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={vocabImageDataUri}
                      alt={vocabCard.word}
                      style={{
                        width: "140px",
                        height: "105px",
                        objectFit: "contain",
                      }}
                    />
                  ) : (
                    <svg
                      width="54"
                      height="54"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#000000"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      <path d="M8 7h8" />
                      <path d="M8 11h8" />
                    </svg>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Quote / Reflection Box */}
          {showQuote && (
            <div
              style={{
                marginTop: showVocab ? "0px" : "auto",
                border: "3px solid #000000",
                borderRadius: "10px",
                padding: "20px 24px",
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#ffffff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: "16px",
                  fontWeight: 900,
                  letterSpacing: "1.5px",
                  textTransform: "uppercase",
                  color: "#000000",
                  marginBottom: "8px",
                }}
              >
                💡 TÂM THẾ HÔM NAY
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "23px",
                  fontStyle: "italic",
                  lineHeight: "1.4",
                  color: "#000000",
                  fontFamily: "serif",
                  fontWeight: 700,
                }}
              >
                {`“${quote}”`}
              </div>
            </div>
          )}

          {/* Footer Metadata */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "24px",
              paddingTop: "14px",
              borderTop: "2px solid #999999",
              fontSize: "17px",
              color: "#333333",
              fontWeight: 800,
            }}
          >
            <div style={{ display: "flex" }}>
              {`Chu kỳ: 4 tiếng/lần • Vercel Serverless`}
            </div>
            <div style={{ display: "flex" }}>
              {`Kindle Paperwhite 3 • Wi-Fi OFF • Pin bền`}
            </div>
          </div>
        </div>
      ),
      {
        width,
        height,
      }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("Dashboard render error:", errorMsg);
    return new Response(`Render error: ${errorMsg}`, { status: 500 });
  }
}
