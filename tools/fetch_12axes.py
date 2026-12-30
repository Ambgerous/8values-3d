# Fetch the original 12Axes data files (questions.js / ideologies.js) from GitHub
# and flatten them into JSON for the 8values-3d project.
# Source: https://github.com/politicaltests/politicaltests.github.io (12axes/)
import base64
import json
import os
import re
import ssl
import socket
import sys

PROXY = ('127.0.0.1', 7897)
OUT = os.path.join(os.environ.get('TEMP', '.'), '12axes-raw')
RAW = {
    'questions.js': 'https://raw.githubusercontent.com/politicaltests/politicaltests.github.io/main/12axes/questions.js',
    'ideologies.js': 'https://raw.githubusercontent.com/politicaltests/politicaltests.github.io/main/12axes/ideologies.js',
}


def fetch_raw(url: str) -> bytes:
    ctx = ssl.create_default_context()
    from urllib.parse import urlparse
    u = urlparse(url)
    host, port = u.hostname, u.port or 443
    s = socket.create_connection(PROXY, timeout=30)
    s.sendall(f'CONNECT {host}:{port} HTTP/1.1\r\nHost: {host}:{port}\r\n\r\n'.encode())
    resp = b''
    while b'\r\n\r\n' not in resp:
        resp += s.recv(1024)
    status = resp.split(b'\r\n')[0]
    if b' 200 ' not in status:
        raise RuntimeError(f'proxy tunnel failed: {status}')
    tls = ctx.wrap_socket(s, server_hostname=host)
    req = (f'GET {u.path} HTTP/1.1\r\nHost: {host}\r\n'
           'User-Agent: 8values3d-fetch\r\nAccept: */*\r\n'
           'Connection: close\r\n\r\n')
    tls.sendall(req.encode())
    data = b''
    while True:
        chunk = tls.recv(65536)
        if not chunk:
            break
        data += chunk
    tls.close()
    head, _, body = data.partition(b'\r\n\r\n')
    if b' 200 OK' not in head.split(b'\r\n')[0]:
        raise RuntimeError(f'HTTP failed: {head[:200]!r}')
    return body


def js_array_to_json(text: str, var_name: str):
    # Strip // comments (whole-line or trailing), keep string contents intact.
    lines = []
    for line in text.splitlines():
        # remove trailing comments that are outside strings; our files only use
        # comment-only lines like "[//4" or "  //[//4"
        cleaned = re.sub(r'(^|[\s,\[\{])//[^\n]*', lambda m: m.group(1), line)
        lines.append(cleaned)
    src = '\n'.join(lines)
    start = src.index(var_name)
    src = src[start + len(var_name):]
    src = src[src.index('=') + 1:].strip().rstrip(';').strip()
    return json.loads(src)


def main():
    os.makedirs(OUT, exist_ok=True)
    for fname, url in RAW.items():
        text = fetch_raw(url).decode('utf-8')
        with open(os.path.join(OUT, fname), 'w', encoding='utf-8') as f:
            f.write(text)
        print(f'saved {fname}: {len(text)} chars')

    qraw = js_array_to_json(open(os.path.join(OUT, 'questions.js'), encoding='utf-8').read(), 'questions')
    print('axes:', len(qraw), 'buckets per axis:', [len(a) for a in qraw])
    flat = []
    for ai, axis in enumerate(qraw):
        assert len(axis) == 8, f'axis {ai} has {len(axis)} buckets'
        for bi, bucket in enumerate(axis):
            for qi, q in enumerate(bucket):
                flat.append({'axis': ai, 'bucket': bi, 'en': q})
    print('total questions:', len(flat))
    with open(os.path.join(OUT, '12axes-questions-en.json'), 'w', encoding='utf-8') as f:
        json.dump(flat, f, ensure_ascii=False, indent=1)

    iraw = js_array_to_json(open(os.path.join(OUT, 'ideologies.js'), encoding='utf-8').read(), 'ideologies')
    print('ideologies:', len(iraw))
    with open(os.path.join(OUT, '12axes-ideologies.json'), 'w', encoding='utf-8') as f:
        json.dump(iraw, f, ensure_ascii=False, indent=1)
    for i, ide in enumerate(iraw):
        print(i, ide['name'], ide['stats'])


if __name__ == '__main__':
    sys.exit(main())
