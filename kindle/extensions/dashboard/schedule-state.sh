#!/bin/sh
# Shared schedule transitions; callers own the event listener and lifecycle.
schedule_log() {
    if [ -f "$SCHEDULE_LOG" ] && [ "$(wc -c < "$SCHEDULE_LOG")" -gt 100000 ]; then
        tail -n 250 "$SCHEDULE_LOG" > "$SCHEDULE_LOG.old" && mv "$SCHEDULE_LOG.old" "$SCHEDULE_LOG"
    fi
    printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S%z')" "$*" >> "$SCHEDULE_LOG"
}
schedule_storage_available() { [ -f "$BASE/dashboard/config.sh" ]; }
schedule_save() {
    # USB Drive mode removes the user partition from the Kindle's view.
    schedule_storage_available || return 0
    printf '%s\n' "$NEXT_DUE" > "$BASE/dashboard/next-update.txt.tmp" &&
        mv "$BASE/dashboard/next-update.txt.tmp" "$BASE/dashboard/next-update.txt"
    cp "$SCHEDULE_LOG" "$BASE/dashboard/schedule.log"
}
schedule_initialize() {
    INTERVAL_MIN=240
    [ ! -f "$BASE/dashboard/config.sh" ] || . "$BASE/dashboard/config.sh"
    case "$INTERVAL_MIN" in ''|*[!0-9]*) INTERVAL_MIN=240 ;; esac
    [ "$INTERVAL_MIN" -ge 60 ] && [ "$INTERVAL_MIN" -le 1440 ] || INTERVAL_MIN=240
    INTERVAL_SECONDS=$((INTERVAL_MIN * 60))
    NEXT_DUE=$(cat "$BASE/dashboard/next-update.txt" 2>/dev/null)
    case "$NEXT_DUE" in
        ''|*[!0-9]*) NEXT_DUE=$(( $(date +%s) + 180 )) ;;
    esac
    schedule_log "scheduler_started interval=${INTERVAL_SECONDS}s next_epoch=$NEXT_DUE pid=$$"
    schedule_save
}
schedule_refresh_if_due() {
    now=$(date +%s)
    # Native powerd wakes about 10 seconds early on this device.
    [ "$now" -ge $((NEXT_DUE - 15)) ] || return 0
    if ! schedule_storage_available; then
        schedule_log "refresh_deferred reason=usb_storage_unavailable"
        return 0
    fi
    power_state=$(lipc-get-prop com.lab126.powerd state 2>/dev/null)
    case "$power_state" in
        active|screenSaver|readyToSuspend) ;;
        *) schedule_log "refresh_deferred state=$power_state"; return 0 ;;
    esac
    schedule_log "scheduled_refresh_start due=$NEXT_DUE state=$power_state"
    DASHBOARD_BASE="$BASE" DASHBOARD_WAKE_RUN="$RUN/refresh" DASHBOARD_ALLOW_ACTIVE=1 \
        DASHBOARD_SYNC_SCRIPT="$RUN/sync.sh" /bin/sh "$RUN/refresh-asleep.sh" >> "$SCHEDULE_LOG" 2>&1
    refresh_rc=$?
    if [ "$refresh_rc" = 0 ]; then
        NEXT_DUE=$(( $(date +%s) + INTERVAL_SECONDS ))
    else
        # A bounded retry avoids a tight failure loop or leaving Wi-Fi up.
        NEXT_DUE=$(( $(date +%s) + 900 ))
    fi
    schedule_log "scheduled_refresh_end rc=$refresh_rc next_epoch=$NEXT_DUE"
    schedule_save
}
schedule_handle_event() {
    event=$1
    case "$event" in
        readyToSuspend*)
            now=$(date +%s)
            delay=$((NEXT_DUE - now))
            if [ "$delay" -lt 60 ]; then
                schedule_refresh_if_due
                delay=$((NEXT_DUE - $(date +%s)))
            fi
            [ "$delay" -ge 60 ] || delay=60
            # Reapply on EVERY prepare event, keeping the same due epoch.
            lipc-set-prop -i com.lab126.powerd rtcWakeup "$delay" 2>> "$SCHEDULE_LOG"
            schedule_log "schedule_arm rc=$? delay=${delay}s next_epoch=$NEXT_DUE"
            ;;
        wakeupFromSuspend*)
            schedule_log "schedule_wake event=$event"
            sleep 15
            schedule_refresh_if_due
            schedule_save ;;
        tick|outOfScreenSaver*|goingToScreenSaver*)
            schedule_refresh_if_due
            schedule_save ;;
    esac
}
