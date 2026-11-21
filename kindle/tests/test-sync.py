from pathlib import Path
import os, subprocess, tempfile, unittest

SCRIPT=Path(__file__).resolve().parents[1] / 'extensions/dashboard/sync.sh'

class SyncTests(unittest.TestCase):
 def run_case(self, mode, success, url="https://example.invalid/api/dashboard.png"):
  with tempfile.TemporaryDirectory() as temp:
   root=Path(temp); commands=root/'commands';commands.mkdir()
   base=root/'device'; (base/'dashboard').mkdir(parents=True); (base/'linkss/screensavers').mkdir(parents=True)
   dest=base/'linkss/screensavers/bg_ss00.png';dest.write_bytes(b'original image')
   (base/'dashboard/config.sh').write_text('IMAGE_URL="'+url+'"\n')
   scripts={
    'eips':'#!/bin/sh\necho "$*" >> "$MESSAGES"\n',
    'sleep':'#!/bin/sh\nexit 0\n',
    'lipc-set-prop':'#!/bin/sh\necho "$*" >> "$CALLS"\ncase "$*" in *"wifid enable 0"*) if [ "$MODE" = delayed ]; then touch "$STATE.pending"; else echo 0 > "$STATE"; fi;; *"wifid enable 1"*) echo 1 > "$STATE";; esac\n',
    'lipc-get-prop':'#!/bin/sh\ncase "$*" in *"cmState"*) echo CONNECTED;; *) cat "$STATE"; if [ -f "$STATE.pending" ]; then echo 0 > "$STATE"; rm "$STATE.pending"; fi;; esac\n',
    'curl':'#!/bin/sh\necho "$*" > "$REQUEST"\nwhile [ $# -gt 0 ]; do if [ "$1" = -o ]; then out=$2; shift; fi; shift; done\n[ "$MODE" = offline ] && exit 6\nprintf "fresh image" > "$out"\n',
    'identify':'#!/bin/sh\ncase "$MODE" in html) exit 1;; wrong) printf "PNG 758 1024";; *) printf "PNG 1072 1448";; esac\n',
   }
   for name,text in scripts.items(): p=commands/name;p.write_text(text);p.chmod(0o755)
   state=root/'state';state.write_text('0\n')
   env={**os.environ,'PATH':str(commands)+':'+os.environ['PATH'],'DASHBOARD_BASE':str(base),'DASHBOARD_IDENTIFY':str(commands/'identify'),'DASHBOARD_LOCK':str(root/'lock'),'CALLS':str(root/'calls'),'MESSAGES':str(root/'messages'),'STATE':str(state),'MODE':mode,'REQUEST':str(root/'request')}
   result=subprocess.run(['/bin/sh',str(SCRIPT)],env=env,capture_output=True,timeout=5)
   self.assertEqual(result.returncode,0 if success else 1,result.stderr.decode())
   self.assertEqual(dest.read_bytes(),b'fresh image' if success else b'original image')
   self.assertEqual(state.read_text().strip(),'0')
   calls=(root/'calls').read_text(); self.assertIn('com.lab126.cmd wirelessEnable 1',calls);self.assertIn('com.lab126.wifid enable 1',calls)
   self.assertFalse((root/'lock').exists())
   request=(root/'request').read_text()
   self.assertIn('w=1072',request);self.assertIn('h=1448',request)
   if '?' in url:self.assertIn('calendar=1',request)
   self.assertFalse(list(dest.parent.glob('.dashboard-download-*')))
   messages=(root/'messages').read_text()
   self.assertEqual('Da tai anh moi' in messages,success)
 def test_url_with_query(self): self.run_case('ok',True,'https://example.invalid/api/dashboard.png?calendar=1')
 def test_asynchronous_wifi_shutdown(self): self.run_case('delayed',True)
 def test_success(self): self.run_case('ok',True)
 def test_network_failure_keeps_old_image(self): self.run_case('offline',False)
 def test_invalid_image_keeps_old_image(self): self.run_case('html',False)
 def test_wrong_dimensions_keeps_old_image(self): self.run_case('wrong',False)

unittest.main()
