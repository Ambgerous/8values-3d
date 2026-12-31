import sys, re
sys.path.insert(0, r'E:\deepseek工作区\8values-3d\tools')
import importlib.util
spec = importlib.util.spec_from_file_location('b', r'E:\deepseek工作区\8values-3d\tools\build_sea.py')
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
try:
    d = b.proxy_get('https://github.com/Ambgerous/8values-3d/actions').decode('utf-8', 'replace')
    print('page bytes:', len(d))
    for kw in ['Deploy to GitHub Pages', 'completed successfully', 'This run failed', 'in_progress', 'queued', 'Get started with GitHub Actions', 'Configure page']:
        print(kw, '->', kw.lower() in d.lower())
    hits = re.findall(r'"status":"(\w+)","conclusion":"(\w+)"', d)
    print('run statuses:', hits[:10])
except Exception as e:
    print('ERR', repr(str(e))[:300])
