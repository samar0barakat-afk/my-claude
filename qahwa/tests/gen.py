import re
def gen(src,dst):
    s=open(src).read()
    s=s.replace('import "jsr:@supabase/functions-js/edge-runtime.d.ts";\n','')
    s=s.replace('import { createClient } from "jsr:@supabase/supabase-js@2";','import { createClient } from "./mock.mjs";')
    s=s.replace('createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)','createClient("", "")')
    s=s.replace('\nasync function handle(','\nexport async function handle(')
    s=s[:s.index('Deno.serve(')]
    open(dst,'w').write(s)
gen('/home/claude/jk/index.ts','fn.ts'); gen('/home/claude/jk/tawla_index.ts','tawla_fn.ts'); gen('/home/claude/jk/meta.ts','meta_fn.ts'); gen('/home/claude/jk/domino_index.ts','domino_fn.ts'); gen('/home/claude/jk/cards/index.ts','cards_fn.ts'); gen('/home/claude/jk/social/index.ts','social_fn.ts')
