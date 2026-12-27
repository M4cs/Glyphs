"""Test the entire Cut against the independent flight reference and its input."""

import sys, json
from pathlib import Path
import uharfbuzz as hb
import verify_flight as flight

out = Path(__file__).resolve().parent / "out"
data = json.loads((out / "SlipstreamCut.json").read_bytes())
m = data["meta"]
raw = (out / "Slipstream.txt").read_text()
f = hb.Font(hb.Face((out / "SlipstreamCut.ttf").read_bytes()))
flight.font = f
flight.m = m
flight.ref.m = m
codes = {int(g): (c, i) for i, row in enumerate(m["raw"]) for g, c in row.items()}


def render(i, text=raw, features=False):
    f.set_variations({"PLAY": 513 if features else i})
    b = hb.Buffer()
    b.add_str(text)
    b.guess_segment_properties()
    opts = (
        {"ss03": 1, **{f"ss{k + 4:02d}": 1 for k in range(10) if i & (1 << k)}}
        if features
        else {}
    )
    hb.shape(f, b, opts)
    return [
        (g.codepoint, p.x_advance, p.x_offset, p.y_offset)
        for g, p in zip(b.glyph_infos, b.glyph_positions)
    ]


def extract(positions):
    line = []
    for g, w, x, y in positions:
        if g in codes:
            c, row = codes[g]
            assert (w, x, y) == (
                0,
                (34 + (len(line) % 53) * 6 - 384) * 5,
                0,
            ) and row == len(line) // 53
            line.append(c)
    return "".join(line)


def test(stride=1):
    states = list(flight.states(flight.demo))
    assert len(states) == 385
    n = 0
    for i in sorted(
        set(range(0, 513, stride)) | {384, 395, 396, 402, 440, 458, 459, 512}
    ):
        if i < 396:
            flight.verify(flight.demo, i, states[min(i, 384)])
        a = render(i)
        b = render(i, features=True)
        assert a == b, i
        if i >= 396:
            u = max(0, min(1, (i - 413) / 27))
            offset = round(385 * u * u * (3 - 2 * u))
            got = extract(a)
            assert got == (raw[offset : offset + 477] if i < 459 else ""), (i, len(got))
            assert sum(w for _, w, x, y in a) == 1920
        n += 1
    changed = raw[:1] + "a" + raw[2:388] + "9" + raw[389:]
    assert (
        len(changed) == len(raw) and changed[388] != raw[388] and changed[1] != raw[1]
    )
    assert extract(render(402, changed)) == changed[:477]
    assert extract(render(440, changed)) == changed[385:862]
    different = raw[:1] + "b" * 384 + raw[385:]
    assert render(384, different) != render(384)
    assert extract(render(410, different)) == different[:477]
    assert (
        render(512, different) == render(512, raw)
        or extract(render(512, different)) == ""
    )
    assert render(513) == render(384)
    print(
        n,
        "clock positions match,",
        flight.totals[1],
        "3D spans verified. The reveal reads the altered command and coordinate.",
    )


if __name__ == "__main__":
    test(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
