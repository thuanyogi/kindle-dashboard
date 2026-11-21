from pathlib import Path
import os
import shutil
import subprocess
import tempfile
import unittest

EXTENSION = Path(__file__).resolve().parents[1] / 'extensions/dashboard'


class RecurringScheduleTests(unittest.TestCase):
    """Exercise scheduler transitions with real refresh code and isolated hardware."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.base = self.root / 'device'
        self.dashboard = self.base / 'dashboard'
        self.dashboard.mkdir(parents=True)
        self.config = self.dashboard / 'config.sh'
        self.config.write_text('INTERVAL_MIN=240\n')
        self.run = self.root / 'run'
        self.run.mkdir()
        self.commands = self.root / 'commands'
        self.commands.mkdir()
        self.clock = self.root / 'clock'
        self.clock.write_text('1000\n')
        self.state = self.root / 'power-state'
        self.state.write_text('screenSaver\n')
        self.calls = self.root / 'calls'
        self.due = self.dashboard / 'next-update.txt'
        shutil.copyfile(EXTENSION / 'refresh-asleep.sh', self.run / 'refresh-asleep.sh')
        (self.run / 'sync.sh').write_text('''#!/bin/sh
printf 'sync quiet=%s allow_active=%s state=%s\\n' "$DASHBOARD_QUIET" "$DASHBOARD_ALLOW_ACTIVE" "$(cat "$POWER_STATE")" >> "$CALLS"
printf '%s\\n' "$(( $(cat "$CLOCK") + ${SYNC_SECONDS:-30} ))" > "$CLOCK"
exit "${SYNC_RC:-0}"
''')
        fixtures = {
            'date': '''#!/bin/sh
if [ "$1" = +%s ]; then cat "$CLOCK"; else echo 2026-11-17; fi
''',
            'sleep': '''#!/bin/sh
printf 'sleep %s\\n' "$*" >> "$CALLS"
printf '%s\\n' "$(( $(cat "$CLOCK") + $1 ))" > "$CLOCK"
''',
            'lipc-get-prop': '''#!/bin/sh
printf 'get %s\\n' "$*" >> "$CALLS"
case "$*" in *wifid*) echo 0;; *) cat "$POWER_STATE";; esac
''',
            'lipc-set-prop': '#!/bin/sh\nprintf "set %s\\n" "$*" >> "$CALLS"\n',
            'lipc-wait-event': '#!/bin/sh\nprintf "listen %s\\n" "$*" >> "$CALLS"\n',
            'convert': '#!/bin/sh\nfor output; do :; done\ntouch "$output"\n',
            'identify': '#!/bin/sh\nprintf "PNG 1072 1448 8 gray"\n',
            'eips': '#!/bin/sh\nprintf "draw %s\\n" "$*" >> "$CALLS"\n',
        }
        for name, source in fixtures.items():
            script = self.commands / name
            script.write_text(source)
            script.chmod(0o755)
        self.env = {**os.environ, 'PATH': str(self.commands) + ':' + os.environ['PATH'],
                    'BASE': str(self.base), 'RUN': str(self.run),
                    'SCHEDULE_LOG': str(self.run / 'schedule.log'),
                    'CLOCK': str(self.clock), 'POWER_STATE': str(self.state),
                    'CALLS': str(self.calls), 'SYNC_RC': '0', 'SYNC_SECONDS': '30',
                    'DASHBOARD_CONVERT': str(self.commands / 'convert'),
                    'DASHBOARD_IDENTIFY': str(self.commands / 'identify'),
                    'STATE_SCRIPT': str(EXTENSION / 'schedule-state.sh')}

    def shell(self, actions):
        result = subprocess.run(['/bin/sh', '-u', '-c',
                                 '. "$STATE_SCRIPT"\nschedule_initialize\n' + actions],
                                env=self.env, capture_output=True, text=True, timeout=5)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        return self.calls.read_text().splitlines() if self.calls.exists() else []

    def set_due(self, value=1180):
        self.due.write_text(str(value) + '\n')

    def sync_calls(self, calls):
        return [line for line in calls if line.startswith('sync ')]

    def test_initialize_default_first_update_after_three_minutes(self):
        calls = self.shell('test "$INTERVAL_SECONDS" = 14400')
        self.assertEqual(self.due.read_text(), '1180\n')
        self.assertEqual(calls, [])

    def test_initialize_restores_persisted_due_and_configured_interval(self):
        self.config.write_text('INTERVAL_MIN=360\n')
        self.set_due(25000)
        calls = self.shell('test "$INTERVAL_SECONDS" = 21600')
        self.assertEqual(self.due.read_text(), '25000\n')
        self.assertEqual(calls, [])

    def test_invalid_interval_and_due_fall_back_to_safe_defaults(self):
        for interval in ['invalid', '', '59', '1441']:
            with self.subTest(interval=interval):
                self.config.write_text('INTERVAL_MIN=' + interval + '\n')
                self.due.write_text('invalid\n')
                self.shell('test "$INTERVAL_SECONDS" = 14400')
                self.assertEqual(self.due.read_text(), '1180\n')

    def test_repeated_prepare_rearms_same_due_with_remaining_seconds(self):
        self.set_due()
        calls = self.shell('''schedule_handle_event 'readyToSuspend 1'
printf '1025\\n' > "$CLOCK"
schedule_handle_event 'readyToSuspend 2'
''')
        arms = [line for line in calls if 'rtcWakeup' in line]
        self.assertEqual(arms, ['set -i com.lab126.powerd rtcWakeup 180',
                                'set -i com.lab126.powerd rtcWakeup 155'])
        self.assertEqual(self.due.read_text(), '1180\n')
        self.assertEqual(self.sync_calls(calls), [])

    def test_early_native_wake_refreshes_once_then_schedules_four_hours(self):
        self.set_due(2000)
        self.clock.write_text('1975\n')
        calls = self.shell('''schedule_handle_event 'wakeupFromSuspend 1'
schedule_handle_event tick
schedule_handle_event 'goingToScreenSaver 1'
schedule_handle_event 'readyToSuspend 1'
''')
        self.assertEqual(len(self.sync_calls(calls)), 1)
        self.assertIn('sleep 15', calls)
        self.assertEqual(self.due.read_text(), '16420\n')
        self.assertIn('set -i com.lab126.powerd rtcWakeup 14400', calls)
        self.assertEqual(len([line for line in calls if line.startswith('draw ')]), 1)

    def test_before_early_wake_window_does_not_refresh(self):
        self.set_due(2000)
        self.clock.write_text('1984\n')
        calls = self.shell('schedule_handle_event tick')
        self.assertEqual(self.sync_calls(calls), [])
        self.assertEqual(self.due.read_text(), '2000\n')

    def test_wake_event_ten_seconds_early_refreshes_once_after_settling(self):
        self.set_due(2000)
        self.clock.write_text('1990\n')
        calls = self.shell("schedule_handle_event 'wakeupFromSuspend 1'\nschedule_handle_event tick")
        self.assertEqual(len(self.sync_calls(calls)), 1)
        self.assertEqual(self.due.read_text(), '16435\n')

    def test_next_interval_performs_second_refresh(self):
        self.set_due(1000)
        calls = self.shell('''schedule_handle_event tick
printf '%s\\n' "$NEXT_DUE" > "$CLOCK"
schedule_handle_event tick
''')
        self.assertEqual(len(self.sync_calls(calls)), 2)
        self.assertEqual(self.due.read_text(), '29860\n')

    def test_network_failure_retries_after_fifteen_minutes_without_duplicate(self):
        self.set_due(1000)
        self.env['SYNC_RC'] = '1'
        calls = self.shell('schedule_handle_event tick\nschedule_handle_event tick')
        self.assertEqual(len(self.sync_calls(calls)), 1)
        self.assertEqual(self.due.read_text(), '1930\n')
        self.assertFalse(any(line.startswith('draw ') for line in calls))
        self.assertIn('scheduled_refresh_end rc=1', (self.run / 'schedule.log').read_text())

    def test_usb_storage_unavailable_preserves_due_and_exported_files(self):
        self.set_due(1000)
        self.shell('true')
        exported = [self.due, self.dashboard / 'schedule.log']
        previous = [(file.read_bytes(), file.stat().st_mtime_ns) for file in exported]
        self.config.unlink()
        calls = self.shell('schedule_handle_event tick\ntest "$NEXT_DUE" = 1000')
        self.assertEqual(self.sync_calls(calls), [])
        self.assertEqual([(file.read_bytes(), file.stat().st_mtime_ns) for file in exported], previous)
        self.assertIn('refresh_deferred reason=usb_storage_unavailable',
                      (self.run / 'schedule.log').read_text())

    def test_active_reading_uses_allowed_refresh_and_never_draws(self):
        self.set_due(1000)
        self.state.write_text('active\n')
        calls = self.shell('schedule_handle_event tick')
        self.assertEqual(self.sync_calls(calls), ['sync quiet=1 allow_active=1 state=active'])
        self.assertFalse(any(line.startswith('draw ') for line in calls))
        self.assertEqual(self.due.read_text(), '15430\n')
        self.assertIn('reading_preserved', (self.run / 'schedule.log').read_text())

    def test_unknown_power_state_skips_job_and_preserves_due(self):
        self.set_due(1000)
        self.state.write_text('unknown\n')
        calls = self.shell('schedule_handle_event tick')
        self.assertEqual(self.sync_calls(calls), [])
        self.assertEqual(self.due.read_text(), '1000\n')
        self.assertIn('refresh_deferred state=unknown', (self.run / 'schedule.log').read_text())


if __name__ == '__main__':
    unittest.main()
