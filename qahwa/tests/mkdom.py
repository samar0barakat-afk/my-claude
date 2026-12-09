import re
s=open('/home/claude/jk/domino.js').read()
names=re.findall(r'export (?:const|function) (\w+)',s)
s=s.replace('export ','')
out='// Client copy of domino.js (generated): the same rules, as window.DM.\nwindow.DM=(()=>{\n'+s+'return {'+','.join(names)+'};\n})();\n'
open('/home/claude/jk/v2/dom.js','w').write(out)
