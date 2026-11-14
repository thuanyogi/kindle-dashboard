"use client";

import { useState } from "react";
import { Sliders, CheckCircle2, Copy, ExternalLink, Sparkles, Sun, Moon, Calendar, HelpCircle, Check } from "lucide-react";

export default function Home() {
  const [title, setTitle] = useState("⚡ TẬP TRUNG HÔM NAY");
  const [filterMode, setFilterMode] = useState("today_next");
  const [limit, setLimit] = useState(5);
  const [showWeather, setShowWeather] = useState(true);
  const [showLunar, setShowLunar] = useState(true);
  const [showProgress, setShowProgress] = useState(true);
  const [showQuote, setShowQuote] = useState(true);
  const [quote, setQuote] = useState("Tập trung cao độ vào những việc có giá trị lâu dài. Giảm bớt sự phân tâm.");
  const [location, setLocation] = useState("hcm");
  const [resolution, setResolution] = useState("pw11");
  const [copied, setCopied] = useState(false);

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

  // Build API URL
  const queryParams = new URLSearchParams();
  queryParams.set("title", title);
  queryParams.set("filter", filterMode);
  queryParams.set("limit", limit.toString());
  if (!showWeather) queryParams.set("weather", "0");
  if (!showLunar) queryParams.set("lunar", "0");
  if (!showProgress) queryParams.set("progress", "0");
  if (!showQuote) queryParams.set("quoteBox", "0");
  if (quote) queryParams.set("quote", quote);

  if (location === "hanoi") {
    queryParams.set("lat", "21.0285");
    queryParams.set("lon", "105.8542");
  } else if (location === "danang") {
    queryParams.set("lat", "16.0544");
    queryParams.set("lon", "108.2022");
  }

  if (resolution === "pw34") {
    queryParams.set("w", "1072");
    queryParams.set("h", "1448");
  } else if (resolution === "basic") {
    queryParams.set("w", "758");
    queryParams.set("h", "1024");
  }

  const apiUrl = `/api/dashboard.png?${queryParams.toString()}`;

  const copyUrl = () => {
    const fullUrl = typeof window !== "undefined" ? `${window.location.origin}${apiUrl}` : apiUrl;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
                Sẵn sàng kết nối
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-2 text-white">
              Kindle Dashboard Hub
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Trung tâm điều khiển & tùy biến nội dung màn hình chờ Kindle từ Notion Tasks
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={copyUrl}
              className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-sm transition"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Đã copy Link ảnh!" : "Copy Link cho Kindle"}
            </button>
            <a
              href={apiUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-sm border border-slate-700 transition"
            >
              <ExternalLink size={16} />
              Xem ảnh PNG gốc
            </a>
          </div>
        </header>

        {/* Main Grid: Left Controls, Right Mockup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <h2 className="text-base font-bold text-sky-400 flex items-center gap-2 mb-4">
                <Sliders size={18} />
                Tùy biến hiển thị
              </h2>

              <div className="space-y-4">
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
                    <option value="today_next">Hôm nay + Trạng thái Next & Doing</option>
                    <option value="doing_only">Chỉ việc đang làm (Doing)</option>
                    <option value="high_priority">Việc ưu tiên cao (High Priority)</option>
                    <option value="all_active">Tất cả việc chưa hoàn thành</option>
                  </select>
                </div>

                {/* Task Limit & Resolution */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                      Số task hiển thị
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

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                      Đời máy Kindle
                    </label>
                    <select
                      value={resolution}
                      onChange={(e) => setResolution(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                    >
                      <option value="pw11">Paperwhite 11 (6.8")</option>
                      <option value="pw34">Paperwhite 3/4 (6")</option>
                      <option value="basic">Kindle Basic (6")</option>
                    </select>
                  </div>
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
                    <option value="hcm">TP. Hồ Chí Minh</option>
                    <option value="hanoi">Hà Nội</option>
                    <option value="danang">Đà Nẵng</option>
                  </select>
                </div>

                {/* Toggles */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Bật / Tắt các Module
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <Sun size={16} className="text-amber-400" />
                        Thời tiết & Chất lượng AQI
                      </span>
                      <input
                        type="checkbox"
                        checked={showWeather}
                        onChange={(e) => setShowWeather(e.target.checked)}
                        className="w-4 h-4 accent-sky-500"
                      />
                    </label>

                    <label className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <Moon size={16} className="text-slate-300" />
                        Lịch Âm (Can chi Việt Nam)
                      </span>
                      <input
                        type="checkbox"
                        checked={showLunar}
                        onChange={(e) => setShowLunar(e.target.checked)}
                        className="w-4 h-4 accent-sky-500"
                      />
                    </label>

                    <label className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <Calendar size={16} className="text-sky-400" />
                        Thanh tiến độ năm (%)
                      </span>
                      <input
                        type="checkbox"
                        checked={showProgress}
                        onChange={(e) => setShowProgress(e.target.checked)}
                        className="w-4 h-4 accent-sky-500"
                      />
                    </label>

                    <label className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <Sparkles size={16} className="text-purple-400" />
                        Khung châm ngôn / Ghi chú
                      </span>
                      <input
                        type="checkbox"
                        checked={showQuote}
                        onChange={(e) => setShowQuote(e.target.checked)}
                        className="w-4 h-4 accent-sky-500"
                      />
                    </label>
                  </div>
                </div>

                {/* Quote Input */}
                {showQuote && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                      Nội dung châm ngôn / Ghi chú
                    </label>
                    <textarea
                      rows={2}
                      value={quote}
                      onChange={(e) => setQuote(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Guide Card */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 text-sm text-slate-300 space-y-2">
              <h3 className="font-bold text-white flex items-center gap-2">
                <HelpCircle size={16} className="text-sky-400" />
                Cài đặt chu kỳ 4 tiếng trên Kindle
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Trong file <code className="text-sky-300 bg-slate-950 px-1 py-0.5 rounded">dashboard/config.sh</code> trên ổ Kindle:
              </p>
              <pre className="bg-slate-950 p-3 rounded-lg text-xs font-mono text-emerald-400 overflow-x-auto">
{`INTERVAL_MIN=240
IMAGE_URL="${typeof window !== "undefined" ? window.location.origin : "https://your-domain.vercel.app"}${apiUrl}"`}
              </pre>
            </div>
          </div>

          {/* Device Mockup Column */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-3 text-xs text-slate-400 font-medium">
              <span>Bản xem trước trực quan (WYSIWYG E-Ink)</span>
              <span>Độ phân giải: {resolution === "pw11" ? "1236 x 1648" : "1072 x 1448"}</span>
            </div>

            {/* Kindle Hardware Case */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-[32px] p-6 pb-9 shadow-2xl max-w-[480px] w-full">
              {/* E-Ink Screen */}
              <div className="bg-[#f5f4ef] text-[#111111] rounded-md p-6 min-h-[640px] flex flex-col shadow-inner select-none font-sans">
                {/* Header */}
                <div className="border-b-2 border-[#111111] pb-4 mb-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-3xl font-extrabold leading-tight">Thứ Bảy, 14 Th11</div>
                      <div className="text-xs font-semibold text-zinc-700 mt-1 flex items-center gap-2">
                        <span>16:45</span>
                        {showLunar && (
                          <>
                            <span>•</span>
                            <span className="bg-[#111111] text-[#f5f4ef] px-1.5 py-0.5 rounded text-[10px] font-bold">
                              Âm lịch: 15/10 (Ất Tỵ)
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {showWeather && (
                      <div className="text-right">
                        <div className="text-2xl font-extrabold leading-none">29°C</div>
                        <div className="text-[11px] font-semibold text-zinc-700 mt-1">Nhiều mây • 24°-31°</div>
                        <div className="inline-block border border-[#111111] px-1.5 py-0.5 rounded-full text-[9px] font-bold mt-1">
                          AQI 75 (Tốt)
                        </div>
                      </div>
                    )}
                  </div>

                  {showProgress && (
                    <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-dashed border-zinc-300 text-[11px] font-bold text-zinc-700">
                      <span>Năm 2026: 87.2%</span>
                      <div className="flex-1 h-2 border border-[#111111] p-[1px]">
                        <div className="h-full bg-[#111111] w-[87.2%]"></div>
                      </div>
                      <span>Còn 47 ngày</span>
                    </div>
                  )}
                </div>

                {/* Tasks Section */}
                <div className="flex-1 flex flex-col">
                  <div className="flex justify-between items-center border-b border-[#111111] pb-1 mb-3">
                    <span className="text-xs font-extrabold tracking-wider uppercase">{title}</span>
                    <span className="text-[10px] font-bold border border-zinc-600 px-1 rounded">Notion Tasks</span>
                  </div>

                  <div className="space-y-2">
                    {displayedTasks.map((t, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs leading-snug">
                        <div className="w-3.5 h-3.5 border-[1.5px] border-[#111111] rounded-sm mt-0.5 flex-shrink-0"></div>
                        <div className="flex-1 font-semibold text-[#111111]">{t.title}</div>
                        <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${t.status === "Doing" ? "bg-[#111111] text-[#f5f4ef]" : "bg-zinc-200 text-zinc-800"}`}>
                          {t.tag}
                        </div>
                      </div>
                    ))}
                  </div>

                  {showQuote && quote && (
                    <div className="mt-auto pt-3">
                      <div className="border border-[#111111] rounded p-2.5 bg-white/70">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-600 mb-1">
                          💡 TÂM THẾ HÔM NAY
                        </div>
                        <div className="text-xs italic text-zinc-800 font-serif leading-relaxed">
                          “{quote}”
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="mt-4 pt-2.5 border-t border-zinc-300 flex justify-between items-center text-[10px] font-semibold text-zinc-500">
                  <div>Chu kỳ: 4 tiếng/lần • Vercel Edge</div>
                  <div>Wi-Fi OFF • Pin e-Ink tối ưu</div>
                </div>
              </div>

              <div className="text-center text-[10px] tracking-[3px] font-bold text-zinc-600 uppercase mt-3">
                kindle
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
