"use client";

import { useState, useEffect } from "react";
import { Sliders, Copy, ExternalLink, Sun, Calendar, Check, Cloud, RefreshCw, BookOpen, Image as ImageIcon, LayoutDashboard } from "lucide-react";
import { getWordOfTheDay, VocabCard } from "@/lib/vocab";

export default function Home() {
  const [title, setTitle] = useState("⚡ TẬP TRUNG HÔM NAY");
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
  const [previewTab, setPreviewTab] = useState<"mockup" | "live">("mockup");
  const [liveTimestamp, setLiveTimestamp] = useState(Date.now());
  const [todayVocab, setTodayVocab] = useState<VocabCard | null>(null);

  const [copied, setCopied] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Initialize Word of the Day
  useEffect(() => {
    try {
      setTodayVocab(getWordOfTheDay());
    } catch (e) {
      console.warn("Could not load word of the day:", e);
    }
  }, []);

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
            if (cloud.filterMode !== undefined) setFilterMode(cloud.filterMode);
            if (cloud.quote !== undefined) setQuote(cloud.quote);
            if (cloud.location !== undefined) setLocation(cloud.location);
            if (cloud.showVocab !== undefined) setShowVocab(cloud.showVocab);
            if (cloud.showCalendar !== undefined) setShowCalendar(cloud.showCalendar);
            if (cloud.sizeMode !== undefined) setSizeMode(cloud.sizeMode);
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
  }, [isLoaded, title, filterMode, limit, showWeather, showLunar, showProgress, showVocab, showCalendar, sizeMode, showQuote, quote, location, resolution]);

  // Sample tasks for interactive preview
  const sampleTasks = [
    { title: "Hoàn thiện hệ thống BBS", status: "Doing", tag: "Đang làm" },
    { title: "Hoàn thiện Javisbot mọi tính năng", status: "Next", tag: "Ưu tiên" },
    { title: "Setup quảng cáo cho dịch vụ", status: "Inbox", tag: "Kế hoạch" },
    { title: "Public mời sử dụng", status: "Inbox", tag: "22/11" },
    { title: "Test sử dụng và onboard", status: "Inbox", tag: "22/11" },
    { title: "Hoàn thiện trolyzeplao.io.vn", status: "Doing", tag: "Đang làm" },
  ];

  let filtered = [...sampleTasks];
  if (filterMode === "doing_only") {
    filtered = filtered.filter((t) => t.status === "Doing");
  } else if (filterMode === "today_next") {
    filtered = filtered.filter((t) => t.status === "Doing" || t.status === "Next");
  }
  const displayedTasks = filtered.slice(0, limit);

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
    const settings = {
      title,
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
    localStorage.setItem("kindle_dashboard_settings", JSON.stringify(settings));

    // Save to Cloud API
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setCloudSynced(true);
        setLiveTimestamp(Date.now());
        setTimeout(() => setCloudSynced(false), 3000);
      }
    } catch (err) {
      console.error("Failed to push settings to cloud:", err);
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
                Tự động đồng bộ Đám mây
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-2 text-white">
              Kindle Dashboard Hub
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Đổi Quote, chọn hiển thị Từ vựng & Task ở đây — Kindle sẽ tự động cập nhật ngay chu kỳ tiếp theo!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={saveToCloudAndLocal}
              disabled={savingCloud}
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
                ? "Đang lưu lên Cloud..."
                : cloudSynced
                ? "Đã đồng bộ lên Kindle!"
                : "Lưu Cài đặt & Quote"}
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

        {/* Cloud sync banner */}
        <div className="bg-sky-950/40 border border-sky-800/60 rounded-xl p-3.5 mb-6 flex items-center justify-between text-xs text-sky-200">
          <div className="flex items-center gap-2.5">
            <Cloud className="text-sky-400 flex-shrink-0" size={18} />
            <span>
              <strong>Đồng bộ tự động không cần cắm dây USB:</strong> Mỗi khi bạn đổi câu Quote hoặc bật/tắt Từ vựng tiếng Anh và nhấn nút <strong>Lưu Cài đặt & Quote</strong>, máy chủ Vercel sẽ tự lưu lên đám mây. Kindle chỉ cần kéo ảnh gốc là tự nhận nội dung mới!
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
                  Cloud Synced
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
                    Nhấn nút <strong>Lưu Cài đặt & Quote</strong> ở trên cùng để áp dụng ngay lên Kindle.
                  </p>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Tiêu đề ghim đầu bảng
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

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
                    max={8}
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

          {/* Preview Column */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              {/* Preview Mode Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-800 gap-2">
                <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setPreviewTab("mockup")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      previewTab === "mockup"
                        ? "bg-sky-500 text-slate-950 shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <LayoutDashboard size={14} />
                    Mô phỏng HTML
                  </button>
                  <button
                    onClick={() => {
                      setPreviewTab("live");
                      setLiveTimestamp(Date.now());
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      previewTab === "live"
                        ? "bg-sky-500 text-slate-950 shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <ImageIcon size={14} />
                    Ảnh Serverless Thực Tế (PNG)
                  </button>
                </div>

                <div className="text-xs text-slate-400 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-md self-start sm:self-auto">
                  Độ phân giải: 1072 x 1448
                </div>
              </div>

              {previewTab === "live" ? (
                /* Real Serverless PNG Live View */
                <div className="flex flex-col items-center">
                  <div className="flex items-center justify-between w-full mb-3 px-1">
                    <span className="text-xs text-slate-400">
                      Ảnh thực tế do server Vercel tạo ra trực tiếp cho Kindle:
                    </span>
                    <button
                      onClick={() => setLiveTimestamp(Date.now())}
                      className="flex items-center gap-1 text-xs bg-slate-800 hover:bg-slate-700 text-sky-300 px-2.5 py-1 rounded-lg border border-slate-700 transition"
                    >
                      <RefreshCw size={12} /> Làm mới ảnh
                    </button>
                  </div>
                  <div className="bg-zinc-200 p-4 md:p-6 rounded-[36px] shadow-2xl border-4 border-zinc-300 w-full max-w-[460px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/dashboard.png?t=${liveTimestamp}&vocab=${showVocab ? 1 : 0}&quote=${encodeURIComponent(quote)}&weather=${showWeather ? 1 : 0}&lunar=${showLunar ? 1 : 0}&progress=${showProgress ? 1 : 0}&quoteBox=${showQuote ? 1 : 0}`}
                      alt="Kindle Live Dashboard Preview"
                      className="w-full h-auto rounded-lg border border-zinc-400 shadow-inner"
                    />
                    <div className="text-center text-[10px] tracking-[3px] font-bold text-zinc-600 uppercase mt-3">
                      kindle
                    </div>
                  </div>
                </div>
              ) : (
                /* Physical Kindle Frame Mockup (HTML Interactive) */
                <div className="bg-zinc-200 p-6 md:p-8 rounded-[36px] shadow-2xl border-4 border-zinc-300">
                  {/* E-Ink Screen Area */}
                  <div className="bg-[#f5f4ef] text-[#000000] p-6 rounded-lg shadow-inner min-h-[580px] flex flex-col border border-zinc-300 font-sans">
                    {/* Top Header */}
                    <div className="border-b-4 border-[#000000] pb-3 mb-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="text-2xl font-black tracking-tight leading-none text-[#000000]">
                            {new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" })}
                          </div>
                          <div className="flex items-center gap-2 text-xs font-extrabold text-[#000000] mt-1.5">
                            <span>{new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
                            {showLunar && (
                              <span className="bg-[#000000] text-[#f5f4ef] px-1.5 py-0.5 rounded text-[10px] font-black">
                                Âm lịch: 15/10 (Ất Tỵ)
                              </span>
                            )}
                          </div>
                        </div>

                        {showWeather && (
                          <div className="text-right border-2 border-[#000000] bg-white p-2 rounded-lg">
                            <div className="text-2xl font-black leading-none text-[#000000]">
                              24°C
                            </div>
                            <div className="text-[11px] font-bold text-[#000000] mt-0.5">
                              {location === "hanoi" ? "Hà Nội" : location === "hcm" ? "TP.HCM" : "Đà Nẵng"} • 21°-27°
                            </div>
                            <div className="text-[10px] font-black bg-[#000000] text-[#f5f4ef] px-1 rounded inline-block mt-0.5">
                              AQI 45 (Tốt)
                            </div>
                          </div>
                        )}
                      </div>

                      {showProgress && (
                        <div className="flex items-center gap-2 mt-3 pt-2 border-t-2 border-dashed border-zinc-400 text-[11px] font-extrabold text-[#000000]">
                          <span>Năm 2026: 87.2%</span>
                          <div className="flex-1 h-3 border-2 border-[#000000] p-[1px]">
                            <div className="h-full bg-[#000000] w-[87.2%]"></div>
                          </div>
                          <span>Còn 47 ngày</span>
                        </div>
                      )}
                    </div>

                    {/* Tasks Section */}
                    <div className="flex-1 flex flex-col">
                      <div className="flex justify-between items-center border-b-2 border-[#000000] pb-1 mb-3">
                        <span className="text-xs font-black tracking-wider uppercase text-[#000000]">
                          {title}
                        </span>
                        <span className="text-[10px] font-black border border-[#000000] px-1 rounded text-[#000000]">
                          Notion Tasks
                        </span>
                      </div>

                      {/* Task List */}
                      <div className="space-y-2.5">
                        {displayedTasks.map((task, idx) => (
                          <div key={idx} className="flex items-start gap-2.5 text-xs leading-snug">
                            <div className="w-3.5 h-3.5 border-2 border-[#000000] rounded-sm mt-0.5 flex-shrink-0"></div>
                            <div className="flex-1 font-bold text-[#000000]">
                              {task.title}
                            </div>
                            <div
                              className={`text-[10px] font-black px-1.5 py-0.5 rounded border border-[#000000] ${
                                task.status === "Doing"
                                  ? "bg-[#000000] text-[#f5f4ef]"
                                  : "bg-zinc-200 text-[#000000]"
                              }`}
                            >
                              {task.tag}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Horizontal Week Calendar */}
                      {showCalendar && (
                        <div className="mt-6 mb-2 border-2 border-[#000000] rounded-xl p-2.5 bg-white shadow-[2px_2px_0px_#000000]">
                          <div className="flex justify-between items-center border-b border-zinc-200 pb-1 mb-1.5 text-[9px] font-black uppercase tracking-wider text-zinc-600">
                            <span>📅 LỊCH TUẦN HIỆN TẠI</span>
                            <span>THÁNG 11 / 2026</span>
                          </div>
                          <div className="grid grid-cols-7 gap-1">
                            {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day, idx) => {
                              const isToday = idx === 0;
                              return (
                                <div
                                  key={idx}
                                  className={`flex flex-col items-center py-1 rounded-lg border text-center ${
                                    isToday
                                      ? "bg-[#000000] text-[#f5f4ef] border-[#000000]"
                                      : "bg-white text-[#000000] border-zinc-200"
                                  }`}
                                >
                                  <span className={`text-[9px] font-bold ${isToday ? "text-zinc-300" : "text-zinc-500"}`}>{day}</span>
                                  <span className="text-xs font-black">{16 + idx}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Vocabulary Section (Word of the Day) */}
                      {showVocab && todayVocab && (
                        <div className="mt-auto mb-3 border-2 border-[#000000] rounded-xl p-3 bg-white shadow-[2px_2px_0px_#000000]">
                          <div className="flex justify-between items-center border-b border-zinc-200 pb-1.5 mb-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-[#000000] flex items-center gap-1">
                              📖 TỪ VỰNG HÔM NAY (BLUEUP NOTION)
                            </span>
                            <span className="text-[9px] font-black bg-[#000000] text-[#f5f4ef] px-1.5 py-0.5 rounded">
                              {todayVocab.status || "To Learn"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex items-baseline gap-2">
                                <span className="text-lg font-black font-serif text-[#000000]">
                                  {todayVocab.word}
                                </span>
                                {todayVocab.ipa && (
                                  <span className="text-xs italic font-bold text-zinc-600">
                                    {todayVocab.ipa}
                                  </span>
                                )}
                                {todayVocab.pos && (
                                  <span className="text-[11px] font-bold text-zinc-500">
                                    ({todayVocab.pos})
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-black text-[#000000] mt-0.5">
                                {todayVocab.meaning}
                              </div>
                              {todayVocab.antonym && (
                                <div className="flex items-center gap-1.5 text-[11px] font-bold mt-1 text-zinc-800">
                                  <span className="bg-[#000000] text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase">
                                    Trái nghĩa
                                  </span>
                                  <span>{todayVocab.antonym}</span>
                                </div>
                              )}
                              {todayVocab.example && (
                                <div className="text-[11px] italic font-serif text-zinc-700 mt-1 pl-2 border-l-2 border-zinc-400">
                                  &ldquo;{todayVocab.example}&rdquo;
                                </div>
                              )}
                            </div>
                            {todayVocab.image && (
                              <div className="w-32 h-24 border-2 border-[#000000] rounded-xl bg-zinc-50 flex items-center justify-center p-1.5 flex-shrink-0 overflow-hidden">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={todayVocab.image}
                                  alt={todayVocab.word}
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Quote Box */}
                      {showQuote && (
                        <div className="pt-0">
                          <div className="border-2 border-[#000000] rounded-lg p-3 bg-white">
                            <div className="text-[10px] font-black uppercase tracking-wider text-[#000000] mb-1">
                              💡 TÂM THẾ HÔM NAY
                            </div>
                            <div className="text-xs italic text-[#000000] font-serif font-bold leading-relaxed">
                              &ldquo;{quote}&rdquo;
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer Meta */}
                    <div className="mt-4 pt-2 border-t-2 border-zinc-400 flex justify-between items-center text-[10px] font-bold text-zinc-700">
                      <div>Chu kỳ: 4 tiếng/lần • Vercel Serverless</div>
                      <div>Wi-Fi OFF • Pin E-Ink tối ưu</div>
                    </div>
                  </div>

                  {/* Kindle Logo at Bottom */}
                  <div className="text-center text-[10px] tracking-[3px] font-bold text-zinc-600 uppercase mt-3">
                    kindle
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
