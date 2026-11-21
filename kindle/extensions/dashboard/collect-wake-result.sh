#!/bin/sh
# Export the existing experiment's RAM log after USB storage is available again.
# Never start another experiment or infer alarm success from connecting USB.
BASE="${DASHBOARD_BASE:-/mnt/us}"
RUN="${DASHBOARD_WAKE_RUN:-/tmp/dashboard-wake-test}"
DIR="$BASE/dashboard"
mkdir -p "$DIR" || exit 1
printf '%s collector_started\n' "$(date '+%Y-%m-%d %H:%M:%S%z')"

if [ -s "$RUN/result.log" ]; then
    # Keep the previous USB snapshot as evidence; export RAM to a separate file.
    if ! cp "$RUN/result.log" "$DIR/wake-test-runtime.log"; then
        eips 1 1 "Khong luu duoc ket qua. Khong khoi dong lai may."
        exit 1
    fi
    collected=1
    echo "runtime_exported"
else
    collected=0
    echo "runtime_missing"
fi

{
    date '+%Y-%m-%d %H:%M:%S%z'
    echo "runtime_log_collected=$collected"
    echo "Current power state (collected after the experiment, not wake evidence):"
    lipc-get-prop com.lab126.powerd state 2>/dev/null
    powerd_test -s 2>/dev/null
    echo "Experiment process:"
    pid=$(cat "$RUN/pid" 2>/dev/null)
    case "$pid" in
        ''|*[!0-9]*) echo "no_pid" ;;
        *)
            if kill -0 "$pid" 2>/dev/null; then
                echo "recorded_pid_alive=$pid"
                # stat contains process state, not environment or credentials.
                [ -r "/proc/$pid/stat" ] && cat "/proc/$pid/stat"
            else
                echo "recorded_pid_not_running=$pid"
            fi ;;
    esac
    echo "Existing experiment event data (may precede this collection):"
    for name in event events.log event-stream.log events.stderr arm-errors.log runner.stderr; do
        if [ -f "$RUN/$name" ]; then
            echo "$name:"
            tail -n 50 "$RUN/$name"
        fi
    done
    echo "RTC readback (observational only):"
    for rtc in /sys/class/rtc/rtc[0-9]; do
        [ -d "$rtc" ] || continue
        echo "$rtc"
        cat "$rtc/name" "$rtc/wakealarm" "$rtc/since_epoch" 2>/dev/null
    done
    echo "Event command usage:"
    lipc-wait-event -h 2>&1
} > "$DIR/wake-collection.txt" 2>&1

sync
echo "collector_finished runtime_log_collected=$collected"
if [ "$collected" = 1 ]; then
    eips 1 1 "Da lay nhat ky cu. Cam USB de doc ket qua."
else
    eips 1 1 "Khong con nhat ky tam. Cam USB de kiem tra."
fi
[ "$collected" = 1 ]
