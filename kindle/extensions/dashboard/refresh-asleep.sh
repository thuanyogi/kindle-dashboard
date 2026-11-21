#!/bin/sh
# Run only after the wake diagnostic has verified a scheduled screensaver resume.
BASE="${DASHBOARD_BASE:-/mnt/us}"
RUN="${DASHBOARD_WAKE_RUN:-/tmp/dashboard-wake-test}"
IMAGE="$BASE/linkss/screensavers/bg_ss00.png"
CONVERT="${DASHBOARD_CONVERT:-$BASE/linkss/bin/convert}"
IDENTIFY="${DASHBOARD_IDENTIFY:-$BASE/linkss/bin/identify}"
DISPLAY_IMAGE="$RUN/display-gray.png"
export LD_LIBRARY_PATH="$BASE/linkss/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
GUARD="$RUN/refresh-guard.fifo"
log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S%z')" "$*"; }
cleanup() {
    for pid in "${listener_pid:-}" "${guard_pid:-}"; do
        [ -n "$pid" ] || continue
        kill "$pid" 2>/dev/null || :
        wait "$pid" 2>/dev/null || :
    done
    rm -f "$GUARD" "$DISPLAY_IMAGE"
}
trap cleanup 0
trap 'exit 1' 1 2 15

power_state=$(lipc-get-prop com.lab126.powerd state 2>/dev/null)
case "$power_state" in
    screenSaver|readyToSuspend) ;;
    active) [ "${DASHBOARD_ALLOW_ACTIVE:-0}" = 1 ] || { log "sleep_refresh_skipped state=$power_state"; exit 1; } ;;
    *) log "sleep_refresh_skipped state=$power_state"; exit 1 ;;
esac
SYNC_SCRIPT="${DASHBOARD_SYNC_SCRIPT:-$BASE/extensions/dashboard/sync.sh}"
[ -f "$SYNC_SCRIPT" ] || exit 1
if [ "$power_state" = readyToSuspend ]; then
    if ! lipc-set-prop -i com.lab126.powerd abortSuspend 1 >/dev/null 2>&1; then
        log "sleep_refresh_skipped reason=initial_suspend_guard_rejected"
        exit 1
    fi
fi
mkdir -p "$RUN" || exit 1
rm -f "$GUARD"
mkfifo "$GUARD" || exit 1
# Answer prepare events only while this bounded download is in progress.
# No persistent inhibitor is held; guard expiration permits normal sleep.
guard_deadline=$(( $(date +%s) + 120 ))
lipc-wait-event -m -s 120 com.lab126.powerd readyToSuspend \
    > "$GUARD" 2> "$RUN/refresh-events.stderr" &
listener_pid=$!
(
    while IFS= read -r event; do
        case "$event" in
            readyToSuspend*)
                [ "$(date +%s)" -lt "$guard_deadline" ] || break
                lipc-set-prop -i com.lab126.powerd abortSuspend 1 >/dev/null 2>&1
                log "sleep_refresh_suspend_guard rc=$?" ;;
        esac
    done < "$GUARD"
) &
guard_pid=$!

log "sleep_refresh_start wifi_before=$(lipc-get-prop -i com.lab126.wifid enable 2>/dev/null)"
DASHBOARD_QUIET=1 /bin/sh "$SYNC_SCRIPT"
sync_rc=$?
wifi_state=$(lipc-get-prop -i com.lab126.wifid enable 2>/dev/null)
log "sleep_refresh_download rc=$sync_rc wifi_after=$wifi_state"
[ "$sync_rc" = 0 ] && [ "$wifi_state" = 0 ] || exit 1
power_state=$(lipc-get-prop com.lab126.powerd state 2>/dev/null)
case "$power_state" in
    screenSaver|readyToSuspend)
        # eips needs an 8-bit grayscale PNG; the web endpoint returns RGBA.
        # Use linkss's conversion settings in RAM, preserving the downloaded
        # original and its physical dimensions (no resizing or cropping).
        if [ ! -x "$CONVERT" ] || [ ! -x "$IDENTIFY" ]; then
            log "sleep_refresh_display rc=1 reason=missing_image_tools state=$power_state"
            exit 1
        fi
        if ! "$CONVERT" -limit time 20 "$IMAGE" -background white -alpha remove -alpha off \
            -colorspace Gray -define png:color-type=0 -define png:bit-depth=8 "$DISPLAY_IMAGE"; then
            log "sleep_refresh_display rc=1 reason=conversion_failed"
            exit 1
        fi
        display_format=$("$IDENTIFY" -quiet -format '%m %w %h %z %[channels]' "$DISPLAY_IMAGE" 2>/dev/null)
        identify_rc=$?
        log "sleep_refresh_image identify_rc=$identify_rc format=$display_format"
        [ "$identify_rc" = 0 ] || exit 1
        case "$display_format" in
            'PNG 1072 1448 8 gray'|'PNG 1072 1448 8 gray '*|'PNG 1072 1448 8 grayscale') ;;
            *) log "sleep_refresh_display rc=1 reason=invalid_display_format"; exit 1 ;;
        esac
        # Conversion takes time: a reader may have unlocked in the meantime.
        power_state=$(lipc-get-prop com.lab126.powerd state 2>/dev/null)
        case "$power_state" in
            screenSaver|readyToSuspend) ;;
            *)
                log "sleep_refresh_display_deferred state=$power_state"
                if [ "$power_state" = active ] && [ "${DASHBOARD_ALLOW_ACTIVE:-0}" = 1 ]; then
                    log "result download_wifi_off_completed_reading_preserved"
                    exit 0
                fi
                exit 1 ;;
        esac
        eips -f -g "$DISPLAY_IMAGE"
        draw_rc=$?
        log "sleep_refresh_display rc=$draw_rc renderer=eips_gray8 state=$power_state"
        [ "$draw_rc" = 0 ] || exit 1 ;;
    *)
        log "sleep_refresh_display_deferred state=$power_state"
        if [ "$power_state" = active ] && [ "${DASHBOARD_ALLOW_ACTIVE:-0}" = 1 ]; then
            log "result download_wifi_off_completed_reading_preserved"
            exit 0
        fi
        exit 1 ;;
esac
log "result sleeping_download_wifi_off_and_draw_completed"
