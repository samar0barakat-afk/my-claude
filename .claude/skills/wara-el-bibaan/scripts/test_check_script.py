#!/usr/bin/env python3
"""Run: python3 test_check_script.py"""
from check_script import problems

CLEAN = "# بداية\n> على الشاشة: خريطة\nالطيارة اختفت. ومحدش رد.\n[وقفة]\nكانت فين؟\n## المصادر\nلم يتم\n"
assert problems(CLEAN)[2] == [], problems(CLEAN)
BAD = ("لم يتم العثور على الطيارة.\nزي ما انتوا شايفين، البحر واسع.\nنشوفكم الحلقة الجاية.\n" + "كلمة " * 30 + ".\n")
kinds = [k for k, _ in problems(BAD)[2]]
assert kinds == ["فصحى", "محتاج الصورة", "ذكر الحلقة الجاية", "جملة طويلة"], kinds
assert problems("كلمة. " * 1700)[2][0][0] == "الطول"
print("OK")
