"""Test PLAY, stylistic sets and literal prefixes against each other."""

from pathlib import Path
import json, uharfbuzz as hb, sys

d = Path(__file__).resolve().parent / "out"


def test(name, skip=1):
    raw = (d / (name + ".txt")).read_text()
    s, _, t = raw.partition("T")
    font = hb.Font(hb.Face((d / (name + ".ttf")).read_bytes()))
    n = {"Facet": 513, "Slipstream": 385}[name]

    def render(i, mode):
        font.set_variations({"PLAY": i if mode == "axis" else n})
        b = hb.Buffer()
        b.add_str(raw if mode != "prefix" else s[: i + 1] + "T" + t)
        b.guess_segment_properties()
        feat = (
            {"ss03": True, **{f"ss{k + 4:02d}": 1 for k in range(10) if i >> k & 1}}
            if mode == "bits"
            else {}
        )
        hb.shape(font, b, feat)
        return [
            (i.codepoint, p.x_advance, p.x_offset, p.y_offset)
            for i, p in zip(b.glyph_infos, b.glyph_positions)
        ]

    steps = sorted(set(range(0, len(s), skip)) | {len(s) - 1})
    for i in steps:
        a = render(i, "axis")
        assert a == render(i, "prefix") == render(i, "bits"), (name, i)
    print(
        name,
        len(steps),
        "steps: PLAY == prefix == feature bits, including every position and advance.",
        flush=True,
    )


if __name__ == "__main__":
    for name in ["Facet", "Slipstream"]:
        test(name, int(sys.argv[1]) if len(sys.argv) > 1 else 1)
