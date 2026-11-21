from pathlib import Path
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'extensions/dashboard/wake-test.sh'

EVENT_FIXTURE = r'''
import os, sys, time
from pathlib import Path
clock = Path(os.environ['CLOCK'])
calls = Path(os.environ['CALLS'])
mode = os.environ['MODE']
if mode == 'unavailable': sys.exit(1)
def emit(epoch, event):
    clock.write_text(str(epoch))
    print(event, flush=True)
def await_calls(count):
    deadline = time.monotonic() + 1
    while time.monotonic() < deadline:
        if calls.exists() and len(calls.read_text().splitlines()) >= count: return
        time.sleep(0.005)
    sys.exit(2)
if '-m' not in sys.argv:
    counter = Path(os.environ['EVENT_CALLS'])
    number = int(counter.read_text()) + 1 if counter.exists() else 1
    counter.write_text(str(number))
    if number == 1: emit(1000, 'readyToSuspend 10')
    elif mode == 'repeated_ready': emit(1010, 'readyToSuspend 10')
    else: emit(1180, 'wakeupFromSuspend 430')
    sys.exit(0)
emit(1000, 'readyToSuspend 10')
await_calls(1)
if mode == 'arm_failed': sys.exit(0)
if mode == 'repeated_ready':
    emit(1010, 'readyToSuspend 10')
    await_calls(2)
if mode == 'expired_ready':
    emit(1181, 'readyToSuspend 10')
    sys.exit(0)
if mode == 'ended': sys.exit(0)
if mode == 'user': emit(1180, 'outOfScreenSaver 1')
elif mode == 'usb': emit(1598, 'wakeupFromSuspend 563')
elif mode == 'early': emit(1100, 'wakeupFromSuspend 1')
else: emit(1180, 'wakeupFromSuspend 430')
if mode == 'user_relock': emit(1180, 'outOfScreenSaver 1')
'''


class WakeTests(unittest.TestCase):
    def check_case(self, mode, expected):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            commands = root / 'commands'
            commands.mkdir()
            run = root / 'run'
            run.mkdir()
            device = root / 'device'
            (device / 'dashboard').mkdir(parents=True)
            (device / 'dashboard/config.sh').write_text('')
            (device / 'extensions/dashboard').mkdir(parents=True)
            (device / 'extensions/dashboard/refresh-asleep.sh').write_text(
                '#!/bin/sh\necho refresh_helper_ran\n[ "$MODE" != refresh_failed ]\n')
            clock = root / 'clock'
            clock.write_text('1000')
            fixtures = {
                'date': '#!/bin/sh\nif [ "$1" = +%s ]; then cat "$CLOCK"; else echo 2026-11-16; fi\n',
                'sleep': '#!/bin/sh\n[ "$MODE" != user_relock ] || /bin/sleep 0.1\nexit 0\n',
                'lipc-get-prop': '#!/bin/sh\ncase "$MODE" in user|usb) echo active;; *) echo screenSaver;; esac\n',
                'lipc-set-prop': '#!/bin/sh\necho "$*" >> "$CALLS"\n[ "$MODE" = arm_failed ] && exit 1\nexit 0\n',
                'lipc-wait-event': '#!' + sys.executable + '\n' + EVENT_FIXTURE,
            }
            for name, source in fixtures.items():
                file = commands / name
                file.write_text(source)
                file.chmod(0o755)
            env = {**os.environ, 'PATH': str(commands) + ':' + os.environ['PATH'],
                   'DASHBOARD_BASE': str(device), 'DASHBOARD_WAKE_RUN': str(run),
                   'CLOCK': str(clock), 'MODE': mode, 'CALLS': str(root / 'calls'),
                   'EVENT_CALLS': str(root / 'event-calls')}
            refresh = '1' if mode in ['refresh', 'refresh_failed', 'usb'] else '0'
            result = subprocess.run(['/bin/sh', str(SCRIPT), '--run', refresh], env=env,
                                    capture_output=True, timeout=5)
            log = (device / 'dashboard/wake-test.log').read_text()
            self.assertEqual(result.returncode, expected, log + result.stderr.decode())
            self.assertEqual('native_sleep_wakeup_observed' in log,
                             expected == 0 or mode == 'refresh_failed')
            self.assertEqual('refresh_helper_ran' in log,
                             mode in ['refresh', 'refresh_failed'])
            if mode != 'unavailable':
                actual = (root / 'calls').read_text().splitlines()
                expected_calls = ['-i com.lab126.powerd rtcWakeup 180']
                if mode == 'repeated_ready':
                    expected_calls.append('-i com.lab126.powerd rtcWakeup 170')
                self.assertEqual(actual, expected_calls)
            self.assertFalse((run / 'pid').exists())
            self.assertFalse((run / 'events.fifo').exists())
            self.assertFalse((run / 'raw-events.fifo').exists())

    def test_expected_wake_sequence(self): self.check_case('ok', 0)
    def test_rearms_same_deadline_on_repeated_prepare(self): self.check_case('repeated_ready', 0)
    def test_user_wake_is_inconclusive(self): self.check_case('user', 1)
    def test_open_and_relock_during_settle_is_inconclusive(self): self.check_case('user_relock', 1)
    def test_late_usb_wake_is_inconclusive(self): self.check_case('usb', 1)
    def test_early_wake_is_inconclusive(self): self.check_case('early', 1)
    def test_rejected_alarm(self): self.check_case('arm_failed', 1)
    def test_missing_event_subscription(self): self.check_case('unavailable', 1)
    def test_event_stream_ends_without_wake(self): self.check_case('ended', 1)
    def test_expired_alarm_is_not_rearmed(self): self.check_case('expired_ready', 1)
    def test_valid_wake_invokes_refresh(self): self.check_case('refresh', 0)
    def test_refresh_failure_is_propagated(self): self.check_case('refresh_failed', 1)


if __name__ == '__main__': unittest.main()
