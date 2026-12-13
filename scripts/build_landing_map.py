"""Compile authored page documents into canonical per-page maps and a site route graph."""
from html.parser import HTMLParser
from html import escape
from pathlib import Path
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.nodes = []

    def handle_starttag(self, tag, attrs):
        node = {"tag": tag, "attrs": dict(attrs), "text": [], "parents": self.stack.copy()}
        self.nodes.append(node)
        if tag not in {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i]["tag"] == tag:
                self.stack = self.stack[:i]
                break

    def handle_data(self, text):
        for node in self.stack:
            node["text"].append(text)


def build_page(page_definition):
    path = ROOT / page_definition["source"]
    html = path.read_text(encoding="utf-8-sig")
    page = Page()
    page.feed(html)
    runtime_ids = {"orb-root", "orb-speech-bubble", "orb-announcement"}
    kinds = {"a": "navigation", "button": "control", "select": "input", "label": "label", "summary": "disclosure", "section": "section", "article": "content_group", "form": "form", "header": "landmark", "footer": "landmark", "nav": "navigation_group", "main": "landmark", "details": "disclosure_group"}
    records, zones, seen = [], [], set()
    for node in page.nodes:
        attrs, tag = node["attrs"], node["tag"]
        if "data-orb-zone" in attrs:
            zones.append({"id": attrs["data-orb-zone"], "locator": '[data-orb-zone="' + attrs["data-orb-zone"] + '"]', "purpose": "Layout space for autonomous presence and visitor-control clearance"})
        identity = attrs.get("id")
        if not identity or identity in runtime_ids:
            continue
        if identity in seen:
            raise ValueError(f"Duplicate identity: {identity}")
        seen.add(identity)
        kind = kinds.get(tag, "heading" if re.match(r"h[1-6]$", tag) else "content")
        text = " ".join(" ".join(node["text"]).split())
        name = attrs.get("aria-label") or text or identity.replace("-", " ")
        section = next((p["attrs"]["id"] for p in reversed(node["parents"]) if p["tag"] in {"section", "header", "footer"} and "id" in p["attrs"]), "landing")
        purpose = attrs.get("data-purpose") or {"heading": "Orient visitors to this topic", "content": "Explain the mapped topic", "navigation": "Navigate to the named page destination", "control": "Invoke this visitor-controlled action", "input": "Select the visitor's business context", "disclosure": "Reveal or collapse the associated answer"}.get(kind, "Organize the associated page content")
        record = {"id": identity, "page_id": page_definition["id"], "route": page_definition["route"], "section": section, "kind": kind, "purpose": purpose, "semantic_description": name[:600], "concepts": identity.split("-"), "locator": "#" + identity, "allowed_actions": ["point"], "inventory_status": "inventoried", "runtime_readiness": "requires_live_verification"}
        if tag in {"a", "button", "select", "summary"}:
            record["allowed_actions"].append("focus")
        if attrs.get("href", "").startswith("#"):
            record["destination"] = attrs["href"][1:]
        elif attrs.get("href", "").startswith("/"):
            record["destination_route"] = attrs["href"].split("#")[0]
        if "data-guidance" in attrs:
            record["guidance_destination"] = attrs["data-guidance"]
        record["state_dependencies"] = [p["attrs"]["id"] for p in node["parents"] if p["tag"] == "details" and "id" in p["attrs"]]
        records.append(record)
    for record in records:
        for key in ("destination",):
            if key in record and record[key] not in seen:
                raise ValueError(f"Missing destination: {record[key]}")
    by_id = {r["id"]: r for r in records}
    def annotate(match):
        tag, attrs, identity = match.group(1), match.group(2), match.group(3)
        if identity not in by_id:
            return match.group(0)
        attrs = re.sub(r'\sdata-orb-(?:target|purpose|description)="[^"]*"', '', attrs)
        record = by_id[identity]
        return f'<{tag}{attrs} data-orb-target="{identity}" data-orb-purpose="{escape(record["purpose"], quote=True)}" data-orb-description="{escape(record["semantic_description"], quote=True)}">'
    html = re.sub(r'<([a-z][a-z0-9]*)(\s[^>]*?\bid="([^"]+)"[^>]*)>', annotate, html)
    path.write_text(html, encoding="utf-8", newline="\n")
    critical = [identity for identity in ["hero-title", "demo-title", "audience-title", "deliverables-title", "process-title", "start-title", "brief-create", page_definition["id"] + "-page-title"] if identity in seen]
    document = {"schema_version": "1.1", "site_world_version": "pages-2.0", "authority": "orbs_vault_system", "scope": "Public page inventory; not commercial approval or manufacturing evidence", "page": {**page_definition, "commercial_next_step": "Scope and owner approval before future checkout", "source_sha256": hashlib.sha256(html.encode()).hexdigest()}, "spatial_policy": {"minimum_diameter": 80, "maximum_diameter": 200, "clearance": 12, "geometry": "Live DOM rectangles; never persisted screen coordinates", "critical_targets": critical, "reduced_motion": "No ambient travel; preserve ordinary navigation and target emphasis"}, "presence_zones": zones, "targets": records}
    output = json.dumps(document, ensure_ascii=False, indent=2) + "\n"
    filename = "landing-page.json" if page_definition["id"] == "home" else page_definition["id"] + "-page.json"
    canonical = ROOT / "orbs_vault_system/site_worlds/orbs-weaver" / filename
    canonical.parent.mkdir(parents=True, exist_ok=True)
    canonical.write_text(output, encoding="utf-8")
    public = ROOT / "src/page-maps" / (page_definition["id"] + ".json")
    public.parent.mkdir(parents=True, exist_ok=True)
    public.write_text(output, encoding="utf-8")
    if page_definition["id"] == "home":
        (ROOT / "src/landing-map.json").write_text(output, encoding="utf-8")
    print(f'{page_definition["route"]}: {len(records)} targets, {len(zones)} presence zones')
    return document


def main():
    pages = json.loads((ROOT / "src/page-definitions.json").read_text(encoding="utf-8"))
    documents = [build_page(page) for page in pages]
    routes = {page["route"] for page in pages}
    target_routes = {}
    for document in documents:
        for target in document["targets"]:
            target_routes.setdefault(target["id"], []).append({"page_id": target["page_id"], "route": target["route"]})
    for document in documents:
        for target in document["targets"]:
            if "guidance_destination" in target and target["guidance_destination"] not in target_routes:
                raise ValueError(f'Unknown guidance destination: {target["guidance_destination"]}')
            if "destination_route" in target and target["destination_route"] not in routes:
                raise ValueError(f'Unknown page route: {target["destination_route"]}')
    site = {"version": "pages-2.0", "pages": pages, "targets": target_routes}
    payload = json.dumps(site, ensure_ascii=False, indent=2) + "\n"
    (ROOT / "src/site-map.json").write_text(payload, encoding="utf-8")
    (ROOT / "orbs_vault_system/site_worlds/orbs-weaver/site-map.json").write_text(payload, encoding="utf-8")
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sitemap += "\n".join(f'  <url><loc>https://www.orbsweaver.com{page["route"]}</loc></url>' for page in pages)
    (ROOT / "sitemap.xml").write_text(sitemap + "\n</urlset>\n", encoding="utf-8")


if __name__ == "__main__":
    main()
