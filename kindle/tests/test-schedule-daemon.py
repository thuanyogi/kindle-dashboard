from pathlib import Path
import os
import signal
import subprocess
import tempfile
import time
import unittest

EXT = Path(__file__).resolve().parents[1] / 'extensions/dashboard'


class ScheduleDaemonTests(unittest.TestCase):
    def test_singleton_and_clean_shutdown(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            base = root / 'device'
            directory = base / 'dashboard'
            directory.mkdir(parents=True)
            (directory / 'config.sh').write_text('INTERVAL_MIN=240\n')
            (directory / 'schedule-enabled').touch()
            (directory / 'next-update.txt').write_text('10000\n')
            run = root / 'run'
            run.mkdir()
            for name in ['schedule.sh', 'schedule-state.sh']:
                (run / name).write_bytes((EXT / name).read_bytes())
            commands = root / 'commands'
            commands.mkdir()
            fixtures = {
                'date': '#!/bin/sh\n[ "$1" = +%s ] && echo 1000 || echo 2026-11-17\n',
                'sleep': '#!/bin/sh\necho "$$" >> "$CHILDREN"\nexec /bin/sleep 30\n',
                'lipc-wait-event': '#!/bin/sh\necho "$$" >> "$CHILDREN"\necho "readyToSuspend 10"\nexec /bin/sleep 30\n',
                'lipc-set-prop': '#!/bin/sh\nexit 0\n',
            }
            for name, source in fixtures.items():
                file = commands / name
                file.write_text(source)
                file.chmod(0o755)
            children = root / 'children'
            env = {**os.environ, 'PATH': str(commands) + ':' + os.environ['PATH'],
                   'DASHBOARD_BASE': str(base), 'DASHBOARD_SCHEDULE_RUN': str(run),
                   'CHILDREN': str(children)}
            process = subprocess.Popen(['/bin/sh', str(run / 'schedule.sh')],
                                       env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                       start_new_session=True)
            try:
                deadline = time.monotonic() + 3
                while time.monotonic() < deadline:
                    log = (run / 'schedule.log').read_text() if (run / 'schedule.log').exists() else ''
                    if 'schedule_arm rc=0' in log and children.exists() and len(children.read_text().splitlines()) == 2:
                        break
                    time.sleep(0.02)
                self.assertIn('schedule_arm rc=0', log)
                pidfile = (run / 'lock/pid').read_text()
                duplicate = subprocess.run(['/bin/sh', str(run / 'schedule.sh')],
                                           env=env, capture_output=True, timeout=3)
                self.assertEqual(duplicate.returncode, 0)
                self.assertEqual((run / 'lock/pid').read_text(), pidfile)
                process.terminate()
                _, stderr = process.communicate(timeout=3)
                self.assertEqual(process.returncode, 0, stderr.decode())
                self.assertFalse((run / 'lock').exists())
                self.assertFalse((run / 'events.fifo').exists())
                for pid in children.read_text().splitlines():
                    with self.assertRaises(ProcessLookupError): os.kill(int(pid), 0)
                self.assertIn('scheduler_stopped', (directory / 'schedule.log').read_text())
            finally:
                if process.poll() is None:
                    os.killpg(process.pid, signal.SIGTERM)
                    process.communicate(timeout=3)


if __name__ == '__main__': unittest.main()
