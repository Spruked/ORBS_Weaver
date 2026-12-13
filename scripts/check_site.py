"""Validate page identity, authored maps, links, and the dedicated local preview."""
from pathlib import Path
import hashlib
import json
import sys
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen
from build_landing_map import Page

ROOT = Path(__file__).resolve().parents[1]


def main():
    pages = json.loads((ROOT / "src/page-definitions.json").read_text(encoding="utf-8"))
    routes = {page["route"] for page in pages}
    signatures, titles, count = set(), set(), 0
    for page in pages:
        source = (ROOT / page["source"]).read_text(encoding="utf-8")
        parsed = Page()
        parsed.feed(source)
        ids = [node["attrs"]["id"] for node in parsed.nodes if "id" in node["attrs"]]
        assert len(ids) == len(set(ids)), f'Duplicate IDs: {page["route"]}'
        assert sum(node["tag"] == "h1" for node in parsed.nodes) == 1
        title = next("".join(node["text"]).strip() for node in parsed.nodes if node["tag"] == "title")
        assert title not in titles, f'Duplicate document title: {title}'
        titles.add(title)
        body = next(node for node in parsed.nodes if node["attrs"].get("id") == "main")
        assert len(" ".join(body["text"]).strip()) > 250, f'No meaningful static content: {page["route"]}'
        assert f'data-page-id="{page["id"]}"' in source
        assert "styles.css?v=thread-pages-2" in source
        assert "Built with the Power of Web Weaver A product of Pro Prime Series AI LLC © 2026 Pro Prime Series AI LLC. All rights reserved." in source
        inventory = json.loads((ROOT / "src/page-maps" / (page["id"] + ".json")).read_text(encoding="utf-8"))
        canonical = "landing-page.json" if page["id"] == "home" else page["id"] + "-page.json"
        assert inventory == json.loads((ROOT / "orbs_vault_system/site_worlds/orbs-weaver" / canonical).read_text(encoding="utf-8"))
        assert inventory["page"]["route"] == page["route"]
        digest = hashlib.sha256(source.encode()).hexdigest()
        assert inventory["page"]["source_sha256"] == digest
        assert digest not in signatures
        signatures.add(digest)
        count += len(inventory["targets"])
        for node in parsed.nodes:
            attrs = node["attrs"]
            href = attrs.get("href", "")
            in_primary = any(parent["attrs"].get("id") == "primary-navigation" for parent in node["parents"])
            if in_primary and node["tag"] == "a":
                assert href in routes and not href.startswith("#"), f'Fragment primary nav: {href}'
            if href.startswith("#"):
                assert href[1:] in ids, f'Broken local anchor: {href}'
        if "--http" in sys.argv:
            with urlopen("http://127.0.0.1:4173" + page["route"], timeout=5) as response:
                assert response.status == 200
                assert response.read().decode("utf-8") == source
            # A second independent request checks server-side direct reload support.
            with urlopen("http://127.0.0.1:4173" + page["route"], timeout=5) as response:
                assert response.status == 200 and response.read().decode("utf-8") == source
        print(f'PASS {page["route"]}: distinct document, H1, navigation, footer, source hash, and {len(inventory["targets"])} targets')
    print(f'PASS {len(pages)} independent pages; {count} page-scoped targets')
    if "--http" in sys.argv:
        base = "http://127.0.0.1:4173"
        pending, crawled, evidence = ["/"], set(), []
        while pending:
            route = pending.pop(0)
            if route in crawled:
                continue
            with urlopen(base + route, timeout=5) as response:
                assert response.status == 200
                content = response.read().decode("utf-8")
            document = Page()
            document.feed(content)
            crawled.add(route)
            discovered = set()
            for node in document.nodes:
                href = node["attrs"].get("href", "")
                if node["tag"] != "a" or not href:
                    continue
                target = urlsplit(urljoin(base + route, href))
                if target.netloc != urlsplit(base).netloc:
                    continue
                if target.path in routes:
                    discovered.add(target.path)
                    if target.path not in crawled:
                        pending.append(target.path)
            evidence.append({"route": route, "status": 200, "page_id": next(node["attrs"]["data-page-id"] for node in document.nodes if node["tag"] == "html"), "title": next("".join(node["text"]).strip() for node in document.nodes if node["tag"] == "title"), "discoverable_page_links": sorted(discovered), "javascript_executed": False})
        assert crawled == routes, f'Undiscoverable pages: {routes - crawled}'
        site = json.loads((ROOT / "src/site-map.json").read_text(encoding="utf-8"))
        for page in pages:
            inventory = json.loads((ROOT / "src/page-maps" / (page["id"] + ".json")).read_text(encoding="utf-8"))
            for target in inventory["targets"]:
                assert target["page_id"] == page["id"] and target["route"] == page["route"]
                if "guidance_destination" in target:
                    assert site["targets"].get(target["guidance_destination"])
        print('PASS no-JavaScript crawl from / discovers all six pages through ordinary HTML links')
        print('PASS per-page targets and cross-page guidance destinations match the site route graph')
        if "--report" in sys.argv:
            report = {"scope": "Local HTTP and static crawl verification; not visual browser or full Orb Weaver manufacturing acceptance", "base_url": base, "pages": evidence, "direct_load_and_independent_reload": "passed_for_all_pages", "javascript_required_for_discovery": False, "mapped_targets": count, "page_map_ownership": "passed", "cross_page_guidance_definitions": "passed", "live_spatial_behavior": "browser_verification_pending"}
            path = ROOT / "docs/ROUTE_VERIFICATION.json"
            path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
            print('Saved docs/ROUTE_VERIFICATION.json')


if __name__ == "__main__":
    main()
