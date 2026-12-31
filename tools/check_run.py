import sys, re
sys.path.insert(0, r'E:\deepseek工作区\8values-3d\tools')
import importlib.util
spec = importlib.util.spec_from_file_location('b', r'E:\deepseek工作区\8values-3d\tools\build_sea.py')
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

def get(url):
    for attempt in range(4):
        try:
            return b.proxy_get(url).decode('utf-8', 'replace')
        except Exception as e:
            print('retry', attempt + 1, str(e)[:60])
    raise RuntimeError('unreachable: ' + url)

d = get('https://github.com/Ambgerous/8values-3d/actions')
runs = re.findall(r'/Ambgerous/8values-3d/actions/runs/(\d+)', d)
print('run ids found:', sorted(set(runs)))
if runs:
    rid = sorted(set(runs))[-1]
    p = get(f'https://github.com/Ambgerous/8values-3d/actions/runs/{rid}')
    print('run page bytes:', len(p))
    for kw in ['Create Pages site failed', 'Get Pages site failed', 'Resource not accessible', 'enablement',
               'deploy-pages', 'configure-pages', 'HttpError', 'failed', 'annotation']:
        idx = p.lower().find(kw.lower())
        if idx >= 0:
            print('---', kw, ':', re.sub(r'<[^>]+>', ' ', p[max(0, idx-150):idx+250])[:400].replace('\n', ' '))
