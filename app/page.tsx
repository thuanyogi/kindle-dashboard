"use client";

import { useState, useEffect } from "react";
import { Sliders, Copy, ExternalLink, Sun, Calendar, Check, Cloud, RefreshCw, BookOpen } from "lucide-react";
import { SECTION_TITLES, dashboardPreviewUrl } from "@/lib/dashboard-display-settings";
import { DashboardPreview } from "./components/dashboard-preview";

export default function Home() {
  const [title, setTitle] = useState(SECTION_TITLES.title);
  const [vocabTitle, setVocabTitle] = useState(SECTION_TITLES.vocabTitle);
  const [quoteTitle, setQuoteTitle] = useState(SECTION_TITLES.quoteTitle);
  const [calendarTitle, setCalendarTitle] = useState(SECTION_TITLES.calendarTitle);
  const [filterMode, setFilterMode] = useState("all_active");
  const [limit, setLimit] = useState(5);
  const [showWeather, setShowWeather] = useState(true);
  const [showLunar, setShowLunar] = useState(true);
  const [showProgress, setShowProgress] = useState(true);
  const [showVocab, setShowVocab] = useState(true);
  const [showCalendar, setShowCalendar] = useState(true);
  const [sizeMode, setSizeMode] = useState<"desk" | "standard">("desk");
  const [showQuote, setShowQuote] = useState(true);
  const [quote, setQuote] = useState("Tập trung cao độ vào những việc có giá trị lâu dài. Giảm bớt sự phân tâm một cách vô ích");
  const [location, setLocation] = useState("hanoi");
  // Default to Paperwhite 3/4 (6") based on user's device
  const [resolution, setResolution] = useState("pw34");
  const [liveTimestamp, setLiveTimestamp] = useState(() => Date.now());

  const [copied, setCopied] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);

  // Load cloud settings first, fallback to localStorage
  useEffect(() => {
    async function loadInitial() {
      let loadedFromCloud = false;
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const cloud = await res.json();
          if (cloud && Object.keys(cloud).length > 0) {
            if (cloud.title !== undefined) setTitle(cloud.title);
            if (cloud.vocabTitle !== undefined) setVocabTitle(cloud.vocabTitle);
            if (cloud.quoteTitle !== undefined) setQuoteTitle(cloud.quoteTitle);
            if (cloud.calendarTitle !== undefined) setCalendarTitle(cloud.calendarTitle);
            if (cloud.filterMode !== undefined) setFilterMode(cloud.filterMode);
            if (cloud.quote !== undefined) setQuote(cloud.quote);
            if (cloud.location !== undefined) setLocation(cloud.location);
            if (cloud.showVocab !== undefined) setShowVocab(cloud.showVocab);
            if (cloud.showCalendar !== undefined) setShowCalendar(cloud.showCalendar);
            if (cloud.sizeMode !== undefined) setSizeMode(cloud.sizeMode);
            if (cloud.limit !== undefined) setLimit(cloud.limit);
            if (cloud.showWeather !== undefined) setShowWeather(cloud.showWeather);
            if (cloud.showLunar !== undefined) setShowLunar(cloud.showLunar);
            if (cloud.showProgress !== undefined) setShowProgress(cloud.showProgress);
            if (cloud.showQuote !== undefined) setShowQuote(cloud.showQuote);
            if (cloud.resolution !== undefined) setResolution(cloud.resolution);
            loadedFromCloud = true;
          }
        }
      } catch (err) {
        console.warn("Could not fetch cloud settings initially:", err);
      }

      if (!loadedFromCloud) {
        try {
          const stored = localStorage.getItem("kindle_dashboard_settings");
          if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.title !== undefined) setTitle(parsed.title);
            if (parsed.vocabTitle !== undefined) setVocabTitle(parsed.vocabTitle);
            if (parsed.quoteTitle !== undefined) setQuoteTitle(parsed.quoteTitle);
            if (parsed.calendarTitle !== undefined) setCalendarTitle(parsed.calendarTitle);
            if (parsed.filterMode !== undefined) setFilterMode(parsed.filterMode);
            if (parsed.limit !== undefined) setLimit(parsed.limit);
            if (parsed.showWeather !== undefined) setShowWeather(parsed.showWeather);
            if (parsed.showLunar !== undefined) setShowLunar(parsed.showLunar);
            if (parsed.showProgress !== undefined) setShowProgress(parsed.showProgress);
            if (parsed.showVocab !== undefined) setShowVocab(parsed.showVocab);
            if (parsed.showCalendar !== undefined) setShowCalendar(parsed.showCalendar);
            if (parsed.sizeMode !== undefined) setSizeMode(parsed.sizeMode);
            if (parsed.showQuote !== undefined) setShowQuote(parsed.showQuote);
            if (parsed.quote !== undefined) setQuote(parsed.quote);
            if (parsed.location !== undefined) setLocation(parsed.location);
            if (parsed.resolution !== undefined) setResolution(parsed.resolution);
          }
        } catch (e) {
          console.error("Failed to load settings from localStorage", e);
        }
      }
      setIsLoaded(true);
    }

    loadInitial();
  }, []);

  // Auto-save to localStorage whenever settings change after initial load
  useEffect(() => {
    if (!isLoaded) return;
    const settings = {
      title,
      vocabTitle,
      quoteTitle,
      calendarTitle,
      filterMode,
      limit,
      showWeather,
      showLunar,
      showProgress,
      showVocab,
      showCalendar,
      sizeMode,
      showQuote,
      quote,
      location,
      resolution,
    };
    try {
      localStorage.setItem("kindle_dashboard_settings", JSON.stringify(settings));
    } catch (e) {
      console.error("Failed to save settings", e);
    }
  }, [isLoaded, title, vocabTitle, quoteTitle, calendarTitle, filterMode, limit, showWeather, showLunar, showProgress, showVocab, showCalendar, sizeMode, showQuote, quote, location, resolution]);

  const previewUrl = dashboardPreviewUrl({
    title, vocabTitle, quoteTitle, calendarTitle, filterMode, limit,
    showWeather, showLunar, showProgress, showVocab, showCalendar,
    sizeMode, showQuote, quote, location, resolution,
  }, liveTimestamp);

  // Build clean static API URL for Kindle
  const cleanKindleUrl = typeof window !== "undefined"
    ? `${window.location.origin}/api/dashboard.png`
    : "https://kindle-dashboard-sigma.vercel.app/api/dashboard.png";

  const copyUrl = () => {
    navigator.clipboard.writeText(cleanKindleUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const saveToCloudAndLocal = async () => {
    setSavingCloud(true);
    setSaveError("");
    setCloudSynced(false);
    const settings = {
      title,
      vocabTitle,
      quoteTitle,
      calendarTitle,
      filterMode,
      limit,
      showWeather,
      showLunar,
      showProgress,
      showVocab,
      showCalendar,
      sizeMode,
      showQuote,
      quote,
      location,
      resolution,
    };

    // Save locally
    try {
      localStorage.setItem("kindle_dashboard_settings", JSON.stringify(settings));
    } catch {
      // Shared settings can still be saved when browser storage is unavailable.
    }

    // Save to Cloud API
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("Không lưu được cài đặt lên máy chủ. Vui lòng thử lại.");
      if (res.ok) {
        setCloudSynced(true);
        setLiveTimestamp(Date.now());
        setTimeout(() => setCloudSynced(false), 3000);
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Không lưu được cài đặt lên máy chủ.");
    } finally {
      setSavingCloud(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-8 border-b border-slate-800 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider">
                Vercel Serverless
              </span>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Cài đặt dùng chung
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-2 text-white">
              Kindle Dashboard Hub
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Đổi tiêu đề, nội dung và bố cục; lưu để Kindle nhận ở lần tải ảnh tiếp theo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={saveToCloudAndLocal}
              disabled={savingCloud || !isLoaded}
              className={`flex items-center gap-2 font-bold px-5 py-2.5 rounded-xl text-sm transition shadow-lg ${
                cloudSynced
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-emerald-600 hover:bg-emerald-500 text-white"
              }`}
            >
              {savingCloud ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : cloudSynced ? (
                <Check size={16} />
              ) : (
                <Cloud size={16} />
              )}
              {savingCloud
                ? "Đang lưu lên máy chủ..."
                : cloudSynced
                ? "Đã lưu lên máy chủ"
                : "Lưu cài đặt"}
            </button>
            <button
              onClick={copyUrl}
              className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-sm transition"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Đã copy Link!" : "Copy Link Kindle"}
            </button>
            <a
              href="/api/dashboard.png"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-sm border border-slate-700 transition"
            >
              <ExternalLink size={16} />
              Mở ảnh PNG
            </a>
          </div>
        </header>

        {saveError && <p role="alert" className="text-red-300 mb-4">{saveError}</p>}

      {/* Cloud sync banner */}
        <div className="bg-sky-950/40 border border-sky-800/60 rounded-xl p-3.5 mb-6 flex items-center justify-between text-xs text-sky-200">
          <div className="flex items-center gap-2.5">
            <Cloud className="text-sky-400 flex-shrink-0" size={18} />
            <span>
              <strong>Đồng bộ tự động không cần cắm dây USB:</strong> Mỗi khi bạn đổi câu Quote hoặc bật/tắt Từ vựng tiếng Anh và nhấn nút <strong>Lưu cài đặt</strong>, máy chủ Vercel sẽ tự lưu lên đám mây. Kindle chỉ cần kéo ảnh gốc là tự nhận nội dung mới!
            </span>
          </div>
        </div>

        {/* Main Grid: Left Controls, Right Mockup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-sky-400 flex items-center gap-2">
                  <Sliders size={18} />
                  Tùy biến hiển thị
                </h2>
                <span className="text-xs text-emerald-400 bg-emerald-950/50 border border-emerald-800/50 px-2 py-0.5 rounded-md">
                  Tùy chỉnh
                </span>
              </div>

              <div className="space-y-4">
                {/* Quote / Tâm thế */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-sky-300 uppercase tracking-wider">
                      💬 Câu châm ngôn / Ghi chú hôm nay
                    </label>
                  </div>
                  <textarea
                    rows={3}
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="Nhập câu tâm thế, mục tiêu hoặc ghi chú hôm nay..."
                    className="w-full bg-slate-950 border border-sky-500/40 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-sky-400 transition"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Nhấn nút <strong>Lưu cài đặt</strong> ở trên cùng để xuất bản nội dung cho lần tải ảnh tiếp theo của Kindle.
                  </p>
                </div>

                {/* Title */}
                <div>
                  <label htmlFor="task-title" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Tiêu đề phần công việc
                  </label>
                  <input
                    type="text"
                    id="task-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label htmlFor="vocabTitle" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Tiêu đề phần từ vựng</label>
                  <input id="vocabTitle" type="text" value={vocabTitle} onChange={(e) => setVocabTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500" />
                </div>

                <div>
                  <label htmlFor="quoteTitle" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Tiêu đề phần tâm thế</label>
                  <input id="quoteTitle" type="text" value={quoteTitle} onChange={(e) => setQuoteTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500" />
                </div>

                <div>
                  <label htmlFor="calendarTitle" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Tiêu đề lịch tuần</label>
                  <input id="calendarTitle" type="text" value={calendarTitle} onChange={(e) => setCalendarTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500" />
                </div>

                <p className="text-[11px] text-slate-400">Các ô đang hiển thị tiêu đề hiện tại. Bạn có thể sửa cả chữ thường và biểu tượng; để trống sẽ dùng tiêu đề mặc định.</p>

                {/* Filter */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Bộ lọc Task Notion
                  </label>
                  <select
                    value={filterMode}
                    onChange={(e) => setFilterMode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="all_active">Tất cả việc đang hoạt động (Next, Doing, Inbox)</option>
                    <option value="today_next">Hôm nay + Trạng thái Next & Doing</option>
                    <option value="doing_only">Chỉ việc đang làm (Doing)</option>
                  </select>
                </div>

                {/* Limit */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Số task hiển thị (tối đa)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={5}
                    value={limit}
                    onChange={(e) => setLimit(parseInt(e.target.value) || 5)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Size Mode */}
                <div>
                  <label className="block text-xs font-semibold text-sky-300 uppercase tracking-wider mb-1.5">
                    Tỷ lệ kích thước hiển thị (Size Mode)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSizeMode("desk")}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition text-left flex flex-col gap-0.5 ${
                        sizeMode === "desk"
                          ? "bg-sky-500 text-slate-950 border-sky-400 shadow"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      <span className="font-black">🖥️ Để bàn (50cm)</span>
                      <span className="text-[10px] opacity-80">Chữ to rõ ràng, hình vẽ lớn</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSizeMode("standard")}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition text-left flex flex-col gap-0.5 ${
                        sizeMode === "standard"
                          ? "bg-sky-500 text-slate-950 border-sky-400 shadow"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      <span className="font-black">📖 Cầm tay (25cm)</span>
                      <span className="text-[10px] opacity-80">Cỡ chuẩn, vừa vặn</span>
                    </button>
                  </div>
                </div>

                {/* Resolution */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Đời máy Kindle
                  </label>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="pw34">Paperwhite 3 / Paperwhite 4 / Voyage (1072x1448) - Mặc định</option>
                    <option value="basic">Kindle Basic / Touch (758x1024)</option>
                    <option value="pw5">Paperwhite 5 (1236x1648)</option>
                  </select>
                </div>

                {/* Location */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Khu vực dự báo thời tiết
                  </label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="hanoi">Hà Nội</option>
                    <option value="hcm">TP. Hồ Chí Minh</option>
                    <option value="danang">Đà Nẵng</option>
                  </select>
                </div>

                {/* Toggles */}
                <div className="pt-2 border-t border-slate-800">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                    Bật / Tắt các Module
                  </label>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2 rounded-lg border border-slate-800 hover:border-slate-700">
                      <input
                        type="checkbox"
                        checked={showCalendar}
                        onChange={(e) => setShowCalendar(e.target.checked)}
                        className="rounded accent-sky-500"
                      />
                      <Calendar size={14} className="text-sky-300" />
                      <span className="font-semibold text-sky-200">Lịch tuần 7 ngày</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2 rounded-lg border border-slate-800 hover:border-slate-700">
                      <input
                        type="checkbox"
                        checked={showVocab}
                        onChange={(e) => setShowVocab(e.target.checked)}
                        className="rounded accent-sky-500"
                      />
                      <BookOpen size={14} className="text-sky-400" />
                      <span className="font-semibold text-sky-200">Từ vựng mỗi ngày</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2 rounded-lg border border-slate-800 hover:border-slate-700">
                      <input
                        type="checkbox"
                        checked={showWeather}
                        onChange={(e) => setShowWeather(e.target.checked)}
                        className="rounded accent-sky-500"
                      />
                      <Sun size={14} className="text-amber-400" />
                      <span>Thời tiết & AQI</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2 rounded-lg border border-slate-800 hover:border-slate-700">
                      <input
                        type="checkbox"
                        checked={showLunar}
                        onChange={(e) => setShowLunar(e.target.checked)}
                        className="rounded accent-sky-500"
                      />
                      <span>🌙 Lịch Âm (Can chi)</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2 rounded-lg border border-slate-800 hover:border-slate-700">
                      <input
                        type="checkbox"
                        checked={showProgress}
                        onChange={(e) => setShowProgress(e.target.checked)}
                        className="rounded accent-sky-500"
                      />
                      <Calendar size={14} className="text-emerald-400" />
                      <span>Tiến độ năm (%)</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2 rounded-lg border border-slate-800 hover:border-slate-700 col-span-2">
                      <input
                        type="checkbox"
                        checked={showQuote}
                        onChange={(e) => setShowQuote(e.target.checked)}
                        className="rounded accent-sky-500"
                      />
                      <span>💡 Khung châm ngôn / Tâm thế</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {isLoaded && <DashboardPreview url={previewUrl} resolution={resolution} onRefresh={() => setLiveTimestamp(Date.now())} />}
        </div>
      </div>
    </div>
  );
}
