"""Inline styles.css and app.js into index.html.

The APK serves bundled assets through a WebView intercept; inlining
guarantees the interface and logic always load together, with no
separate file request that could fail or serve a stale copy.
Run after editing styles.css or app.js: python3 build_inline.py
"""
import re

html = open('index.html').read()
css = open('styles.css').read()
js = open('app.js').read()

html = re.sub(r'<link rel="stylesheet" href="styles\.css" />',
              '<style>\n' + css + '\n</style>', html)
html = re.sub(r'<style>\n.*?\n</style>',
              lambda m: '<style>\n' + css + '\n</style>', html, count=1, flags=re.S)
html = re.sub(r'<script src="app\.js"></script>',
              lambda m: '<script>\n' + js + '\n</script>', html)
html = re.sub(r'<script>\n.*?\n</script>\n</body>',
              lambda m: '<script>\n' + js + '\n</script>\n</body>', html, count=1, flags=re.S)
open('index.html', 'w').write(html)
print('inlined, index.html bytes:', len(html))
