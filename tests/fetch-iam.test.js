import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('官方清單擷取會重試空回應，curl 空回應不視為成功', () => {
  const script = String.raw`
import importlib.util
import sys
from types import SimpleNamespace

spec = importlib.util.spec_from_file_location("fetch_iam", sys.argv[1])
fetch_iam = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fetch_iam)

responses = [b"", b'{"ok": true}']
class Response:
    headers = {}
    def __init__(self, body):
        self.body = body
    def __enter__(self):
        return self
    def __exit__(self, *args):
        return False
    def read(self):
        return self.body

fetch_iam.urllib.request.urlopen = lambda *args, **kwargs: Response(responses.pop(0))
fetch_iam.time.sleep = lambda _delay: None
assert fetch_iam.get("https://example.test/list.json", tries=2) == '{"ok": true}'

fetch_iam.subprocess.run = lambda *args, **kwargs: SimpleNamespace(stdout=b"")
assert fetch_iam._curl_get("https://example.test/list.json") is None
`;
  execFileSync('python3', ['-c', script, 'scripts/fetch_iam.py'], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });
});
