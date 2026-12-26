"""Code points that the BabelStone tables give in another order than the Unicode chart.

KSS_Mappings.pdf (2020-03-24), KSS_PUA_Mappings.txt (2020-03-24) and the Kane (2009) list (2020-03-26)
set 各 at 18BE1 and 冬 at 18BE2. The Unicode charts of 13.0, 16.0 and 18.0 and Noto Serif Khitan Small
Script have 冬 at 18BE1 and 各 at 18BE2.
"""
SWAPPED = {"18BE1": "18BE2", "18BE2": "18BE1"}


def to_chart(codepoint: str) -> str:
    return SWAPPED.get(codepoint, codepoint)
