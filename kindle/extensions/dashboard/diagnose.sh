#!/bin/sh
# Gather only dashboard state. Never collect saved network profiles or credentials.
BASE="${DASHBOARD_BASE:-/mnt/us}"
OUT="$BASE/dashboard/diagnostics.txt"
mkdir -p "$BASE/dashboard" || exit 1
cron_summary() {
    # Do not print commands: @reboot lines and comments can contain credentials.
    awk '
        /^[ \t]*($|#)/ {next}
        /dashboard|screensaver|kron/ {
            if ($1 ~ /^@(reboot|yearly|annually|monthly|weekly|daily|midnight|hourly)$/)
                print "related_job:", $1
            else if ($1 !~ /=/ && NF >= 6)
                print "related_calendar_job_present"
        }'
}
{
    echo "Dashboard device audit 2026-11-16"
    date '+%Y-%m-%d %H:%M:%S%z'
    echo "Firmware:"; cat "$BASE/system/version.txt" 2>/dev/null
    echo "Battery:"; lipc-get-prop com.lab126.powerd battLevel 2>/dev/null
    echo "Power state:"; lipc-get-prop com.lab126.powerd state 2>/dev/null
    powerd_test -s 2>/dev/null
    echo "Wi-Fi enabled:"; lipc-get-prop -i com.lab126.wifid enable 2>/dev/null
    echo "Wi-Fi connection:"; lipc-get-prop com.lab126.wifid cmState 2>/dev/null
    echo "Supported suspend/wake properties (read-only probe):"
    lipc-probe -v com.lab126.powerd 2>/dev/null | grep -E 'rtcWakeup|abortSuspend|deferSuspend|readyToSuspend|wakeup|state|preventScreenSaver'
    echo "Suspend support:"; cat /sys/power/state 2>/dev/null
    echo "RTC state:"
    for rtc in /sys/class/rtc/rtc[0-9]; do
        [ -d "$rtc" ] || continue
        echo "$rtc"
        cat "$rtc/name" "$rtc/wakealarm" "$rtc/since_epoch" 2>/dev/null
    done
    echo "Dashboard processes:"
    ps w 2>/dev/null | awk '/[d]ashboard\/(loop|sync|schedule)|[k]ron|[o]nlinescreensaver/ {print "related_pid=" $1}'
    echo "Dashboard cron entries:"
    crontab -l 2>/dev/null | cron_summary
    for file in /etc/crontab /var/spool/cron/crontabs/root; do
        [ -f "$file" ] && [ -r "$file" ] && cron_summary < "$file"
    done
    echo "Dashboard startup hooks:"
    grep -l -E '/mnt/us/(dashboard|extensions/dashboard)|onlinescreensaver|/kron' /etc/upstart/*.conf /etc/init.d/* 2>/dev/null
    echo "Dashboard schedule status:"
    for file in schedule.pid next-update.txt wake-test.log; do
        [ -f "$BASE/dashboard/$file" ] && cat "$BASE/dashboard/$file"
    done
    [ -f "$BASE/dashboard/schedule.log" ] && tail -n 35 "$BASE/dashboard/schedule.log"
    echo "Screensaver bind mounts:"
    grep -E '(/usr/share/blanket/screensaver|/var/local/custom_screensavers)' /proc/mounts
    echo "Power inhibitors:"
    lipc-get-prop com.lab126.powerd preventScreenSaver 2>/dev/null
    echo "Image checksum:"; md5sum "$BASE/linkss/screensavers/bg_ss00.png" 2>/dev/null
    echo "Legacy loop log:"; tail -n 12 "$BASE/dashboard/log.txt" 2>/dev/null
    echo "Sync log:"; tail -n 40 "$BASE/dashboard/sync.log" 2>/dev/null
} > "$OUT" 2>&1
eips 1 1 "Da luu kiem tra. Dang thu cap nhat Wi-Fi..." 2>/dev/null
"$BASE/extensions/dashboard/sync.sh"
result=$?
{
    echo "Manual update test exit=$result"
    echo "After update, Wi-Fi enabled:"; lipc-get-prop -i com.lab126.wifid enable 2>/dev/null
    echo "Recent update result:"; tail -n 12 "$BASE/dashboard/sync.log" 2>/dev/null
} >> "$OUT" 2>&1
exit "$result"
