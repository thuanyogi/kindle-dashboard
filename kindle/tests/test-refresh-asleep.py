from pathlib import Path
import os
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'extensions/dashboard/refresh-asleep.sh'


class SleepingRefreshTests(unittest.TestCase):
    def check_case(self, mode, expected):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            base = root / 'device'
            extension = base / 'extensions/dashboard'
            extension.mkdir(parents=True)
            run = root / 'run'
            commands = root / 'commands'
            commands.mkdir()
            calls = root / 'calls'
            sync = extension / 'sync.sh'
            sync.write_text('''#!/bin/sh
echo "sync quiet=$DASHBOARD_QUIET" >> "$CALLS"
touch "$SYNC_RAN"
case "$MODE" in guard|guard_expired) /bin/sleep 0.2;; esac
[ "$MODE" != network_failed ]
''')
            fixtures = {
                'lipc-get-prop': '''#!/bin/sh
case "$*" in
  *wifid*) [ "$MODE" != wifi_still_on ] && echo 0 || echo 1;;
  *)
    if [ "$MODE" = user_active ] || { [ "$MODE" = user_during_conversion ] && [ -f "$CONVERT_RAN" ]; } || { [ "$MODE" = user_during_download ] && [ -f "$SYNC_RAN" ]; }; then
      echo active
    elif [ "$MODE" = initial_ready ] || [ "$MODE" = initial_guard_rejected ]; then echo readyToSuspend
    else echo screenSaver; fi;;
esac
''',
                'lipc-wait-event': '#!/bin/sh\ncase "$MODE" in guard|guard_expired) echo "readyToSuspend 1";; esac\n',
                'lipc-set-prop': '#!/bin/sh\necho "$*" >> "$CALLS"\n[ "$MODE" != initial_guard_rejected ]\n',
                'date': '#!/bin/sh\nif [ "$1" = +%s ]; then if [ "$MODE" = guard_expired ] && [ -f "$SYNC_RAN" ]; then echo 1121; else echo 1000; fi; else echo 2026-11-16; fi\n',
                'convert': '#!/bin/sh\necho "convert $*" >> "$CALLS"\ntouch "$CONVERT_RAN"\n[ "$MODE" != conversion_failed ] || exit 1\nfor output; do :; done\ntouch "$output"\n',
                'identify': '#!/bin/sh\ncase "$MODE" in invalid_display) echo "PNG 1072 1448 8 srgba";; wrong_display_size) echo "PNG 758 1024 8 gray";; identify_failed) exit 1;; *) echo "PNG 1072 1448 8 gray";; esac\n',
                'eips': '#!/bin/sh\necho "draw $*" >> "$CALLS"\n[ "$MODE" != draw_failed ]\n',
            }
            for name, source in fixtures.items():
                file = commands / name
                file.write_text(source)
                file.chmod(0o755)
            converter = commands / 'convert'
            if mode == 'missing_converter': converter.unlink()
            result = subprocess.run(['/bin/sh', str(SCRIPT)], capture_output=True,
                                    timeout=5, env={**os.environ,
                                    'PATH': str(commands) + ':' + os.environ['PATH'],
                                    'DASHBOARD_BASE': str(base), 'DASHBOARD_WAKE_RUN': str(run),
                                    'DASHBOARD_CONVERT': str(converter), 'DASHBOARD_IDENTIFY': str(commands / 'identify'),
                                    'CONVERT_RAN': str(root / 'converted'),
                                    'CALLS': str(calls), 'SYNC_RAN': str(root / 'synced'), 'MODE': mode})
            self.assertEqual(result.returncode, expected, result.stdout.decode() + result.stderr.decode())
            output = calls.read_text() if calls.exists() else ''
            self.assertEqual('draw -f -g ' + str(run / 'display-gray.png') in output,
                             mode in ['ok', 'draw_failed', 'guard', 'guard_expired', 'initial_ready'])
            self.assertFalse((run / 'display-gray.png').exists())
            self.assertEqual('sync quiet=1' in output, mode not in ['user_active', 'initial_guard_rejected'])
            self.assertEqual('abortSuspend 1' in output, mode in ['guard', 'initial_ready', 'initial_guard_rejected'])
            self.assertEqual('sleeping_download_wifi_off_and_draw_completed' in result.stdout.decode(), expected == 0)
            self.assertFalse((run / 'refresh-guard.fifo').exists())

    def test_download_wifi_off_and_draw(self): self.check_case('ok', 0)
    def test_network_failure_does_not_draw(self): self.check_case('network_failed', 1)
    def test_wifi_shutdown_must_be_confirmed(self): self.check_case('wifi_still_on', 1)
    def test_reading_state_is_preserved(self): self.check_case('user_active', 1)
    def test_user_opens_during_download(self): self.check_case('user_during_download', 1)
    def test_display_error_is_reported(self): self.check_case('draw_failed', 1)
    def test_missing_converter_never_draws_original(self): self.check_case('missing_converter', 1)
    def test_conversion_failure_never_draws_original(self): self.check_case('conversion_failed', 1)
    def test_invalid_converted_channels_do_not_draw(self): self.check_case('invalid_display', 1)
    def test_wrong_converted_size_does_not_draw(self): self.check_case('wrong_display_size', 1)
    def test_undecodable_converted_image_does_not_draw(self): self.check_case('identify_failed', 1)
    def test_unlock_during_conversion_preserves_reading(self): self.check_case('user_during_conversion', 1)
    def test_download_is_guarded_during_prepare_event(self): self.check_case('guard', 0)
    def test_expired_guard_allows_sleep(self): self.check_case('guard_expired', 0)
    def test_initial_prepare_is_guarded(self): self.check_case('initial_ready', 0)
    def test_initial_guard_rejection_aborts_download(self): self.check_case('initial_guard_rejected', 1)


if __name__ == '__main__': unittest.main()
