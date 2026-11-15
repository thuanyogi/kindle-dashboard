"use client";

import { useState, useEffect } from "react";
import { Sliders, Copy, ExternalLink, Sun, Calendar, Check, Save, Cloud, RefreshCw } from "lucide-react";

export default function Home() {
  const [title, setTitle] = useState("⚡ TẬP TRUNG HÔM NAY");
  const [filterMode, setFilterMode] = useState("all_active");
  const [limit, setLimit] = useState(5);
  const [showWeather, setShowWeather] = useState(true);
  const [showLunar, setShowLunar] = useState(true);
  const [showProgress, setShowProgress] = useState(true);
  const [showQuote, setShowQuote] = useState(true);
  const [quote, setQuote] = useState("Tập trung cao độ vào những việc có giá trị lâu dài. Giảm bớt sự phân tâm một cách vô ích");
  const [location, setLocation] = useState("hanoi");
  // Default to Paperwhite 3/4 (6") based on user's device
  const [resolution, setResolution] = useState("pw34");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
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
            if (cloud.filterMode !== undefined) setFilterMode(cloud.filterMode);
            if (cloud.quote !== undefined) setQuote(cloud.quote);
            if (cloud.location !== undefined) setLocation(cloud.location);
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
  }, [isLoaded, title, filterMode, limit, showWeather, showLunar, showProgress, showQuote, quote, location, resolution]);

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

  // Build clean static API URL for Kindle (no long query params needed when synced to Cloud)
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
        setTimeout(() => setCloudSynced(false), 3000);
      }
    } catch (err) {
      console.error("Failed to push settings to cloud:", err);
    } finally {
      setSavingCloud(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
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
              Đổi Quote & Cài đặt ở đây — Kindle sẽ tự động cập nhật ngay chu kỳ tiếp theo!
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
                : "Lưu Quote & Cài đặt"}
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
              Xem ảnh PNG
            </a>
          </div>
        </header>

        {/* Cloud sync banner */}
        <div className="bg-sky-950/40 border border-sky-800/60 rounded-xl p-3.5 mb-6 flex items-center justify-between text-xs text-sky-200">
          <div className="flex items-center gap-2.5">
            <Cloud className="text-sky-400 flex-shrink-0" size={18} />
            <span>
              <strong>Cơ chế tự động mới:</strong> Mỗi khi bạn gõ câu Quote mới và nhấn nút <strong>Lưu Quote & Cài đặt</strong>, máy chủ Vercel sẽ tự lưu lên đám mây. Kindle chỉ cần kéo ảnh gốc là tự nhận nội dung mới mà <em>không bao giờ cần cắm lại cáp USB</em>!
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
                      💬 Câu châm ngôn / Ghi chú (Thay đổi thường xuyên)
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
                    Sau khi gõ, nhấn nút <strong>Lưu Quote & Cài đặt</strong> ở trên cùng để áp dụng ngay.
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

                    <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2 rounded-lg border border-slate-800 hover:border-slate-700">
                      <input
                        type="checkbox"
                        checked={showQuote}
                        onChange={(e) => setShowQuote(e.target.checked)}
                        className="rounded accent-sky-500"
                      />
                      <span>💡 Khung châm ngôn</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Preview Column */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  Bản xem trước trực quan (WYSIWYG E-Ink)
                </div>
                <div className="text-xs text-slate-400 bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-md">
                  Độ phân giải: 1072 x 1448
                </div>
              </div>

              {/* Physical Kindle Frame Mockup */}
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

                    {/* Quote Box */}
                    {showQuote && (
                      <div className="mt-auto pt-3">
                        <div className="border-2 border-[#000000] rounded-lg p-3 bg-white">
                          <div className="text-[10px] font-black uppercase tracking-wider text-[#000000] mb-1">
                            💡 TÂM THẾ HÔM NAY
                          </div>
                          <div className="text-xs italic text-[#000000] font-serif font-bold leading-relaxed">
                            “{quote}”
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
