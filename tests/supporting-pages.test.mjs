import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${path}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
}

test("category hubs distinguish site-wide symptom links from their own guide lists", async () => {
  const registry = JSON.parse(await readFile("content/articles.json", "utf8"));
  const categories = new Set(registry.flatMap(a => [a.primary_category, ...a.secondary_categories]));
  for (const category of categories) {
    const response = await render("/" + category);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Browse symptoms across all systems/);
    const expected = registry.filter(a => a.primary_category === category || a.secondary_categories.includes(category));
    const cards = [...html.matchAll(/href="([^"]+)" data-analytics-event="guide_click" data-guide-context="category"/g)];
    assert.deepEqual(cards.map(m => m[1]), expected.map(a => "/" + a.primary_category + "/" + a.slug + "/"));
    if (category === "garage") assert.match(html, /smell musty.*water pooling under the water heater/);
  }
});

test("targeted symptom guidance is visible and appears in metadata without changing indexing", async () => {
  const examples = {
    moisture: "frost inside a freezer",
    discoloration: "particles in tap or bath water",
    clogging: "confirm a blockage",
    drainage: "a dishwasher that holds water",
    "electrical-behavior": "a room-wide outage",
    heat: "a room or appliance failing to cool"
  };
  for (const [slug, phrase] of Object.entries(examples)) {
    const response = await render("/symptoms/" + slug);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.match(/<meta name="description" content="([^"]+)"/)[1].includes(phrase));
    assert.ok(html.split("<main")[1].split("</main>")[0].includes(phrase));
    assert.ok(html.includes('rel="canonical" href="https://myhouseisdoingwhat.com/symptoms/' + slug + '/"'));
    assert.doesNotMatch(html, /noindex/);
  }
  const fallback = await render("/symptoms/airflow");
  assert.match(await fallback.text(), /Browse homeowner guides connected to airflow symptoms/);
});
