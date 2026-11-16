"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

export function DashboardPreview({ url, resolution, onRefresh }: {
  url: string;
  resolution: string;
  onRefresh: () => void;
}) {
  const [imageUrl, setImageUrl] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setImageUrl(url), 500);
    return () => clearTimeout(timer);
  }, [url]);
  const dimensions = { pw34: "1072 × 1448", pw5: "1236 × 1648", basic: "1024 × 758" };

  return (
    <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="font-bold text-sky-300">Xem trước ảnh Kindle</h2>
        <button type="button" onClick={onRefresh} className="flex items-center gap-1 text-xs bg-slate-800 text-sky-300 px-3 py-2 rounded-lg">
          <RefreshCw size={14} /> Làm mới ảnh
        </button>
      </div>
      <p className="text-xs text-slate-400 mb-4">
        {dimensions[resolution as keyof typeof dimensions]} · Xem thử các chỉnh sửa hiện tại.
        Nhấn Lưu cài đặt để Kindle nhận ở lần tải ảnh tiếp theo.
      </p>
      <div className="bg-zinc-200 p-4 md:p-6 rounded-[36px] border-4 border-zinc-300 max-w-[460px] mx-auto">
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="Ảnh xem trước bố cục và nội dung Kindle" className="w-full h-auto border border-zinc-400" />
        )}
        <div className="text-center text-[10px] tracking-[3px] text-zinc-600 mt-3">kindle</div>
      </div>
    </div>
  );
}
