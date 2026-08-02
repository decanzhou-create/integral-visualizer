import sys, re, os
html = sys.stdin.read()
for m in re.findall(r'/_next/static/[^"]+\.js', html):
    print(m)
print("---")
for m in re.findall(r'/_next/static/([^/]+)/', html):
    print("BUILD_ID from HTML:", m)
    break
items = os.listdir('/home/ubuntu/integral-visualizer/.next/static')
for item in items:
    if item != 'chunks' and item != 'css' and item != 'media':
        print("BUILD_ID from fs:", item)
