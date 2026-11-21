#!/bin/sh
# Source from schedule-control.sh. Restore the previous setup on any failed step.
install_schedule() {
    [ -d "$UPSTART" ] || { message "Khong tim thay Upstart. Chua bat lich."; return 1; }
    for file in schedule.sh schedule-state.sh refresh-asleep.sh sync.sh; do
        /bin/sh -n "$EXT/$file" || return 1
    done
    TXN="$DIR/.schedule-install-$$"
    mkdir "$TXN" || return 1
    for name in schedule-enabled next-update.txt; do
        [ ! -f "$DIR/$name" ] || cp "$DIR/$name" "$TXN/$name" || return 1
    done
    [ ! -f "$UPSTART/$SERVICE.conf" ] || cp "$UPSTART/$SERVICE.conf" "$TXN/startup.conf" || return 1
    root_was_ro=0
    root_changed=0
    install_committed=0
    if awk '$2 == "/" && $4 ~ /(^|,)ro(,|$)/ {found=1} END {exit !found}' \
        "${DASHBOARD_MOUNTS_FILE:-/proc/mounts}"; then root_was_ro=1; fi
    make_root_writable() {
        if [ "$root_was_ro" = 1 ] && [ "$root_changed" = 0 ]; then
            mntroot rw || return 1
            root_changed=1
        fi
    }
    restore_root() {
        if [ "$root_changed" = 1 ]; then
            mntroot ro || return 1
            root_changed=0
        fi
    }
    finish_install() {
        install_rc=$?
        trap - 0 1 2 15
        if [ "$install_committed" != 1 ]; then
            echo "installation_failed restoring_previous_setup"
            if make_root_writable; then
                if [ -f "$TXN/startup.conf" ]; then
                    cp "$TXN/startup.conf" "$UPSTART/$SERVICE.conf"
                else
                    rm -f "$UPSTART/$SERVICE.conf"
                fi
                rm -f "$UPSTART/$SERVICE.conf.new"
            fi
            for name in schedule-enabled next-update.txt; do
                if [ -f "$TXN/$name" ]; then cp "$TXN/$name" "$DIR/$name"; else rm -f "$DIR/$name"; fi
            done
            initctl reload-configuration 2>/dev/null || :
            if [ -f "$TXN/schedule-enabled" ] && [ -f "$TXN/startup.conf" ]; then
                initctl start "$SERVICE" || echo "previous_service_restart_unconfirmed"
            fi
        fi
        restore_root || { echo "restore_read_only_root_failed"; install_rc=1; }
        rm -f "$TXN/schedule-enabled" "$TXN/next-update.txt" "$TXN/startup.conf"
        rmdir "$TXN" 2>/dev/null || :
        exit "$install_rc"
    }
    trap finish_install 0
    trap 'exit 1' 1 2 15
    make_root_writable || { message "Khong ghi duoc lich khoi dong. Chua bat lich."; exit 1; }
    cp "$EXT/kindle-dashboard.conf" "$UPSTART/$SERVICE.conf.new" || exit 1
    chmod 644 "$UPSTART/$SERVICE.conf.new" || exit 1
    mv "$UPSTART/$SERVICE.conf.new" "$UPSTART/$SERVICE.conf" || exit 1
    cmp "$EXT/kindle-dashboard.conf" "$UPSTART/$SERVICE.conf" || exit 1
    restore_root || exit 1
    initctl reload-configuration 2>/dev/null || :
    initctl stop "$SERVICE" 2>/dev/null || :
    # The old daemon saves its next due time during shutdown. Write the new
    # catch-up time only after that shutdown has completed.
    touch "$DIR/schedule-enabled" || exit 1
    printf '%s\n' "$(( $(date +%s) + 180 ))" > "$DIR/next-update.txt" || exit 1
    if ! initctl start "$SERVICE"; then
        message "Chua khoi dong duoc lich. Da yeu cau khoi phuc lich cu."
        exit 1
    fi
    if [ -f "$TXN/startup.conf" ]; then
        cp "$TXN/startup.conf" "$DIR/startup-job-before.conf" || exit 1
    fi
    install_committed=1
}
