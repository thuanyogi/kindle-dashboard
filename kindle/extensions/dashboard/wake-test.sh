#!/bin/sh
# One native powerd wake experiment, not a recurring scheduler.
# rtcWakeup is supported by this device's probe; set it only on readyToSuspend.
BASE="${DASHBOARD_BASE:-/mnt/us}"
RUN="${DASHBOARD_WAKE_RUN:-/tmp/dashboard-wake-test}"
OUTPUT="$BASE/dashboard/wake-test.log"
RUNTIME_OUTPUT="$RUN/result.log"
refresh_on_wake="${2:-0}"

if [ "${1:-}" != "--run" ]; then
    if ! mkdir "$RUN" 2>/dev/null; then
        old_pid=$(cat "$RUN/pid" 2>/dev/null)
        case "$old_pid" in
            ''|*[!0-9]*) : ;;
            *)
                if kill -0 "$old_pid" 2>/dev/null; then
                    eips 1 1 "Bai thu hen gio dang chay."
                    exit 1
                fi ;;
        esac
        rm -f "$RUN/pid" "$RUN/runner.sh"
    fi
    cp "$0" "$RUN/runner.sh" || exit 1
    [ ! -s "$RUNTIME_OUTPUT" ] || cp "$RUNTIME_OUTPUT" "$RUN/previous-result.log" || exit 1
    rm -f "$RUN/event" "$RUN/events.log" "$RUN/event-stream.log" "$RUN/events.stderr" "$RUN/arm-errors.log"
    : > "$RUNTIME_OUTPUT"
    refresh_on_wake=0
    [ "${1:-}" != "--refresh-on-wake" ] || refresh_on_wake=1
    nohup /bin/sh "$RUN/runner.sh" --run "$refresh_on_wake" > "$RUN/runner.stderr" 2>&1 &
    echo "$!" > "$RUN/pid"
    eips 1 1 "Hay khoa may. Cho 10 phut, khong bam nguon."
    exit 0
fi

log() {
    printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S%z')" "$*" >> "$RUNTIME_OUTPUT"
}
snapshot() {
    # Keep the authoritative log in /tmp if USB Drive mode removes user storage.
    [ -f "$BASE/dashboard/config.sh" ] && cp "$RUNTIME_OUTPUT" "$OUTPUT"
}
finish() {
    if [ -n "${wait_pid:-}" ]; then
        kill "$wait_pid" 2>/dev/null || :
        wait "$wait_pid" 2>/dev/null || :
    fi
    if [ -n "${relay_pid:-}" ]; then
        kill "$relay_pid" 2>/dev/null || :
        wait "$relay_pid" 2>/dev/null || :
    fi
    log "finished"
    snapshot
    rm -f "$RUN/pid" "$RUN/events.fifo" "$RUN/raw-events.fifo"
}
trap finish 0
trap 'exit 1' 1 2 15

log "begin version=2 refresh_on_wake=$refresh_on_wake power_state=$(lipc-get-prop com.lab126.powerd state 2>/dev/null)"
snapshot
deadline=$(( $(date +%s) + 900 ))
armed=0
arm_count=0
rm -f "$RUN/events.fifo" "$RUN/raw-events.fifo"
mkfifo "$RUN/events.fifo" "$RUN/raw-events.fifo" || exit 1
# One subscription covers repeated prepare events and the resume, without gaps.
lipc-wait-event -m -s 900 com.lab126.powerd \
    'goingToScreenSaver,readyToSuspend,wakeupFromSuspend,resuming,outOfScreenSaver' \
    > "$RUN/raw-events.fifo" 2> "$RUN/events.stderr" &
wait_pid=$!
# Keep recording while the reader waits for the post-resume state to settle.
tee "$RUN/event-stream.log" < "$RUN/raw-events.fifo" > "$RUN/events.fifo" &
relay_pid=$!
event_number=0
while IFS= read -r EVENT; do
    event_number=$((event_number + 1))
    now=$(date +%s)
    log "event value=$EVENT"
    printf '%s %s\n' "$now" "$EVENT" >> "$RUN/events.log"
    if [ "$now" -gt "$deadline" ]; then
        log "result wake_test_inconclusive reason=experiment_deadline"
        exit 1
    fi
    case "$EVENT" in
        readyToSuspend*)
            if [ "$armed" = 0 ]; then
                arm_epoch=$now
                wake_epoch=$((now + 180))
            fi
            # Rearming must preserve the original due time, not postpone it.
            delay=$((wake_epoch - now))
            if [ "$delay" -le 0 ]; then
                log "result wake_test_inconclusive reason=alarm_deadline_passed"
                exit 1
            fi
            if lipc-set-prop -i com.lab126.powerd rtcWakeup "$delay" \
                >/dev/null 2>> "$RUN/arm-errors.log"; then
                armed=1
                arm_count=$((arm_count + 1))
                log "rtc_armed delay=$delay epoch=$now due=$wake_epoch count=$arm_count state=$(lipc-get-prop com.lab126.powerd state 2>/dev/null)"
                # Stay in RAM during prepare; export on wake or via the collector.
                if [ -r /proc/driver/rtc ]; then
                    log "rtc_readback_begin"
                    cat /proc/driver/rtc >> "$RUNTIME_OUTPUT"
                    log "rtc_readback_end"
                fi
            else
                log "failure rtc_arm_rejected"
            fi
            ;;
        wakeupFromSuspend*)
            [ "$armed" = 1 ] || continue
            elapsed=$((now - arm_epoch))
            log "wake_event elapsed=${elapsed}s value=$EVENT"
            snapshot
            sleep 15
            power_state=$(lipc-get-prop com.lab126.powerd state 2>/dev/null)
            log "after_wake elapsed=${elapsed}s state=$power_state"
            if awk -v first="$event_number" 'NR > first && /^outOfScreenSaver/ {seen=1} END {exit !seen}' \
                "$RUN/event-stream.log"; then
                log "result wake_test_inconclusive reason=user_resumed_during_settle"
                exit 1
            fi
            case "$power_state" in
                screenSaver|suspended|readyToSuspend)
                    if [ "$elapsed" -ge 150 ] && [ "$elapsed" -le 300 ]; then
                        log "result native_sleep_wakeup_observed"
                        if [ "$refresh_on_wake" = 1 ]; then
                            /bin/sh "$BASE/extensions/dashboard/refresh-asleep.sh" >> "$RUNTIME_OUTPUT" 2>&1
                            refresh_rc=$?
                            log "sleep_refresh_finished rc=$refresh_rc"
                            exit "$refresh_rc"
                        fi
                        exit 0
                    fi ;;
            esac
            log "result wake_test_inconclusive reason=wake_time_or_state"
            exit 1 ;;
        outOfScreenSaver*)
            if [ "$armed" = 1 ]; then
                log "result wake_test_inconclusive reason=user_or_usb_resume"
                exit 1
            fi ;;
    esac
done < "$RUN/events.fifo"
log "result wake_test_inconclusive reason=event_stream_ended_or_timeout"
exit 1
