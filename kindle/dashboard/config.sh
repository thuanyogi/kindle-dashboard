# ==============================================================================
# CẤU HÌNH KINDLE DASHBOARD (VERCEL + NOTION)
# ==============================================================================

# Điền link ảnh từ trang Vercel của bạn (ví dụ: https://kindle-dashboard.vercel.app/api/dashboard.png)
IMAGE_URL="https://YOUR_VERCEL_APP.vercel.app/api/dashboard.png"

# Chu kỳ làm mới ban ngày (phút): 240 = 4 tiếng/lần (cực kỳ tiết kiệm pin)
INTERVAL_MIN=240

# Ban đêm (0h - 8h): ngủ dài tiết kiệm pin
NIGHT_START=0
NIGHT_END=8
NIGHT_INTERVAL_MIN=240

# Tắt Wi-Fi khi đi ngủ để tối ưu thời lượng pin
WIFI_OFF_WHILE_SLEEP=1

# Cảnh báo pin yếu trên màn hình (%)
LOW_BATTERY=15
