#!/bin/bash
cd "$(dirname "$0")"

python3 - <<'P'
import glob,os
head=open('src/00_head.html').read()
css=open('src/style.css').read() if os.path.exists('src/style.css') else ''
head=head.replace('/*CSS*/',css)
js=''.join(open(f).read()+'\n' for f in sorted(glob.glob('src/*.js')))
open('index.html','w').write(head+js+open('src/99_tail.html').read())
print('built',len(head)+len(js))
P
