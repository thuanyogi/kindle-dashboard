from pathlib import Path
import os
import subprocess
import tempfile
import time
import unittest

EXT = Path(__file__).resolve().parents[1] / 'extensions/dashboard'


class ScheduleControlTests(unittest.TestCase):
    def check_case(self, mode):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            base = root / 'device'
            extension = base / 'extensions/dashboard'
            extension.mkdir(parents=True)
            for name in ['schedule-control.sh', 'schedule-install.sh', 'schedule.sh', 'schedule-state.sh',
                         'refresh-asleep.sh', 'sync.sh', 'kindle-dashboard.conf']:
                (extension / name).write_bytes((EXT / name).read_bytes())
            directory = base / 'dashboard'
            directory.mkdir()
            upstart = root / 'upstart'
            upstart.mkdir()
            old_job = '# previous owned job\n'
            (upstart / 'kindle-dashboard.conf').write_text(old_job)
            mounts = root / 'mounts'
            mounts.write_text('/dev/root / ext3 ro,relatime 0 0\n')
            if mode == 'reenable_failed':
                (directory / 'schedule-enabled').touch()
                (directory / 'next-update.txt').write_text('123456\n')
            commands = root / 'commands'
            commands.mkdir()
            calls = root / 'calls'
            fixtures = {
                'mntroot': '#!/bin/sh\necho "root $1" >> "$CALLS"\n[ "$MODE" != remount_failed ]\n',
                'eips': '#!/bin/sh\necho "message $*" >> "$CALLS"\n',
                'sync': '#!/bin/sh\nexit 0\n',
                'initctl': '''#!/bin/sh
 echo "service $*" >> "$CALLS"
 case "$1" in
 stop) [ "$MODE" != restart_cleanup ] || echo 123456 > "$DASHBOARD_BASE/dashboard/next-update.txt";;
 start) [ "$MODE" != start_failed ] && [ "$MODE" != reenable_failed ];;
 status) echo 'kindle-dashboard start/running, process 123';;
 esac
''',
            }
            for name, source in fixtures.items():
                p = commands / name
                p.write_text(source)
                p.chmod(0o755)
            action = 'disable' if mode == 'disable' else 'enable'
            if action == 'disable': (directory / 'schedule-enabled').touch()
            result = subprocess.run(['/bin/sh', str(extension / 'schedule-control.sh'), action],
                                    capture_output=True, timeout=5, env={**os.environ,
                                    'PATH': str(commands) + ':' + os.environ['PATH'],
                                    'DASHBOARD_BASE': str(base), 'DASHBOARD_SCHEDULE_RUN': str(root / 'run'),
                                    'DASHBOARD_UPSTART_DIR': str(upstart),
                                    'DASHBOARD_MOUNTS_FILE': str(mounts), 'MODE': mode, 'CALLS': str(calls)})
            self.assertEqual(result.returncode, 1 if mode in ['start_failed', 'remount_failed', 'reenable_failed'] else 0,
                             result.stdout.decode() + result.stderr.decode())
            called = calls.read_text()
            self.assertNotIn('framework', called)
            self.assertNotIn('lab126_gui', called)
            if mode == 'remount_failed':
                self.assertEqual((upstart / 'kindle-dashboard.conf').read_text(), old_job)
                self.assertFalse((directory / 'schedule-enabled').exists())
            elif mode == 'disable':
                self.assertFalse((directory / 'schedule-enabled').exists())
                self.assertIn('service stop kindle-dashboard', called)
                self.assertNotIn('root ', called)
            else:
                self.assertIn('root rw', called)
                self.assertIn('root ro', called)
                if mode in ['ok', 'restart_cleanup']:
                    self.assertEqual((upstart / 'kindle-dashboard.conf').read_bytes(),
                                     (EXT / 'kindle-dashboard.conf').read_bytes())
                    self.assertEqual((directory / 'startup-job-before.conf').read_text(), old_job)
                    self.assertTrue((directory / 'schedule-status.txt').exists())
                else:
                    self.assertEqual((upstart / 'kindle-dashboard.conf').read_text(), old_job)
                self.assertEqual((directory / 'schedule-enabled').exists(), mode in ['ok', 'restart_cleanup', 'reenable_failed'])
                if mode == 'restart_cleanup':
                    self.assertLess(abs(int((directory / 'next-update.txt').read_text()) - time.time() - 180), 5)
                if mode == 'reenable_failed':
                    self.assertEqual((directory / 'next-update.txt').read_text(), '123456\n')
                    self.assertEqual(called.count('service start kindle-dashboard'), 2)

    def test_installs_owned_service_and_restores_read_only_root(self): self.check_case('ok')
    def test_failed_start_clears_enabled_flag(self): self.check_case('start_failed')
    def test_failed_reenable_restores_job_enabled_flag_and_due(self): self.check_case('reenable_failed')
    def test_remount_failure_preserves_old_job(self): self.check_case('remount_failed')
    def test_disabling_only_stops_owned_service(self): self.check_case('disable')
    def test_first_due_is_written_after_old_daemon_cleanup(self): self.check_case('restart_cleanup')


if __name__ == '__main__': unittest.main()
