"""Converts chosen Nucleo Glass icons (24px, colored) into src/icons/glass.ts as [tag, attrs, children] nodes.
Ids are rewritten to short, icon-scoped names so several icons can share a page without clashes."""
import json, re, sys
import xml.etree.ElementTree as ET

ICONS = {  # name in the site: Nucleo Glass id
    "sparkle": "189", "magic-wand-sparkle": "155", "badge-sparkle": "195",
    "code-editor": "124", "window": "190", "rect-layout-grid": "163",
    "users": "171", "team": "75", "user-msg": "72",
    "location": "157", "sun": "107", "cloud-moon": "95",
}
SRC = "/Users/ethanhanderson/.nucleo/skills/glass/icons/{}.svg"
NS = "{http://www.w3.org/2000/svg}"

def node(el, idmap):
    tag = el.tag.replace(NS, "")
    attrs = {}
    for k, v in el.attrib.items():
        if k == "class":
            continue
        if k == "id":
            v = idmap[v]
        for old, new in idmap.items():
            v = v.replace(f"url(#{old})", f"url(#{new})")
        attrs[k] = v
    return [tag, attrs, [node(c, idmap) for c in el]]

out = {}
for name, nid in ICONS.items():
    root = ET.parse(SRC.format(nid)).getroot()
    ids = [e.attrib["id"] for e in root.iter() if "id" in e.attrib]
    idmap = {old: f"g-{name}-{i}" for i, old in enumerate(ids)}
    out[name] = [node(c, idmap) for c in root]

lines = [
    "// Generated from the Nucleo Glass family (24px, colored) through the Nucleo MCP install, by a one-off script.",
    "// Do not edit by hand. Colors come from CSS custom properties (--nc-gradient-*, --nc-light) set per badge tone.",
    "// Ids are icon-scoped, so each icon may appear once per page.",
    'import type { NucleoNode } from "./nucleo.ts";',
    "",
    "export type GlassName =",
    *[f'  | "{n}"' for n in ICONS],
    ";".rjust(1),
    "",
    "export const GLASS: Readonly<Record<GlassName, readonly NucleoNode[]>> = " + json.dumps(out, indent=2) + ";",
    "",
]
txt = "\n".join(lines).replace("\n;\n", ";\n")
open(sys.argv[1], "w").write(txt)
print("wrote", len(out))
