#!/bin/sh
# Long-lived event listener, run in RAM by the Kindle's service manager.
BASE="${DASHBOARD_BASE:-/mnt/us}"
RUN="${DASHBOARD_SCHEDULE_RUN:-/tmp/kindle-dashboard-schedule}"
SCHEDULE_LOG="$RUN/schedule.log"
mkdir -p "$RUN" || exit 1
if ! mkdir "$RUN/lock" 2>/dev/null; then
    old_pid=$(cat "$RUN/lock/pid" 2>/dev/null)
    case "$old_pid" in
        ''|*[!0-9]*) exit 1 ;;
        *) kill -0 "$old_pid" 2>/dev/null && exit 0 ;;
    esac
    rm -f "$RUN/lock/pid"
    rmdir "$RUN/lock" && mkdir "$RUN/lock" || exit 1
fi
echo "$$" > "$RUN/lock/pid"
. "$RUN/schedule-state.sh"
cleanup() {
    for pid in "${listener_pid:-}" "${timer_pid:-}"; do
        [ -n "$pid" ] || continue
        kill "$pid" 2>/dev/null || :
        wait "$pid" 2>/dev/null || :
    done
    schedule_log "scheduler_stopped"
    schedule_save
    rm -f "$RUN/events.fifo" "$RUN/lock/pid"
    rmdir "$RUN/lock" 2>/dev/null || :
}
trap cleanup 0
trap 'exit 0' 1 2 15
schedule_initialize
rm -f "$RUN/events.fifo"
mkfifo "$RUN/events.fifo" || exit 1
subscribe() {
    lipc-wait-event -m com.lab126.powerd \
        'readyToSuspend,wakeupFromSuspend,outOfScreenSaver,goingToScreenSaver' \
        > "$RUN/events.fifo" 2>> "$SCHEDULE_LOG" &
    listener_pid=$!
}
subscribe
# This timer handles due work during normal reading. It cannot wake a suspended
# CPU; powerd's RTC handles sleep. A child PID lets shutdown stop the timer too.
(
    trap 'kill "$sleeper" 2>/dev/null; exit 0' 1 2 15
    while :; do
        sleep 60 &
        sleeper=$!
        wait "$sleeper" || exit 0
        printf 'tick\n'
    done
) > "$RUN/events.fifo" &
timer_pid=$!
while IFS= read -r event; do
    if schedule_storage_available && [ ! -f "$BASE/dashboard/schedule-enabled" ]; then
        schedule_log "disabled_flag_observed"
        exit 0
    fi
    schedule_handle_event "$event"
    if ! kill -0 "$listener_pid" 2>/dev/null; then
        wait "$listener_pid" 2>/dev/null || :
        schedule_log "event_listener_restarting"
        subscribe
    fi
done < "$RUN/events.fifo"
exit 1
