# Build dist/8values3d.exe (Node SEA) and smoke-test it.
# Requires: network proxy for postject download (Clash on 7897).
import json
import os
import shutil
import socket
import ssl
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(HERE)
DIST = os.path.join(PROJ, 'dist')
NODE = r'C:\Users\11302\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
PROXY = ('127.0.0.1', 7897)
SENTINEL = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2'


def proxy_get(url: str) -> bytes:
    from urllib.parse import urlparse
    u = urlparse(url)
    ctx = ssl.create_default_context()
    s = socket.create_connection(PROXY, timeout=30)
    s.sendall(f'CONNECT {u.hostname}:{u.port or 443} HTTP/1.1\r\nHost: {u.hostname}:{u.port or 443}\r\n\r\n'.encode())
    resp = b''
    while b'\r\n\r\n' not in resp:
        resp += s.recv(1024)
    if b' 200 ' not in resp.split(b'\r\n')[0]:
        raise RuntimeError('proxy tunnel failed: ' + resp.split(b'\r\n')[0].decode(errors='replace'))
    tls = ctx.wrap_socket(s, server_hostname=u.hostname)
    tls.sendall((f'GET {u.path} HTTP/1.1\r\nHost: {u.hostname}\r\nUser-Agent: build\r\nAccept: */*\r\nConnection: close\r\n\r\n').encode())
    data = b''
    while True:
        chunk = tls.recv(65536)
        if not chunk:
            break
        data += chunk
    tls.close()
    head, _, body = data.partition(b'\r\n\r\n')
    if b'chunked' in head.lower():
        out, rest = b'', body
        while True:
            line, _, rest = rest.partition(b'\r\n')
            size = int(line.split(b';')[0].strip(), 16)
            if size == 0:
                break
            out += rest[:size]
            rest = rest[size + 2:]
        return out
    return body


def fetch_postject(dest: str) -> str:
    """Download postject + its full dependency closure into dest/package/node_modules."""
    meta = json.loads(proxy_get('https://registry.npmjs.org/postject/latest').decode())
    version = meta['version']
    print(f'postject {version}')
    pkg_dir = os.path.join(dest, 'package')
    if os.path.isdir(pkg_dir):
        shutil.rmtree(pkg_dir)
    nm = os.path.join(pkg_dir, 'node_modules')

    def pick_version(doc, rng):
        import re
        versions = [v for v in doc.get('versions', {}) if re.match(r'^\d+\.\d+\.\d+', v)]
        m = re.match(r'^[\^~]?\s*(\d+)\.(\d+)\.(\d+)', rng)
        if m:
            major, minor, patch = map(int, m.groups())
            def ok(v):
                p = [int(x) for x in re.match(r'^(\d+)\.(\d+)\.(\d+)', v).groups()]
                if rng.startswith('^'):
                    return p[0] == major and (p[1], p[2]) >= (minor, patch)
                if rng.startswith('~'):
                    return p[0] == major and p[1] == minor and p[2] >= patch
                return p == [major, minor, patch]
            cand = [v for v in versions if ok(v)]
            if cand:
                return cand[-1]
        if re.match(r'^\d+\.\d+\.\d+$', rng) and rng in versions:
            return rng
        return doc.get('dist-tags', {}).get('latest')

    def install(name, want_version, root):
        from urllib.parse import quote
        doc = json.loads(proxy_get(f'https://registry.npmjs.org/{quote(name, safe="@/")}')
                         .decode())
        resolved = pick_version(doc, want_version)
        if not resolved:
            raise RuntimeError(f'cannot resolve {name}@{want_version}')
        meta = doc['versions'][resolved]
        tgz_path = os.path.join(dest, 'dep.tgz')
        open(tgz_path, 'wb').write(proxy_get(meta['dist']['tarball']))
        target = os.path.join(root, name)
        os.makedirs(target, exist_ok=True)
        with tarfile.open(tgz_path, 'r:gz') as t:
            for member in t.getmembers():
                if member.isfile() or member.isdir():
                    parts = member.path.split('/', 1)
                    if len(parts) == 2 and parts[0] == 'package':
                        member.path = parts[1]
                        t.extract(member, target)
        print('installed', name + '@' + resolved)
        for dep, rng in (meta.get('dependencies') or {}).items():
            sub = os.path.join(target, 'node_modules')
            os.makedirs(sub, exist_ok=True)
            install(dep, rng, sub)

    tgz_path = os.path.join(dest, 'postject.tgz')
    open(tgz_path, 'wb').write(proxy_get(meta['dist']['tarball']))
    os.makedirs(nm, exist_ok=True)
    with tarfile.open(tgz_path, 'r:gz') as t:
        t.extractall(pkg_dir)
    for dep, rng in (meta.get('dependencies') or {}).items():
        install(dep, rng, nm)
    cli = os.path.join(pkg_dir, 'package', 'dist', 'cli.js')
    if not os.path.exists(cli):
        raise FileNotFoundError('postject cli.js not found after extraction')
    return cli


def run(cmd, cwd=None, check=True):
    print('>', ' '.join(cmd))
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if r.stdout.strip():
        print(r.stdout.strip()[:2000])
    if r.returncode != 0 and check:
        raise RuntimeError(f'command failed ({r.returncode}): {r.stderr[:2000]}')
    return r


def smoke_test(exe: str):
    port = 8899
    proc = subprocess.Popen([exe, '--port', str(port), '--no-open'],
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    try:
        ok = False
        for _ in range(40):
            time.sleep(0.25)
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}/', timeout=2) as r:
                    body = r.read().decode('utf-8', 'replace')
                    if '8values' in body or '12Axes' in body or '<html' in body.lower():
                        ok = True
                        break
            except Exception:
                continue
        assert ok, 'server did not serve index.html'
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/assets/data-12axes.js', timeout=3) as r:
            n = len(r.read())
        print(f'smoke test OK: index served, data-12axes.js {n} bytes')
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


def main():
    os.makedirs(DIST, exist_ok=True)
    # 1. SEA blob
    run([NODE, '--experimental-sea-config', 'sea-config.json'], cwd=PROJ)
    blob = os.path.join(DIST, 'sea-prep.blob')
    assert os.path.exists(blob), 'sea blob missing'
    # 2. work in an ASCII-safe temp dir (postject fails on non-ASCII paths)
    work = os.path.join(tempfile.gettempdir(), 'sea-build')
    if os.path.isdir(work):
        shutil.rmtree(work)
    os.makedirs(work)
    # The DSH-bundled node.exe is custom-built without the SEA fuse; use an
    # official node.exe (which embeds NODE_SEA_FUSE_...) as the base binary.
    base = os.path.join(work, 'node-official.exe')
    if not os.path.exists(base):
        data = None
        for ver in ('v24.22.3', 'v24.11.0', 'v24.10.0'):
            try:
                data = proxy_get(f'https://nodejs.org/dist/{ver}/win-x64/node.exe')
                print('downloaded official node', ver, ':', len(data), 'bytes')
                break
            except Exception as e:
                print('nodejs.org', ver, 'failed:', e)
        if data is None:
            previous = os.path.join(PROJ, 'dist', '8values3d.exe')
            if os.path.exists(previous):
                print('cannot download official node; using existing dist/8values3d.exe as base')
                data = open(previous, 'rb').read()
            else:
                raise RuntimeError('cannot download official node.exe')
        open(base, 'wb').write(data)
    exe = os.path.join(work, '8values3d.exe')
    shutil.copyfile(base, exe)
    print('base binary:', os.path.getsize(exe), 'bytes')
    # 3. reuse postject if it is already cached, otherwise fetch it
    cached_cli = os.path.join(DIST, 'package', 'package', 'dist', 'cli.js')
    if os.path.exists(cached_cli):
        pj = cached_cli
        print('using cached postject:', pj)
    else:
        pj = fetch_postject(DIST)
    # 4. inject (paths copied into the ASCII workdir)
    blob_w = os.path.join(work, 'sea-prep.blob')
    shutil.copyfile(blob, blob_w)
    run([NODE, pj, exe, 'NODE_SEA_BLOB', blob_w, '--sentinel-fuse', SENTINEL, '--overwrite'], cwd=work)
    final = os.path.join(DIST, '8values3d.exe')
    shutil.copyfile(exe, final)
    print('injected blob; final size:', os.path.getsize(final), 'bytes')
    # 5. smoke test
    smoke_test(final)
    print('BUILD OK ->', final)


if __name__ == '__main__':
    sys.exit(main())
