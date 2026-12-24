# فيديو حلقة إنفيلد (نسخة الصور الواقعية)

- `scenes.js`: كل المشاهد بالتوقيت، والصورة المصغّرة (`thumb()`).
- `prep.py` و`prep2.py` و`cut.py`: تلوين الصور، وقص الكرسي وبكرات المسجل.
- `cut2.py` و`cut3.py`: ضل البنت الطايرة، والبنت من ضهرها، وضل الراجل بالبرنيطة. ضل البنت الطايرة مرسوم على وقفة الصورة الأصلية، من غير ملامح.
- `subs.json`: الترجمة بتوقيت `output/enfield-final.wav`. `credits.json`: أسماء المصورين والرخص.
- `sfx.py`: مؤثرات بسيطة معمولة بالكود (خبط، جر كرسي، كاميرا) وتركيب الموسيقى تحت الصوت النهائي. الموسيقى بتوطى مع الكلام، وبتسكت قبل اللحظات المهمة.
- `dark_events.py` بيوزّع الرنّات في سكتات الكلام، و`dark.py A 0 396.2` بيعمل الموسيقى النهائية: جو غامض ورنّات زجاجية، أصلية بالكود ومن غير AI. النسخة الأولى (بيانو) اترفضت.
- `mk.js` و`run.sh`: التصيير بـ Playwright و ffmpeg. النسخة الأولى (الرسومات) موجودة في تاريخ git.
- الخطوط: Reem Kufi و Cairo من npm (`@fontsource`)، رخصة SIL OFL 1.1.
- مفيش أي صورة AI. الصور الأصلية مش محفوظة هنا، وروابطها في الجدول. كلها اتعدلت ألوانها واتقصت.
- صورة جرين ستريت هي الشارع، مش البيت نفسه. مشاهد الكرسي والبنت وضل الراجل متركبة، ومكتوب عليها «مشهد تخيلي».

## جدول مصادر الصور

| الوقت | الصورة | المصور | الرخصة | المصدر | AI؟ |
|---|---|---|---|---|---|
| 0:00، 0:26، 1:24، 1:27، 4:17، 5:18، 6:22، 6:25 | Ghostly hallway - Flickr - BarelyFitz.jpg | Patrick Fitzgerald | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Ghostly_hallway_-_Flickr_-_BarelyFitz.jpg) | لأ |
| 0:04، 3:38، 6:29 | Alone (439212538).jpg | musicalwds | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Alone_(439212538).jpg) | لأ |
| 0:08 | Dark Hallway.jpg | Adammoore426 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](https://commons.wikimedia.org/wiki/File:Dark_Hallway.jpg) | لأ |
| 0:08، 3:34، 3:46، 4:29، 6:10 | Toward The Light.jpg | Capture Queen | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Toward_The_Light.jpg) | لأ |
| 0:13، 5:57 | Night Drift (353364107).jpg | daryl_mitchell | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Night_Drift_(353364107).jpg) | لأ |
| 0:14، 2:24، 2:58، 5:49 | A man adjusting an old typewriter closeup.jpg | Shixart1985 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:A_man_adjusting_an_old_typewriter_closeup.jpg) | لأ |
| 0:18، 0:32، 0:42، 1:42، 1:57، 2:09، 2:17، 2:26، 4:04، 4:46، 4:53، 5:41، 5:47، 5:52، 6:14، 6:17 | Old wornout wall by Henry Söderlund.jpg | Henry Söderlund | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Old_wornout_wall_by_Henry_S%C3%B6derlund.jpg) | لأ |
| 0:18، 0:32، 0:42، 2:09، 2:17، 2:26، 4:53، 5:41، 5:47، 5:52، 6:14، 6:17 | Chair 2020 P01.jpg | Fallaner | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](https://commons.wikimedia.org/wiki/File:Chair_2020_P01.jpg) | لأ |
| 0:22، 0:32، 0:42، 2:39، 4:53، 5:52، 6:17 | Nikon camera with a Nikkor-S Auto 50mm lens, Deutsches Museum.jpg | Wilfredo Rodríguez | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:Nikon_camera_with_a_Nikkor-S_Auto_50mm_lens,_Deutsches_Museum.jpg) | لأ |
| 0:22، 0:32، 0:42، 1:01، 1:13، 1:20، 1:30، 1:34، 1:37، 2:41، 2:46، 3:34، 3:46، 4:02، 4:25، 4:29، 4:53، 4:56، 5:52، 6:10، 6:17 | Urbexing.jpg | Wendelin Jacober | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:Urbexing.jpg) | لأ |
| 0:22، 2:41، 2:46، 4:56 | No, Heaven's Not a Place that You go When you Die (4654314621).jpg | Alex Bellink | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:No,_Heaven%27s_Not_a_Place_that_You_go_When_you_Die_(4654314621).jpg) | لأ |
| 0:28، 6:00 | 2 eyes (6099161640).jpg | Jennifer Balaco | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:2_eyes_(6099161640).jpg) | لأ |
| 0:32، 0:42، 3:15، 4:53، 5:52، 6:17 | Uher Report Monitor 4200.jpg | Zlois | [CC BY-SA 3.0 de](https://creativecommons.org/licenses/by-sa/3.0/de/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:Uher_Report_Monitor_4200.jpg) | لأ |
| 0:46، 6:07 | 053 366 - Full moon (24836944679).jpg | thelittleone417 | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:053_366_-_Full_moon_(24836944679).jpg) | لأ |
| 0:51 | Gilbert Street 1977 spc.jpg | Wasted Time R | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | [Commons](https://commons.wikimedia.org/wiki/File:Gilbert_Street_1977_spc.jpg) | لأ |
| 0:55، 0:58، 4:13 | Green Street, Brimsdown - geograph.org.uk - 1828742.jpg | Martin Addison | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Green_Street,_Brimsdown_-_geograph.org.uk_-_1828742.jpg) | لأ |
| 1:49 | A man walking at night - London, England - Black and white street photography (30945945326).jpg | Giuseppe Milo | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:A_man_walking_at_night_-_London,_England_-_Black_and_white_street_photography_(30945945326).jpg) | لأ |
| 1:51، 5:27 | End of Work (49007891821).jpg | Raphael Panhuber | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:End_of_Work_(49007891821).jpg) | لأ |
| 2:00 | Belgien lost Place.jpg | Wendelin Jacober | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:Belgien_lost_Place.jpg) | لأ |
| 2:03، 2:06، 5:43 | Morris Minor police car (26794120994).jpg | Thomas's Pics | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Morris_Minor_police_car_(26794120994).jpg) | لأ |
| 2:29 | News block (36336529835).jpg | Loco Steve | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:News_block_(36336529835).jpg) | لأ |
| 2:31، 5:04 | Nikon F - 1971 - (22878744500).jpg | madras91 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Nikon_F_-_1971_-_(22878744500).jpg) | لأ |
| 2:34 | Colorful marbles (21447639398).jpg | StockyPics | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:Colorful_marbles_(21447639398).jpg) | لأ |
| 2:49 | Uher1.jpg | Huhu | [ملكية عامة](https://commons.wikimedia.org/wiki/File:Uher1.jpg) | [Commons](https://commons.wikimedia.org/wiki/File:Uher1.jpg) | لأ |
| 2:52 | Uher Report Monitor 4000 (31591411977).jpg | Richard Ash | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Uher_Report_Monitor_4000_(31591411977).jpg) | لأ |
| 3:01 | Eldon Terrace at night - geograph.org.uk - 7814251.jpg | Neil Owen | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Eldon_Terrace_at_night_-_geograph.org.uk_-_7814251.jpg) | لأ |
| 3:07 | Hallway in low-light.jpg | Rjs2004isawesome | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](https://commons.wikimedia.org/wiki/File:Hallway_in_low-light.jpg) | لأ |
| 3:11، 4:36 | Curtain light.JPG | Christoph Michels | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) | [Commons](https://commons.wikimedia.org/wiki/File:Curtain_light.JPG) | لأ |
| 3:21، 3:52، 5:11 | UHER SG560 Royal.jpg | Niels Persson / Anselm Rapp | [CC BY-SA 3.0 de](https://creativecommons.org/licenses/by-sa/3.0/de/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:UHER_SG560_Royal.jpg) | لأ |
| 3:34، 3:46، 4:04 | Shadow of a man with a hat.jpg | Falling Outside The Normal Moral Constraints | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Shadow_of_a_man_with_a_hat.jpg) | لأ |
| 3:55، 3:58 | G.E.C. AM radio with bass & treble, encased in wood.jpg | Amitbalani | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:G.E.C._AM_radio_with_bass_%26_treble,_encased_in_wood.jpg) | لأ |
| 4:09، 5:38 | Single Bed, Single Chair (8337895099).jpg | Jonathan Haeber | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Single_Bed,_Single_Chair_(8337895099).jpg) | لأ |
| 4:21 | Abandoned migrant camp, Davis, CA 1980 (14916670822).jpg | angrylambie1 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Abandoned_migrant_camp,_Davis,_CA_1980_(14916670822).jpg) | لأ |
| 5:31 | Green Street - geograph.org.uk - 1828764.jpg | Martin Addison | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [Commons](https://commons.wikimedia.org/wiki/File:Green_Street_-_geograph.org.uk_-_1828764.jpg) | لأ |
