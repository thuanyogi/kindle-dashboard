import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { solarToLunar } from "@/lib/lunar";
import { fetchWeather, WeatherData } from "@/lib/weather";
import { fetchNotionTasks, NotionTask, NotionTasksError } from "@/lib/notion";
import { getCloudSettings } from "@/lib/cloud-settings";
import { getWordOfTheDay } from "@/lib/vocab";
import { taskBadge, vietnamDateString } from "@/lib/task-deadline-label";

import { SECTION_TITLES, sectionTitle } from "@/lib/dashboard-display-settings";

export const runtime = "edge";

const RESOLUTIONS: Record<string, { w: number; h: number }> = {
  pw34: { w: 1072, h: 1448 },
  pw5: { w: 1236, h: 1648 },
  basic: { w: 1024, h: 758 },
  oasis: { w: 1264, h: 1680 },
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Always check Cloud Settings first so web edits apply to Kindle automatically
    const cloud = await getCloudSettings();

    const title = sectionTitle(searchParams.get("title") ?? cloud.title, SECTION_TITLES.title);
    const vocabTitle = sectionTitle(searchParams.get("vocabTitle") ?? cloud.vocabTitle, SECTION_TITLES.vocabTitle);
    const quoteTitle = sectionTitle(searchParams.get("quoteTitle") ?? cloud.quoteTitle, SECTION_TITLES.quoteTitle);
    const calendarTitle = sectionTitle(searchParams.get("calendarTitle") ?? cloud.calendarTitle, SECTION_TITLES.calendarTitle);
    const quote = searchParams.get("quote") ?? cloud.quote ?? "Tập trung cao độ vào những việc có giá trị lâu dài. Giảm bớt sự phân tâm một cách vô ích";
    const filterMode = searchParams.get("filter") || cloud.filterMode || "all_active";
    const limit = Math.max(1, Math.min(5, parseInt(searchParams.get("limit") ?? String(cloud.limit ?? 5), 10) || 5));
    const showWeather = searchParams.has("weather") ? searchParams.get("weather") !== "0" : cloud.showWeather ?? true;
    const showLunar = searchParams.has("lunar") ? searchParams.get("lunar") !== "0" : cloud.showLunar ?? true;
    const showProgress = searchParams.has("progress") ? searchParams.get("progress") !== "0" : cloud.showProgress ?? true;
    const showQuote = searchParams.has("quoteBox") ? searchParams.get("quoteBox") !== "0" : cloud.showQuote ?? true;
    const showVocab = searchParams.get("vocab") !== null
      ? searchParams.get("vocab") !== "0"
      : cloud.showVocab !== undefined
      ? cloud.showVocab
      : true;
    const showCalendar = searchParams.get("calendar") !== null
      ? searchParams.get("calendar") !== "0"
      : cloud.showCalendar !== undefined
      ? cloud.showCalendar
      : true;

    const sizeMode = searchParams.get("size") || cloud.sizeMode || "desk";
    const isDesk = sizeMode === "desk";

    const resolution = searchParams.get("res") || cloud.resolution || "pw34";
    const baseRes = RESOLUTIONS[resolution] || { w: 1072, h: 1448 };
    const width = parseInt(searchParams.get("w") || String(baseRes.w), 10);
    const height = parseInt(searchParams.get("h") || String(baseRes.h), 10);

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
    
    // Week calculations for horizontal calendar
    const currentDay = vnTime.getDay();
    const diffToMonday = (currentDay === 0 ? -6 : 1) - currentDay;
    const mondayDate = new Date(vnTime);
    mondayDate.setDate(vnTime.getDate() + diffToMonday);

    const weekLabels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
    const weekDays = weekLabels.map((label, index) => {
      const d = new Date(mondayDate);
      d.setDate(mondayDate.getDate() + index);
      const isToday = d.getDate() === vnTime.getDate() && d.getMonth() === vnTime.getMonth();
      return {
        label,
        dayNum: d.getDate(),
        isToday,
      };
    });

    const firstDayOfYear = new Date(vnTime.getFullYear(), 0, 1);
    const pastDays = (vnTime.getTime() - firstDayOfYear.getTime()) / 86400000;
    const weekNumber = Math.ceil((pastDays + firstDayOfYear.getDay() + 1) / 7);

    const vocabCard = getWordOfTheDay(now);
    // Yesterday's word (Vietnam calendar) for a one-line review under today's card.
    const reviewCard = getWordOfTheDay(new Date(now.getTime() - 86400000));
    const showReview = !!reviewCard && reviewCard.word !== vocabCard?.word;
    const todayStr = vietnamDateString(now);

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
    let taskError: string | null = null;
    try {
      tasks = await fetchNotionTasks(undefined, undefined, filterMode, limit);
    } catch (error) {
      taskError = error instanceof NotionTasksError
        ? error.message
        : "Không tải được công việc từ Notion. Vui lòng thử lại sau.";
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
            padding: isDesk ? "48px 46px" : "54px 48px",
            fontFamily: "sans-serif",
            boxSizing: "border-box",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              borderBottom: "2px solid #000000",
              paddingBottom: isDesk ? "18px" : "22px",
              marginBottom: isDesk ? "24px" : "28px",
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
                <div style={{ display: "flex", fontSize: isDesk ? "56px" : "52px", fontWeight: 900, letterSpacing: "-1px", lineHeight: 1.1 }}>
                  {dateStr}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    fontSize: isDesk ? "26px" : "24px",
                    fontWeight: 800,
                    color: "#000000",
                    marginTop: "6px",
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
                        fontSize: isDesk ? "21px" : "19px",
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
                  <div style={{ display: "flex", fontSize: isDesk ? "54px" : "50px", fontWeight: 900, lineHeight: 1 }}>
                    {`${weather.temp}°C`}
                  </div>
                  <div style={{ display: "flex", fontSize: isDesk ? "22px" : "20px", fontWeight: 800, color: "#000000", marginTop: "6px" }}>
                    {`${weather.desc} • ${weather.tmin}°-${weather.tmax}°`}
                  </div>
                  {weather.aqi && (
                    <div
                      style={{
                        display: "flex",
                        border: "1.5px solid #000000",
                        borderRadius: "14px",
                        padding: "2px 14px",
                        fontSize: isDesk ? "19px" : "17px",
                        fontWeight: 900,
                        backgroundColor: "#ffffff",
                        marginTop: "8px",
                      }}
                    >
                      {`AQI ${weather.aqi}`}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Tasks */}
          <div style={{ display: "flex", flexDirection: "column", flexShrink: 0 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "2px solid #000000",
                paddingBottom: "8px",
                marginBottom: isDesk ? "22px" : "18px",
              }}
            >
              <div style={{ display: "flex", fontSize: isDesk ? "27px" : "24px", fontWeight: 900, letterSpacing: "1.5px", textTransform: "none" }}>
                {title}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: isDesk ? "17px" : "15px",
                  fontWeight: 800,
                  border: "1.5px solid #000000",
                  padding: "2px 10px",
                  borderRadius: "6px",
                }}
              >
                Notion Tasks
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: isDesk ? "22px" : "18px" }}>
              {taskError ? (
                <div style={{ display: "flex", fontSize: isDesk ? "22px" : "20px", color: "#000000", marginTop: "10px", fontWeight: 800 }}>
                  {taskError}
                </div>
              ) : tasks.length > 0 ? (
                tasks.map((task, idx) => {
                  const badge = taskBadge(task, todayStr);
                  return (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: isDesk ? "27px" : "23px",
                      lineHeight: "1.3",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "16px", flex: 1 }}>
                      <div
                        style={{
                          width: isDesk ? "27px" : "23px",
                          height: isDesk ? "27px" : "23px",
                          border: "2px solid #000000",
                          borderRadius: "5px",
                          display: "flex",
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ display: "flex", fontWeight: 800, color: "#000000" }}>
                        {task.title}
                      </div>
                    </div>
                    {badge && (
                      <div
                        style={{
                          display: "flex",
                          fontSize: isDesk ? "18px" : "16px",
                          fontWeight: 800,
                          backgroundColor: badge.urgent ? "#000000" : "#d5d5ce",
                          color: badge.urgent ? "#f5f4ef" : "#000000",
                          padding: "3px 12px",
                          borderRadius: "6px",
                          marginLeft: "16px",
                          flexShrink: 0,
                          border: badge.urgent ? "none" : "1.5px solid #000000",
                        }}
                      >
                        {badge.text}
                      </div>
                    )}
                  </div>
                  );
                })
              ) : (
                <div style={{ display: "flex", fontSize: isDesk ? "22px" : "20px", fontStyle: "italic", color: "#333333", marginTop: "10px", fontWeight: 700 }}>
                  Không có công việc nào cần xử lý. Thảnh thơi đọc sách! ☕
                </div>
              )}
            </div>
          </div>

          {/* Dải Lịch Tuần Ngang (Horizontal Week Calendar) */}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", paddingTop: "40px", paddingBottom: "40px", flexShrink: 0 }}>
          {showCalendar && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                border: "none",
                borderRadius: "0px",
                backgroundColor: "transparent",
                padding: "0px",
                marginTop: "0px",
                marginBottom: "0px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "none",
                  paddingBottom: "6px",
                  marginBottom: "8px",
                  fontSize: isDesk ? "16px" : "14px",
                  fontWeight: 900,
                  letterSpacing: "1px",
                  color: "#444444",
                  textTransform: "none",
                }}
              >
                <span style={{ display: "flex" }}>{calendarTitle} {weekNumber}</span>
                <span style={{ display: "flex" }}>
                  THÁNG {vnTime.getMonth() + 1} / {vnTime.getFullYear()}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                {weekDays.map((d, idx) => (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: isDesk ? "7px 0" : "5px 0",
                      borderRadius: "8px",
                      backgroundColor: d.isToday ? "#000000" : "transparent",
                      color: d.isToday ? "#f5f4ef" : "#000000",
                      border: "none",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        fontSize: isDesk ? "15px" : "13px",
                        fontWeight: 800,
                        color: d.isToday ? "#e0e0e0" : "#666666",
                      }}
                    >
                      {d.label}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        fontSize: isDesk ? "25px" : "21px",
                        fontWeight: 900,
                        marginTop: "2px",
                      }}
                    >
                      {d.dayNum}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          </div>

          {/* Vocabulary Card */}
          {showVocab && vocabCard && (
            <div
              style={{
                marginTop: "0px",
                flexShrink: 0,
                marginBottom: showQuote ? (isDesk ? "28px" : "24px") : "0px",
                border: "1.5px solid #000000",
                borderRadius: "14px",
                padding: isDesk ? "16px 20px" : "14px 18px",
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#ffffff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "2px solid #e5e5e5",
                  paddingBottom: "8px",
                  marginBottom: "10px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontSize: isDesk ? "18px" : "16px",
                    fontWeight: 900,
                    letterSpacing: "1.5px",
                    textTransform: "none",
                    color: "#000000",
                  }}
                >
                  {vocabTitle}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: isDesk ? "15px" : "13px",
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
                <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: "18px" }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "10px", flexWrap: "wrap" }}>
                    <span style={{ display: "flex", fontSize: isDesk ? "36px" : "31px", fontWeight: 900, fontFamily: "serif", color: "#000000" }}>
                      {vocabCard.word}
                    </span>
                    {vocabCard.ipa && (
                      <span style={{ display: "flex", fontSize: isDesk ? "20px" : "18px", fontStyle: "italic", color: "#444444", fontWeight: 700 }}>
                        {vocabCard.ipa}
                      </span>
                    )}
                    {vocabCard.pos && (
                      <span style={{ display: "flex", fontSize: isDesk ? "18px" : "16px", fontWeight: 800, color: "#666666" }}>
                        {`(${vocabCard.pos})`}
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", fontSize: isDesk ? "24px" : "21px", fontWeight: 800, color: "#000000", marginTop: "4px" }}>
                    {vocabCard.meaning}
                  </div>

                  {/* Từ trái nghĩa (Antonym) */}
                  {vocabCard.antonym && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: isDesk ? "19px" : "17px",
                        fontWeight: 800,
                        marginTop: "6px",
                      }}
                    >
                      <span
                        style={{
                          display: "flex",
                          backgroundColor: "#000000",
                          color: "#ffffff",
                          fontSize: isDesk ? "13px" : "11px",
                          fontWeight: 900,
                          padding: "1px 7px",
                          borderRadius: "4px",
                          letterSpacing: "0.5px",
                          textTransform: "none",
                        }}
                      >
                        Trái nghĩa
                      </span>
                      <span style={{ display: "flex", fontWeight: 800, color: "#111111" }}>
                        {vocabCard.antonym}
                      </span>
                    </div>
                  )}

                  {vocabCard.example && (
                    <div
                      style={{
                        display: "flex",
                        fontSize: isDesk ? "19px" : "17px",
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
                    width: isDesk ? "245px" : "180px",
                    height: isDesk ? "170px" : "130px",
                    border: "1.5px solid #d4d4d8",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#faf9f6",
                    overflow: "hidden",
                    flexShrink: 0,
                    padding: "4px",
                  }}
                >
                  {vocabImageDataUri ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={vocabImageDataUri}
                      alt={vocabCard.word}
                      style={{
                        width: isDesk ? "235px" : "170px",
                        height: isDesk ? "160px" : "120px",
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

              {/* Ôn từ hôm qua */}
              {showReview && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginTop: "12px",
                    paddingTop: "10px",
                    borderTop: "2px solid #e5e5e5",
                    fontSize: isDesk ? "19px" : "17px",
                    fontWeight: 800,
                    color: "#111111",
                  }}
                >
                  <span
                    style={{
                      display: "flex",
                      border: "1.5px solid #000000",
                      fontSize: isDesk ? "13px" : "11px",
                      fontWeight: 900,
                      padding: "1px 7px",
                      borderRadius: "4px",
                      letterSpacing: "0.5px",
                      flexShrink: 0,
                    }}
                  >
                    Ôn hôm qua
                  </span>
                  <span style={{ display: "flex", fontFamily: "serif", fontWeight: 900, flexShrink: 0 }}>{reviewCard.word}</span>
                  <span style={{ display: "flex", color: "#333333" }}>{`— ${reviewCard.meaning}`}</span>
                  {reviewCard.antonym && (
                    <span style={{ display: "flex", color: "#555555", fontWeight: 700 }}>{`≠ ${reviewCard.antonym}`}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Quote / Reflection Box */}
          {showQuote && (
            <div
              style={{
                marginTop: "0px",
                flexShrink: 0,
                border: "1.5px solid #000000",
                borderRadius: "12px",
                padding: isDesk ? "16px 20px" : "18px 22px",
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#ffffff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: isDesk ? "16px" : "15px",
                  fontWeight: 900,
                  letterSpacing: "1.5px",
                  textTransform: "none",
                  color: "#000000",
                  marginBottom: "6px",
                }}
              >
                {quoteTitle}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: isDesk ? "25px" : "22px",
                  fontStyle: "italic",
                  lineHeight: "1.35",
                  color: "#000000",
                  fontFamily: "serif",
                  fontWeight: 700,
                  textAlign: "center",
                  maxWidth: "720px",
                  alignSelf: "center",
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
              flexShrink: 0,
              paddingTop: "12px",
              borderTop: "2px solid #999999",
              fontSize: isDesk ? "17px" : "15px",
              color: "#333333",
              fontWeight: 800,
            }}
          >
            {showProgress ? (
              <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: 1 }}>
                <span style={{ display: "flex" }}>{`Năm ${vnTime.getFullYear()}: ${yearPct}%`}</span>
                <div
                  style={{
                    display: "flex",
                    flex: 1,
                    height: "10px",
                    border: "1.5px solid #000000",
                    borderRadius: "5px",
                    backgroundColor: "#ffffff",
                    overflow: "hidden",
                  }}
                >
                  <div style={{ display: "flex", width: `${yearPct}%`, height: "100%", backgroundColor: "#000000" }} />
                </div>
                <span style={{ display: "flex" }}>{`Còn ${daysLeft} ngày`}</span>
              </div>
            ) : (
              <div style={{ display: "flex", justifyContent: "space-between", flex: 1 }}>
              <div style={{ display: "flex" }}>
                {`Chu kỳ: 4 tiếng/lần • Vercel Serverless`}
              </div>
              <div style={{ display: "flex" }}>
                {`Kindle Paperwhite 3 • Wi-Fi OFF • Pin bền`}
              </div>
              </div>
            )}
          </div>
        </div>
      ),
      {
        width,
        height,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("Dashboard render error:", errorMsg);
    return new Response(`Render error: ${errorMsg}`, { status: 500 });
  }
}
