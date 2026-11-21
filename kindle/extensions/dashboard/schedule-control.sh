#!/bin/sh
# KUAL control and Upstart entry point. Only our own service is changed.
BASE="${DASHBOARD_BASE:-/mnt/us}"
EXT="$BASE/extensions/dashboard"
RUN="${DASHBOARD_SCHEDULE_RUN:-/tmp/kindle-dashboard-schedule}"
DIR="$BASE/dashboard"
UPSTART="${DASHBOARD_UPSTART_DIR:-/etc/upstart}"
SERVICE=kindle-dashboard
LOG="$DIR/schedule-control.log"
mkdir -p "$DIR" || exit 1
message() { eips 1 1 "$*" 2>/dev/null || :; }

if [ "${1:-}" = daemon ]; then
    [ -f "$DIR/schedule-enabled" ] || exit 0
    mkdir -p "$RUN" || exit 1
    for file in schedule.sh schedule-state.sh refresh-asleep.sh sync.sh; do
        /bin/sh -n "$EXT/$file" || exit 1
        cp "$EXT/$file" "$RUN/$file" || exit 1
    done
    export DASHBOARD_BASE="$BASE" DASHBOARD_SCHEDULE_RUN="$RUN"
    exec /bin/sh "$RUN/schedule.sh"
fi

status() {
    {
        date '+%Y-%m-%d %H:%M:%S%z'
        if [ -f "$DIR/schedule-enabled" ]; then echo enabled=1; else echo enabled=0; fi
        initctl status "$SERVICE" 2>&1
        echo "Runtime PID:"
        pid=$(cat "$RUN/lock/pid" 2>/dev/null)
        case "$pid" in
            ''|*[!0-9]*) echo missing_pid ;;
            *) if kill -0 "$pid" 2>/dev/null; then echo "running_pid=$pid"; else echo stale_pid; fi ;;
        esac
        echo "Installed startup job:"
        [ ! -f "$UPSTART/$SERVICE.conf" ] || cat "$UPSTART/$SERVICE.conf"
        echo "Next due epoch:"
        [ ! -f "$DIR/next-update.txt" ] || cat "$DIR/next-update.txt"
        echo "Latest schedule log:"
        [ ! -f "$RUN/schedule.log" ] || tail -n 45 "$RUN/schedule.log"
        echo "Latest sync log:"
        [ ! -f "$DIR/sync.log" ] || tail -n 15 "$DIR/sync.log"
    } > "$DIR/schedule-status.txt" 2>&1
    if [ -f "$RUN/schedule.log" ]; then cp "$RUN/schedule.log" "$DIR/schedule.log"; fi
}

case "${1:-status}" in
    enable)
        exec >> "$LOG" 2>&1
        date '+%Y-%m-%d %H:%M:%S%z enable_requested'
        . "$EXT/schedule-install.sh"
        install_schedule || exit 1
        status
        sync
        message "Da cai va yeu cau bat lich. Quit roi khoa may." ;;
    disable)
        rm -f "$DIR/schedule-enabled"
        initctl stop "$SERVICE" >> "$LOG" 2>&1
        result=$?
        status
        sync
        if [ "$result" = 0 ]; then
            message "Da tat lich tu dong. Cap nhat thu cong van dung duoc."
        else
            message "Da tat co lich; can kiem tra service qua USB."
        fi
        exit "$result" ;;
    status)
        status
        sync
        message "Da luu trang thai lich. Quit roi cam USB de doc." ;;
    *) exit 2 ;;
esac
