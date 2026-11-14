import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { solarToLunar } from "@/lib/lunar";
import { fetchWeather, WeatherData } from "@/lib/weather";
import { fetchNotionTasks, NotionTask } from "@/lib/notion";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const title = searchParams.get("title") || "⚡ TẬP TRUNG HÔM NAY";
    const quote = searchParams.get("quote") || "Tập trung cao độ vào những việc có giá trị lâu dài. Giảm bớt sự phân tâm.";
    const filterMode = searchParams.get("filter") || "today_next";
    const limit = parseInt(searchParams.get("limit") || "5", 10);
    const showWeather = searchParams.get("weather") !== "0";
    const showLunar = searchParams.get("lunar") !== "0";
    const showProgress = searchParams.get("progress") !== "0";
    const showQuote = searchParams.get("quoteBox") !== "0";
    const width = parseInt(searchParams.get("w") || "1236", 10);
    const height = parseInt(searchParams.get("h") || "1648", 10);
    const lat = parseFloat(searchParams.get("lat") || "10.7769");
    const lon = parseFloat(searchParams.get("lon") || "106.7009");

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
            color: "#111111",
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
              borderBottom: "4px solid #111111",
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
                <div style={{ display: "flex", fontSize: "56px", fontWeight: 800, letterSpacing: "-1px", lineHeight: 1.1 }}>
                  {dateStr}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    fontSize: "24px",
                    fontWeight: 600,
                    color: "#444444",
                    marginTop: "8px",
                  }}
                >
                  <span style={{ display: "flex" }}>{timeStr}</span>
                  {showLunar && (
                    <span
                      style={{
                        display: "flex",
                        backgroundColor: "#111111",
                        color: "#f5f4ef",
                        padding: "2px 10px",
                        borderRadius: "6px",
                        fontSize: "20px",
                        fontWeight: 700,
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
                  <div style={{ display: "flex", fontSize: "52px", fontWeight: 800, lineHeight: 1 }}>
                    {`${weather.temp}°C`}
                  </div>
                  <div style={{ display: "flex", fontSize: "20px", fontWeight: 600, color: "#444444", marginTop: "6px" }}>
                    {`${weather.desc} • ${weather.tmin}°-${weather.tmax}°`}
                  </div>
                  {weather.aqi && (
                    <div
                      style={{
                        display: "flex",
                        border: "2px solid #111111",
                        borderRadius: "14px",
                        padding: "2px 12px",
                        fontSize: "18px",
                        fontWeight: 700,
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
                  borderTop: "2px dashed #cccccc",
                }}
              >
                <div style={{ display: "flex", fontSize: "20px", fontWeight: 700, color: "#444444" }}>
                  {`Năm ${vnTime.getFullYear()}: ${yearPct}%`}
                </div>
                <div
                  style={{
                    flex: 1,
                    height: "16px",
                    border: "2px solid #111111",
                    display: "flex",
                    padding: "2px",
                  }}
                >
                  <div style={{ width: `${yearPct}%`, height: "100%", backgroundColor: "#111111", display: "flex" }} />
                </div>
                <div style={{ display: "flex", fontSize: "20px", fontWeight: 700, color: "#444444" }}>
                  {`Còn ${daysLeft} ngày`}
                </div>
              </div>
            )}
          </div>

          {/* Tasks */}
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "2px solid #111111",
                paddingBottom: "8px",
                marginBottom: "20px",
              }}
            >
              <div style={{ display: "flex", fontSize: "24px", fontWeight: 800, letterSpacing: "1.5px", textTransform: "uppercase" }}>
                {title}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "18px",
                  fontWeight: 700,
                  border: "2px solid #555555",
                  padding: "2px 10px",
                  borderRadius: "6px",
                }}
              >
                {`Notion Tasks (${tasks.length})`}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {tasks.map((task, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 16px",
                    border: "2px solid #dddddd",
                    borderRadius: "8px",
                    backgroundColor: "#ffffff",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "16px", flex: 1 }}>
                    <div
                      style={{
                        width: "26px",
                        height: "26px",
                        border: "3px solid #111111",
                        borderRadius: "6px",
                        display: "flex",
                      }}
                    />
                    <div style={{ display: "flex", fontSize: "26px", fontWeight: 600, color: "#111111", lineHeight: 1.3 }}>
                      {task.title}
                    </div>
                  </div>

                  {task.tag && (
                    <div
                      style={{
                        display: "flex",
                        fontSize: "18px",
                        fontWeight: 700,
                        backgroundColor: task.status === "Doing" ? "#111111" : "#e5e5dc",
                        color: task.status === "Doing" ? "#f5f4ef" : "#111111",
                        padding: "4px 12px",
                        borderRadius: "6px",
                        marginLeft: "16px",
                      }}
                    >
                      {task.tag}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Quote */}
            {showQuote && quote && (
              <div
                style={{
                  marginTop: "auto",
                  border: "3px solid #111111",
                  padding: "20px 24px",
                  borderRadius: "8px",
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: "#ffffff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontSize: "18px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "1px",
                    marginBottom: "8px",
                    color: "#555555",
                  }}
                >
                  {"💡 TÂM THẾ HÔM NAY"}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "24px",
                    fontStyle: "italic",
                    lineHeight: 1.4,
                    color: "#222222",
                  }}
                >
                  {`“${quote}”`}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "24px",
              paddingTop: "16px",
              borderTop: "2px solid #cccccc",
              fontSize: "18px",
              fontWeight: 600,
              color: "#666666",
            }}
          >
            <div style={{ display: "flex" }}>{`Cập nhật: ${timeStr} • Tần suất: 4 tiếng/lần • Vercel Edge`}</div>
            <div style={{ display: "flex" }}>{"Wi-Fi OFF • Pin e-Ink tối ưu"}</div>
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
    return new Response(JSON.stringify({ error: errorMsg }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
