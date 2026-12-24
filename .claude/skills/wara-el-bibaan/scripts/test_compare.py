#!/usr/bin/env python3
"""Check compare.py on a short made-up text with planted mistakes. Run: python3 test_compare.py"""
from compare import compare, report, spoken_text, tokenize

SCRIPT = """# تجربة
[النبرة: هادية]
> ملاحظة مش بتتقال
في سنة ألف وتسعمية تسعة وخمسين، تسعة أصحاب طلعوا رحلة على الجبل.
الجو كان برد أوي، والثلج مغطي كل حاجة.
بالليل سمعوا صوت غريب جنب الخيمة، ومحدش فيهم عرف ده إيه.
المُرشد قال لهم يفضلوا جوه، بس هما ما سمعوش الكلام.
## المصادر
ده مش بيتقال
"""
# Planted: "أوي" dropped, "فجأة" added, "الخيمة" said as "العربية".
# Must not be flagged: 1959, ٩, hamzas, diacritics, ة/ه, "ماسمعوش" in one word.
HEARD = """في سنه 1959 ٩ اصحاب طلعوا رحله علي الجبل الجو كان برد والثلج مغطي كل حاجه
بالليل فجأة سمعوا صوت غريب جنب العربية ومحدش فيهم عرف ده ايه المرشد قال لهم يفضلوا جوه بس هما ماسمعوش الكلام"""


def keys(text):
    return [w["key"] for w in tokenize([(t, None, None) for t in text.split()])]


def main():
    for text, expected in [
        ("ألف وتسعمية تسعة وخمسين", ["1959"]), ("تلات تلاف وميتين", ["3200"]), ("3 آلاف", ["3000"]),
        ("ألفين وستة وعشرين", ["2026"]), ("مية وخمسة", ["105"]), ("١٬٩٥٩", ["1959"]),
        ("مليون وميتين ألف", ["1200000"]), ("سبعمية ألف", ["700000"]), ("و 1959", ["و1959"]),
        ("وتسعة", ["و9"]), ("بخمسة", ["ب5"]), ("تلاتة أربعة", ["3", "4"]), ("خمسة وستة", ["5", "و6"]),
        ("واحد وعشرين", ["21"]), ("تلاتة وتلاتين", ["33"]), ("عشرين وتلاتين", ["20", "و30"]),
        ("ولد وبنت", ["ولد", "وبنت"]),
    ]:
        assert keys(text) == expected, (text, keys(text), expected)

    heard = [{"word": w, "start": i * 0.5, "end": i * 0.5 + 0.4} for i, w in enumerate(HEARD.split())]
    result = compare(spoken_text(SCRIPT), heard)
    print(report(*result))
    found = [(r["kind"], r["written"], r["heard"]) for r in result[0]]
    assert found == [("ناقص", "أوي،", ""), ("زيادة", "", "فجأة"), ("مختلف", "الخيمة،", "العربية")], found
    print("OK")


if __name__ == "__main__":
    main()
