# the photos that Wikimedia Commons would not serve that day were replaced with free ones from Pexels and the Library of Congress.
# run from the build dir: reads ../alt/, writes ../im/*.jpg and adds the source lines to ../meta.json
import json,os
from PIL import Image,ImageOps,ImageFilter
Image.MAX_IMAGE_PIXELS=None
X="https://www.pexels.com/photo/"
P={ # key: file, page, photographer (when known)
"p_window":("win_a","snowy-wooden-house-during-snowfall-at-night-4969846","Maria Orlova"),"p_cabin":("win_b","house-on-snow-covered-ground-7451146",""),
"p_room":("hall_a","open-door-in-a-dark-room-18968224",""),"p_door":("hall_d","an-open-wooden-door-in-a-dark-room-4107748",""),"p_corr":("hall_c","light-in-the-end-of-corridor-5258512",""),
"p_sardinia":("sar_a","grayscale-photo-of-abandoned-house-5281001","Francesco Ungaro"),
"p_truck1":("trk_c","view-of-an-abandoned-rusty-truck-14945987",""),"p_truck2":("trk_d","old-and-rusty-abandoned-truck-in-forest-10106743",""),
"p_bunk":("bed_d","cozy-vintage-room-with-bunk-beds-and-warm-lighting-39409309",""),"p_bed":("bed_b","vintage-bedroom-interior-15501683",""),"p_bedr":("bed_a","old-abandoned-mansion-somewhere-in-belgium-17708712",""),
"p_hat1":("hat_a","man-in-hat-near-road-in-darkness-10706004",""),"p_hat2":("hat_b","man-standing-at-night-in-front-of-light-streak-10469799",""),
"p_noir":("noir_a","photo-of-man-holding-his-hat-7299454",""),
"p_fuse1":("fz_a","an-old-electrical-panel-with-several-switches-and-wires-27862199",""),"p_fuse2":("fuse_a","a-fuse-box-in-an-abandoned-building-12380719","Swastik Arora"),
"p_toy":("toy_a","festive-christmas-train-with-bokeh-lights-41444462","Kimberly Alves"),"p_sofa":("xrm_c","your-granny-lives-here-15703408",""),
"p_stair":("stair_b","dimly-lit-wooden-staircase-with-shadows-34888409","Alexander Mass"),"p_phone":("phA","vintage-rotary-phone-on-dark-table-36650036","Optical Chemist"),
"p_curtain":("cur_a","a-window-with-curtains-in-the-dark-28096057","Kosart Studio"),"p_bulb":("bulb_b","yellow-bulb-1556704","Daniel Reche"),
"p_bwin1":("bwin_a","close-up-shot-of-a-broken-window-12641791","Erik Mclean"),"p_bwin2":("bwin_c","window-in-an-abandoned-building-10320596",""),
"p_lad1":("lad_a","brown-wooden-ladder-996127",""),"p_lad2":("lad_b","wooden-ladder-leaning-against-small-steel-car-parking-shed-in-backyard-27164947",""),
"p_barrel":("bar_b","a-close-up-shot-of-a-downspout-5940870",""),"p_type":("type_c","close-up-photo-of-vintage-typewriter-1425146",""),
"p_mist":("mist_e","misty-forest-mountainscape-with-dense-fog-34169628",""),"p_gren":("gren_a","ammunition-and-granade-5548249",""),
"p_news":("news_d","stack-of-newspapers-in-black-and-white-41581824","Ralf Ruppert"),"p_coin":("coin_b","a-bunch-of-silver-coins-in-close-up-photography-9316983",""),
"p_burnbook":("burn_b","burned-book-in-a-forest-18959416",""),"p_xray":("sk_c","medical-images-of-the-backbone-5723877","cottonbro studio"),
"p_env":("env_a","a-pen-on-an-envelope-6830895","cottonbro studio"),"p_letters":("env_b","letters-on-the-table-5207627",""),"p_dirt":("dirt_a","shovel-on-pile-of-soil-11573789","Alfo Medeiros"),
}
PD=("ملكية عامة","https://www.loc.gov/rr/print/res/rights.html")
L={ # key: file, crop box as fractions, title, author, page
"l_coal":("scotts_m",(.03,.04,.97,.96),"Old coal trucks and tipple in background in abandoned mining town, Jere, West Virginia (1938)","Marion Post Wolcott","https://www.loc.gov/resource/fsa.8a39268/"),
"l_ellis":("ell_m",(.10,.17,.495,.84),"The gateway of America - Immigrants landing from barge at Ellis Island, N.Y. (1916)","Keystone View Company","https://www.loc.gov/item/2002714697"),
"l_xtree":("xtree_m",(.06,.12,.93,.51),"Dickey Christmas tree (National Photo Company)","National Photo Company","https://www.loc.gov/resource/npcc.28577"),
"l_muss":("muss_m",(.04,.03,.93,.96),"Benito Mussolini (1924)","Bain News Service","https://www.loc.gov/item/2014717611"),
"l_smith":("smib_m",(0,0,1,1),"Smithsonian Institution \"Castle\", Washington, D.C.","Carol M. Highsmith","https://www.loc.gov/resource/highsm.15451/"),
"l_smith2":("smi_a",(0,0,1,1),"Smithsonian Castle Aerial, Washington, D.C.","Carol M. Highsmith","https://www.loc.gov/resource/highsm.04863/"),
}
FLIP={"p_door","p_noir"} # mirrored so that the titles on the right stay on the dark side
M=json.load(open("../meta.json"))
def put(k,f,box=(0,0,1,1)):
    p=next(q for q in(f"../alt/{f}.jpg",f"../alt/{f}.tif") if os.path.exists(q));im=Image.open(p).convert("RGB");w,h=im.size
    im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)));im.thumbnail((2600,4000),Image.LANCZOS)
    if f.endswith("_m") and f!="smib_m":im=ImageOps.autocontrast(im,cutoff=(2,.5))
    if k in FLIP:im=ImageOps.mirror(im)
    if k=="p_truck1": # the lettering on the door names another place: blur it
        w,h=im.size;b=(int(.33*w),int(.447*h),int(.645*w),int(.60*h));m=Image.new("L",im.size,0);m.paste(255,b);im.paste(im.filter(ImageFilter.GaussianBlur(26)),(0,0),m.filter(ImageFilter.GaussianBlur(9)))
    im.save(f"../im/{k}.jpg",quality=93)
for k,(f,s,a) in P.items():
    put(k,f);M[k]=dict(title=s.rsplit("-",1)[0].replace("-"," ").capitalize()+" ("+s.rsplit("-",1)[1]+")",artist=a or "Pexels",lic="Pexels License",licurl="https://www.pexels.com/license/",page=X+s+"/")
for k,(f,b,t,a,u) in L.items():
    put(k,f,b);M[k]=dict(title=t,artist=a,lic=PD[0],licurl=PD[1],page=u)
json.dump(M,open("../meta.json","w"),ensure_ascii=False);print(len(P)+len(L),"photos ready")
