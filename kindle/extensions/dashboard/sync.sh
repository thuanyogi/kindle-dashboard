#!/bin/sh
# Refresh the native linkss image without stopping the reading framework.
BASE="${DASHBOARD_BASE:-/mnt/us}"
DIR="$BASE/dashboard"
CFG="$DIR/config.sh"
mkdir -p "$DIR" || exit 1
[ -f "$CFG" ] && . "$CFG"
URL="${IMAGE_URL:-https://kindle-dashboard-sigma.vercel.app/api/dashboard.png}"
# Pin this Paperwhite's physical size even if the web device selector changes.
case "$URL" in *\?w=*|*\&w=*) ;; *)
    case "$URL" in *\?*) URL="${URL}&w=1072" ;; *) URL="${URL}?w=1072" ;; esac ;;
esac
case "$URL" in *\?h=*|*\&h=*) ;; *)
    case "$URL" in *\?*) URL="${URL}&h=1448" ;; *) URL="${URL}?h=1448" ;; esac ;;
esac
DEST="$BASE/linkss/screensavers/bg_ss00.png"
TMP="$BASE/linkss/screensavers/.dashboard-download-$$"
LOCK="${DASHBOARD_LOCK:-/tmp/kindle-dashboard-sync.lock}"
LOG="$DIR/sync.log"
IDENTIFY="${DASHBOARD_IDENTIFY:-$BASE/linkss/bin/identify}"
export LD_LIBRARY_PATH="$BASE/linkss/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"

log() {
    if [ -f "$LOG" ] && [ "$(wc -c < "$LOG")" -gt 100000 ]; then
        tail -n 200 "$LOG" > "$LOG.old" && mv "$LOG.old" "$LOG"
    fi
    printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S%z')" "$*" >> "$LOG"
}
message() {
    [ "${DASHBOARD_QUIET:-0}" = "1" ] && return 0
    eips 1 1 "$*" 2>/dev/null || :
}
state() {
    lipc-get-prop -i com.lab126.wifid enable 2>/dev/null || printf 'unknown\n'
}
cleanup() {
    lipc-set-prop -i com.lab126.wifid enable 0 >/dev/null 2>&1
    wifi_rc=$?
    lipc-set-prop -i com.lab126.cmd wirelessEnable 0 >/dev/null 2>&1
    radio_rc=$?
    off_state=$(state)
    # Radio changes are asynchronous: the device returned 1 here, then 0 just after.
    off_wait=0
    while [ "$off_state" != "0" ] && [ "$off_wait" -lt 5 ]; do
        sleep 1
        off_wait=$((off_wait + 1))
        off_state=$(state)
    done
    log "wifi_off wifid_rc=$wifi_rc radio_rc=$radio_rc enabled=$off_state waited=${off_wait}s"
    rm -f "$TMP"
    rm -f "$LOCK/pid"
    rmdir "$LOCK" 2>/dev/null || :
}
fail() { log "failure $1"; message "$2"; exit 1; }

if ! mkdir "$LOCK" 2>/dev/null; then
    old_pid=$(cat "$LOCK/pid" 2>/dev/null)
    case "$old_pid" in
        ''|*[!0-9]*) message "Dashboard dang cap nhat. Thu lai sau."; exit 1 ;;
    esac
    if kill -0 "$old_pid" 2>/dev/null; then
        message "Dashboard dang cap nhat. Thu lai sau."
        exit 1
    fi
    rm -f "$LOCK/pid"
    rmdir "$LOCK" 2>/dev/null && mkdir "$LOCK" || exit 1
fi
echo "$$" > "$LOCK/pid"
trap cleanup 0
trap 'exit 1' 1 2 15
log "start wifi_before=$(state)"
[ -d "${DEST%/*}" ] || fail missing_linkss "Chua co thu muc man hinh cho."
[ -x "$IDENTIFY" ] || fail missing_validator "Thieu cong cu kiem tra anh. Giu anh cu."

# KOReader enables both the radio manager and wifid on Kindle firmware 5.x.
lipc-set-prop -i com.lab126.cmd wirelessEnable 1 >/dev/null 2>&1
radio_rc=$?
lipc-set-prop -i com.lab126.wifid enable 1 >/dev/null 2>&1
wifi_rc=$?
log "wifi_on radio_rc=$radio_rc wifid_rc=$wifi_rc enabled=$(state)"
message "Dang ket noi Wi-Fi..."
connected=0
i=0
while [ "$i" -lt 30 ]; do
    connection=$(lipc-get-prop com.lab126.wifid cmState 2>/dev/null)
    case "$connection" in CONNECTED|CONNECTED,*) connected=1; break ;; esac
    sleep 1
    i=$((i + 1))
done
log "network connected=$connected waited=${i}s"
# Even if this firmware reports an unfamiliar cmState, curl verifies actual access.
message "Dang tai va kiem tra Dashboard..."
case "$URL" in *\?*) SEP='&' ;; *) SEP='?' ;; esac
if ! curl -f -s -S -L --connect-timeout 10 --max-time 60 \
    -o "$TMP" "${URL}${SEP}t=$(date +%s)" 2>/dev/null; then
    fail download "Khong tai duoc anh. Giu anh cu; xem sync.log."
fi
dimensions=$("$IDENTIFY" -quiet -format '%m %w %h' "$TMP" 2>/dev/null) || \
    fail invalid_image "Anh tai ve bi loi. Da giu nguyen anh cu."
[ "$dimensions" = "PNG 1072 1448" ] || \
    fail wrong_dimensions "Anh sai kich thuoc 1072x1448. Da giu anh cu."
# Replace only the file; the screensavers directory is bind-mounted by linkss.
mv -f "$TMP" "$DEST" || fail install "Khong ghi duoc anh moi."
checksum=$(md5sum "$DEST" 2>/dev/null | cut -d ' ' -f 1)
log "success image=$dimensions bytes=$(wc -c < "$DEST") md5=$checksum"
cleanup
trap - 0 1 2 15
if [ "$off_state" = "0" ]; then
    message "Da tai anh moi, Wi-Fi da tat. Khoa may de xem."
else
    message "Da tai anh; chua xac nhan Wi-Fi tat. Xem sync.log."
fi
exit 0
