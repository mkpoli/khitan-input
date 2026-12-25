"""Code points that West's tables give in another order than the Unicode chart.

KSS_Mappings.pdf, KSS_PUA_Mappings.txt and the Kane (2009) list set 各 at 18BE1 and 冬 at 18BE2. The
Unicode 18.0 chart and Noto Serif Khitan Small Script have 冬 at 18BE1 and 各 at 18BE2.
"""
SWAPPED = {"18BE1": "18BE2", "18BE2": "18BE1"}


def to_chart(codepoint: str) -> str:
    return SWAPPED.get(codepoint, codepoint)
