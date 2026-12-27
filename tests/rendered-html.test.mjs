import assert from "node:assert/strict";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${path}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
}

test("homepage renders product content and metadata", async () => {
  const response = await render(); const html = await response.text();
  assert.equal(response.status, 200);
  if (process.env.NEXT_PUBLIC_HOME_VARIANT === "explorer") {
    assert.match(html, /Your House Is Doing <em>WHAT\?<\/em>/);
    assert.match(html, /Explore Your House/);
    if (process.env.NEXT_PUBLIC_HOUSE_EXPLORER_VISUAL === "detailed") {
      assert.match(html, /data-house-visual="detailed"/);
      assert.match(html, /data-house-motion="subtle-zoom"/);
      assert.match(html, /src="\/images\/house-explorer-detailed\.webp"/);
      assert.match(html, /width="1536" height="1024"/);
      assert.match(html, /Tap an area of the house to explore common problems\./);
      assert.equal((html.match(/data-room-id=/g) || []).length, 9);
      assert.equal((html.match(/--hotspot-mobile-x:/g) || []).length, 9);
      assert.doesNotMatch(html, /Isometric cutaway home explorer/);
    } else {
      assert.match(html, /data-house-visual="v1"/);
      assert.match(html, /data-house-motion="none"/);
      assert.match(html, /Isometric cutaway home explorer/);
      assert.doesNotMatch(html, /house-explorer-detailed\.webp/);
    }
    assert.match(html, /Why Is There Mold in My Attic\?/);
    assert.doesNotMatch(html, /Figure out what’s happening in your home/);
  } else {
    assert.match(html, /Figure out what’s happening in your home/);
    assert.match(html, /Home Problem Finder/);
    assert.doesNotMatch(html, /Explore Your House/);
  }
  assert.match(html, /My House Is Doing What\?/); assert.match(html, /Answers for the weird things your home does/); assert.match(html, /https:\/\/myhouseisdoingwhat\.com\//); assert.match(html, /"@type":"WebSite"/); assert.match(html, /"@type":"Organization"/); assert.doesNotMatch(html, /SearchAction|Freshly reviewed|Housewise|github\.io|chatgpt\.site|codex-preview|react-loading-skeleton/);
});

test("representative article renders its own metadata and answer", async () => {
  const response = await render("/electrical/outlet-warm"); const html = await response.text();
  assert.equal(response.status, 200); assert.match(html, /<title>Why Is My Outlet Warm\? \| My House Is Doing What\?<\/title>/); assert.match(html, /What it usually means/); assert.match(html, /BreadcrumbList/); assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/outlet-warm\//); assert.doesNotMatch(html, /Housewise|github\.io|chatgpt\.site|og\.png/);
  assert.match(html, /Slight warmth, noticeable heat, and urgent warning signs/);
  assert.match(html, /Do not open or test the outlet yourself/);
  assert.match(html, /Immediate emergency response/);
  assert.doesNotMatch(html, /"@type":"WebSite"|SearchAction/);
});

test("taxonomy routes publish only useful non-empty hubs", async () => {
  const activeCategory = await render("/hvac"); const activeHtml = await activeCategory.text();
  assert.equal(activeCategory.status, 200);
  assert.match(activeHtml, /href="\/symptoms\/moisture\/"/);
  assert.doesNotMatch(activeHtml, /href="\/symptoms\/clogging\/"/);

  const emptyCategory = await render("/roofing"); const emptyCategoryHtml = await emptyCategory.text();
  assert.equal(emptyCategory.status, 404);
  assert.match(emptyCategoryHtml, /Page not found/);

  const activeSymptom = await render("/symptoms/drainage");
  assert.equal(activeSymptom.status, 200);
  const emptySymptom = await render("/symptoms/crack");
  assert.equal(emptySymptom.status, 404);
});

test("404 has distinct noindex metadata and no homepage canonical", async () => {
  const response = await render("/this-guide-does-not-exist"); const html = await response.text();
  assert.equal(response.status, 404);
  assert.match(html, /<title>Page Not Found \| My House Is Doing What\?<\/title>/);
  assert.match(html, /name="robots" content="noindex, follow"/);
  assert.doesNotMatch(html, /rel="canonical"/);
});

test("trust pages publish accurate disclosures, contact links and indexable metadata", async () => {
  const email = "contact.myhouseisdoingwhat@proton.me";
  const pages = {};
  for (const slug of ["contact", "privacy", "about"]) {
    const response = await render("/" + slug);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.includes('rel="canonical" href="https://myhouseisdoingwhat.com/' + slug + '/"'));
    assert.doesNotMatch(html.match(/<title>.*?<\/title>/)[0], /My House Is Doing What\? .*My House Is Doing What\?/);
    assert.doesNotMatch(html, /noindex|before launch|starter privacy|not yet been configured|before tracking or ads launch/i);
    assert.match(html, /<footer[^>]*>.*?href="\/contact\/"/s);
    pages[slug] = html.split("<main")[1].split("</main>")[0];
  }
  for (const page of [pages.contact, pages.privacy]) {
    assert.ok(page.includes('href="mailto:' + email + '">' + email + '</a>'));
  }
  assert.match(pages.contact, /<h1>Contact My House Is Doing What\?<\/h1>/);
  assert.match(pages.contact, /Email is not monitored for emergencies/);
  assert.doesNotMatch(pages.contact, /<form\b/);
  for (const phrase of ["Cloudflare Web Analytics", "cf_clearance", "GitHub Pages", "Proton Mail", "currently serves no ads", "1348695", "10502938", "technologies/partner-sites"]) {
    assert.ok(pages.privacy.includes(phrase), phrase);
  }
  assert.match(pages.about, /independently operated/);
  assert.match(pages.about, /inside sales and plumbing supply products/);
  assert.match(pages.about, /href="\/editorial-policy\/"/);
  assert.match(pages.about, /href="\/contact\/"/);
});

test("editorial policy explains sourcing, review status, and original visual checks", async () => {
  const response = await render("/editorial-policy"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /primary or authoritative references/);
  assert.match(html, /no external expert review/);
  assert.match(html, /Conceptual illustrations are labeled as conceptual/);
});

test("a second article overrides root social metadata with its record image", async () => {
  const response = await render("/plumbing/toilet-bubbles-when-washer-drains"); const html = await response.text();
  assert.equal(response.status, 200); assert.match(html, /<title>Why Does My Toilet Bubble When the Washer Drains\? \| My House Is Doing What\?<\/title>/); assert.match(html, /washer pumps a substantial flow/); assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/toilet-bubbles-when-washer-drains\//); assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/washer-toilet-shared-drain-pressure\.webp/); assert.doesNotMatch(html, /Housewise|github\.io|chatgpt\.site|og\.png/);
});

test("AC vent dripping guide renders long-form content, metadata, and contextual links", async () => {
  const response = await render("/hvac/water-dripping-from-ac-vent"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is Water Dripping From My AC Vent\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/water-dripping-from-ac-vent\//);
  assert.match(html, /AC vent sweating vs\. water dripping from the vent/i);
  assert.match(html, /href="\/hvac\/ac-vent-sweating\/"/);
  assert.match(html, /ceiling stain expands after rain/i);
  assert.match(html, /BreadcrumbList/);
  assert.match(html, /"@type":"Article"/);
  assert.doesNotMatch(html, /FAQPage|github\.io|chatgpt\.site|og\.png/);
});

test("AC vent sweating guide renders room-side differentiation, cluster links, and conceptual visual", async () => {
  const response = await render("/hvac/ac-vent-sweating"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My AC Vent Sweating\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/ac-vent-sweating\//);
  assert.match(html, /What if one vent sweats—or several do\?/);
  assert.match(html, /Vent sweating is different from water dripping from the vent/);
  for (const slug of ["water-dripping-from-ac-vent", "house-humid-with-ac-running", "ac-ductwork-sweating-in-attic", "water-around-indoor-ac-unit"]) assert.match(html, new RegExp(`href="/hvac/${slug}/"`));
  assert.match(html, /src="\/images\/ac-register-surface-condensation\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("house humidity guide renders article metadata, cluster links, and its original visual", async () => {
  const response = await render("/hvac/house-humid-with-ac-running"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My House Humid With the AC Running\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/house-humid-with-ac-running\//);
  assert.match(html, /What does the AC normally do to humidity\?/);
  assert.match(html, /href="\/hvac\/ac-vent-sweating\/"/);
  assert.match(html, /href="\/hvac\/water-dripping-from-ac-vent\/"/);
  assert.match(html, /src="\/images\/how-ac-removes-indoor-humidity\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/how-ac-removes-indoor-humidity\.webp/);
  assert.doesNotMatch(html, /FAQPage|github\.io|chatgpt\.site|og\.png/);
});

test("attic duct condensation guide renders metadata, source distinctions, cluster links, and visual", async () => {
  const response = await render("/hvac/ac-ductwork-sweating-in-attic"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My AC Ductwork Sweating in the Attic\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/ac-ductwork-sweating-in-attic\//);
  assert.match(html, /Is the duct sweating, or is something actually leaking\?/);
  assert.match(html, /href="\/hvac\/house-humid-with-ac-running\/"/);
  assert.match(html, /href="\/hvac\/ac-vent-sweating\/"/);
  assert.match(html, /href="\/hvac\/water-dripping-from-ac-vent\/"/);
  assert.match(html, /src="\/images\/attic-ac-duct-condensation\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/attic-ac-duct-condensation\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("indoor AC water guide renders drainage distinctions, cluster links, schema, and visual", async () => {
  const response = await render("/hvac/water-around-indoor-ac-unit"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There Water Around My Indoor AC Unit\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/water-around-indoor-ac-unit\//);
  assert.match(html, /Is the water actually coming from the AC\?/);
  assert.match(html, /Could a frozen coil be thawing\?/);
  for (const slug of ["house-humid-with-ac-running", "ac-vent-sweating", "water-dripping-from-ac-vent", "ac-ductwork-sweating-in-attic"]) {
    assert.match(html, new RegExp(`href="/hvac/${slug}/"`));
  }
  assert.match(html, /src="\/images\/indoor-ac-condensate-drainage\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/indoor-ac-condensate-drainage\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("water heater leak guide renders its unchanged canonical, safety distinctions, sources, and visual", async () => {
  const response = await render("/plumbing/water-under-water-heater"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There Water Under My Water Heater\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/water-under-water-heater\//);
  assert.match(html, /Start with where the water first appears/);
  assert.match(html, /Hot water, gas, pressure, and electricity change the response/);
  assert.match(html, /href="\/hvac\/water-around-indoor-ac-unit\/"/);
  assert.match(html, /src="\/images\/water-heater-leak-source-guide\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("washer-triggered toilet bubbling guide renders drainage distinctions, safety, and conceptual visual", async () => {
  const response = await render("/plumbing/toilet-bubbles-when-washer-drains"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/toilet-bubbles-when-washer-drains\//);
  assert.match(html, /Why the washer can make the toilet bubble/);
  assert.match(html, /Stop the test if wastewater rises or spills/);
  assert.match(html, /href="\/plumbing\/toilet-gurgles-randomly\/"/);
  assert.match(html, /href="\/plumbing\/toilet-whistles-after-flushing\/"/);
  assert.match(html, /src="\/images\/washer-toilet-shared-drain-pressure\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("shower drain gurgling guide renders trap distinctions, backup safety, schema, and conceptual visual", async () => {
  const response = await render("/plumbing/shower-drain-gurgles-when-toilet-flushes"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Shower Drain Gurgle When the Toilet Flushes\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/shower-drain-gurgles-when-toilet-flushes\//);
  assert.match(html, /Why the shower drain makes the sound/);
  assert.match(html, /id="sound-or-water"[^>]*>What happens at the shower drain when you flush\?.*?What to do next.*?id="why-shower-gurgles"/s);
  assert.match(html, /Sewage in the shower is a backup, not a sound test/);
  assert.match(html, /href="\/plumbing\/toilet-water-rises-when-another-toilet-flushes\/"/);
  assert.match(html, /href="\/plumbing\/toilet-gurgles-randomly\/"/);
  assert.match(html, /href="\/plumbing\/toilet-bubbles-when-washer-drains\/"/);
  assert.match(html, /href="\/plumbing\/multiple-drains-back-up-at-same-time\/"/);
  assert.match(html, /src="\/images\/toilet-shower-shared-drain-gurgling\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/toilet-shower-shared-drain-gurgling\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("random toilet gurgling guide renders hidden triggers, backup safety, schema, and visual", async () => {
  const response = await render("/plumbing/toilet-gurgles-randomly"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Toilet Gurgle Randomly\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/toilet-gurgles-randomly\//);
  assert.match(html, /A “random” gurgle may have a hidden trigger/);
  assert.match(html, /Do not keep testing a backing-up system/);
  assert.match(html, /href="\/plumbing\/toilet-bubbles-when-washer-drains\/"/);
  assert.match(html, /href="\/plumbing\/toilet-water-rises-when-another-toilet-flushes\/"/);
  assert.match(html, /href="\/plumbing\/toilet-whistles-after-flushing\/"/);
  assert.match(html, /href="\/plumbing\/multiple-drains-back-up-at-same-time\/"/);
  assert.match(html, /src="\/images\/toilet-hidden-trigger-drain-pressure\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/toilet-hidden-trigger-drain-pressure\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("toilet flush interaction guide renders known-trigger distinctions, safety, schema, and visual", async () => {
  const response = await render("/plumbing/toilet-water-rises-when-another-toilet-flushes"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Toilet Water Rise When Another Toilet Flushes\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/toilet-water-rises-when-another-toilet-flushes\//);
  assert.match(html, /id="what-rise-means"[^>]*>What does the second toilet actually do\?.*?What to do next.*?id="shared-path"/s);
  assert.match(html, /Sewage or rising wastewater is not a test condition/);
  assert.match(html, /href="\/plumbing\/toilet-gurgles-randomly\/"/);
  assert.match(html, /href="\/plumbing\/toilet-bubbles-when-washer-drains\/"/);
  assert.match(html, /href="\/plumbing\/toilet-whistles-after-flushing\/"/);
  assert.match(html, /href="\/plumbing\/shower-drain-gurgles-when-toilet-flushes\/"/);
  assert.match(html, /href="\/plumbing\/multiple-drains-back-up-at-same-time\/"/);
  assert.match(html, /src="\/images\/toilet-shared-drain-interaction\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/toilet-shared-drain-interaction\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("multiple-drain backup guide renders broad fixture patterns, sewage safety, schema, and conceptual visual", async () => {
  const response = await render("/plumbing/multiple-drains-back-up-at-same-time"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Do Multiple Drains Back Up at the Same Time\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/multiple-drains-back-up-at-same-time\//);
  assert.match(html, /What counts as several drains backing up\?/);
  assert.match(html, /Sewage in the home requires distance, not another test/);
  assert.match(html, /href="\/plumbing\/shower-drain-gurgles-when-toilet-flushes\/"/);
  assert.match(html, /href="\/plumbing\/toilet-water-rises-when-another-toilet-flushes\/"/);
  assert.match(html, /href="\/plumbing\/toilet-bubbles-when-washer-drains\/"/);
  assert.match(html, /href="\/plumbing\/toilet-gurgles-randomly\/"/);
  assert.match(html, /src="\/images\/multiple-drains-shared-downstream-restriction\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/multiple-drains-shared-downstream-restriction\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("slow-dryer guide renders hot-versus-cool differentiation, fire safety, and corrected airflow visual", async () => {
  const response = await render("/appliances/dryer-taking-two-cycles"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/appliances\/dryer-taking-two-cycles\//);
  assert.match(html, /Are the clothes hot but damp, or cool and wet\?/);
  assert.match(html, /Why restricted airflow is also a safety issue/);
  assert.match(html, /href="\/appliances\/dryer-smells-like-burning\/"/);
  assert.match(html, /href="\/appliances\/dryer-keeps-shutting-off\/"/);
  assert.match(html, /src="\/images\/dryer-airflow-restriction-guide\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("dryer burning-smell guide renders early stop-use guidance, distinctions, reciprocal discovery, and schema", async () => {
  const response = await render("/appliances/dryer-smells-like-burning"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Dryer Smell Like It’s Burning\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/appliances\/dryer-smells-like-burning\//);
  assert.match(html, /Stop first when the odor is strong, electrical, or smoky/);
  assert.match(html, /What kind of burning smell is it\?/);
  assert.match(html, /When to stop using the dryer immediately/);
  assert.match(html, /For active fire or smoke, leave and call emergency services/);
  assert.match(html, /href="\/appliances\/dryer-taking-two-cycles\/"/);
  assert.match(html, /href="\/appliances\/dryer-keeps-shutting-off\/"/);
  assert.match(html, /href="\/electrical\/outlet-warm\/"/);
  assert.match(html, /src="\/images\/dryer-burning-smell-causes\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/dryer-burning-smell-causes\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("dryer shutdown guide renders pattern distinctions, safety boundaries, sibling links, and schema", async () => {
  const response = await render("/appliances/dryer-keeps-shutting-off"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Dryer Keep Shutting Off\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/appliances\/dryer-keeps-shutting-off\//);
  assert.match(html, /What happens when the dryer stops\?/);
  assert.match(html, /Did the drum stop, or did the dryer lose power\?/);
  assert.match(html, /Vented, ventless, gas, and electric dryers need different checks/);
  assert.match(html, /A larger breaker is not a dryer repair/);
  assert.match(html, /href="\/appliances\/dryer-taking-two-cycles\/"/);
  assert.match(html, /href="\/appliances\/dryer-smells-like-burning\/"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("bathroom exhaust-fan water guide renders timing diagnosis, electrical safety, schema, visual, and reciprocal routing", async () => {
  const response = await render("/moisture-and-mold/water-dripping-from-bathroom-exhaust-fan");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is Water Dripping From My Bathroom Exhaust Fan\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/water-dripping-from-bathroom-exhaust-fan\//);
  assert.match(html, /Is the water coming from condensation or a leak\?/);
  assert.match(html, /Why does my bathroom fan drip water after a shower\?/);
  assert.match(html, /Why does my bathroom exhaust fan leak when it rains\?/);
  assert.match(html, /Could the exhaust duct be holding water\?/);
  assert.match(html, /Does the bathroom exhaust duct need insulation\?/);
  assert.match(html, /Water plus a fan fixture is a stop condition/);
  assert.match(html, /Do not energize a wet bathroom fan/);
  assert.match(html, /href="\/moisture-and-mold\/ceiling-wet-after-rain\/"/);
  assert.match(html, /href="\/hvac\/ac-ductwork-sweating-in-attic\/"/);
  assert.match(html, /href="\/hvac\/water-dripping-from-ac-vent\/"/);
  assert.match(html, /src="\/images\/bathroom-exhaust-fan-water-dripping-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/bathroom-exhaust-fan-water-dripping-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const ceilingReciprocal = await render("/moisture-and-mold/ceiling-wet-after-rain");
  assert.match(await ceilingReciprocal.text(), /href="\/moisture-and-mold\/water-dripping-from-bathroom-exhaust-fan\/"/);
  const ductReciprocal = await render("/hvac/ac-ductwork-sweating-in-attic");
  assert.match(await ductReciprocal.text(), /href="\/moisture-and-mold\/water-dripping-from-bathroom-exhaust-fan\/"/);
});

test("musty-garage guide renders moisture distinctions without claiming odor proves mold", async () => {
  const response = await render("/moisture-and-mold/garage-smells-musty"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/garage-smells-musty\//);
  assert.match(html, /A musty smell is a moisture clue, not a diagnosis/);
  assert.match(html, /What the timing and location may tell you/);
  assert.match(html, /Do not open hidden cavities just to chase an odor/);
  assert.match(html, /href="\/plumbing\/water-under-water-heater\/"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("broad sediment-in-water guide renders scope, safety uncertainty, schema, and reciprocal routing", async () => {
  const response = await render("/plumbing/sediment-in-water");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There Sediment in My Water\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /First: is the sediment coming from one fixture or several\?/);
  assert.match(html, /Is it in the hot water, cold water, or both\?/);
  assert.match(html, /Sediment is an observation/);
  assert.match(html, /Boiling is not a universal fix/);
  assert.match(html, /href="\/plumbing\/sediment-in-bath-water\/"/);
  assert.match(html, /src="\/images\/sediment-in-water-source-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/sediment-in-water\//);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/sediment-in-water-source-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("toilet-whistle guide renders refill timing, conservative shutoff safety, and drainage distinction", async () => {
  const response = await render("/plumbing/toilet-whistles-after-flushing"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/toilet-whistles-after-flushing\//);
  assert.match(html, /The timing of the whistle is the best first clue/);
  assert.match(html, /Do not force an old shutoff valve/);
  assert.match(html, /A refill whistle is different from a drain gurgle/);
  assert.match(html, /href="\/plumbing\/toilet-bubbles-when-washer-drains\/"/);
  assert.match(html, /href="\/plumbing\/toilet-keeps-running-after-flushing\/"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("running-toilet guide renders flow-path diagnosis, safe checks, schema, visual, and reciprocal routing", async () => {
  const response = await render("/plumbing/toilet-keeps-running-after-flushing");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Toilet Keep Running After Flushing\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/toilet-keeps-running-after-flushing\//);
  assert.match(html, /Is it normal for a toilet to run after flushing\?/);
  assert.match(html, /First: is the toilet running constantly or refilling occasionally\?/);
  assert.match(html, /Is water flowing into the overflow tube\?/);
  assert.match(html, /How can you check for a silent tank-to-bowl leak\?/);
  assert.match(html, /What if the toilet does not have a traditional flapper\?/);
  assert.match(html, /A running toilet is a pattern, not a part diagnosis/);
  assert.match(html, /Stop if water reaches the floor/);
  assert.match(html, /href="\/plumbing\/toilet-whistles-after-flushing\/"/);
  assert.match(html, /src="\/images\/toilet-running-after-flushing-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/toilet-running-after-flushing-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/plumbing/toilet-whistles-after-flushing");
  assert.match(await reciprocal.text(), /href="\/plumbing\/toilet-keeps-running-after-flushing\/"/);
});

test("ceiling-fan guide renders blade-versus-mount distinction, safety boundary, and visual", async () => {
  const response = await render("/electrical/ceiling-fan-wobbles"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Ceiling Fan Wobble\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/ceiling-fan-wobbles\//);
  assert.match(html, /First distinguish blade wobble from movement at the ceiling/);
  assert.match(html, /Keep it off when the ceiling attachment moves/);
  assert.match(html, /When a balancing kit fits—and when it does not/);
  assert.match(html, /src="\/images\/ceiling-fan-wobble-vs-mount-movement\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/ceiling-fan-wobble-vs-mount-movement\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("wet AC filter guide renders location-specific distinctions, cluster links, schema, and visual", async () => {
  const response = await render("/hvac/ac-filter-wet"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My AC Filter Wet\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/ac-filter-wet\//);
  assert.match(html, /Filter location changes the list of likely moisture sources/);
  assert.match(html, /Is it safe to keep running the AC—and should the filter be replaced\?/);
  assert.match(html, /Water near electrical equipment changes the response/);
  for (const slug of ["water-around-indoor-ac-unit", "house-humid-with-ac-running", "ac-vent-sweating", "water-dripping-from-ac-vent", "ac-ductwork-sweating-in-attic"]) {
    assert.match(html, new RegExp(`href="/hvac/${slug}/"`));
  }
  assert.match(html, /src="\/images\/ac-filter-location-moisture-paths\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/ac-filter-location-moisture-paths\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("air-handler sweating guide renders cabinet-specific distinctions, cluster links, schema, and visual", async () => {
  const response = await render("/hvac/air-handler-sweating"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Air Handler Sweating\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/air-handler-sweating\//);
  assert.match(html, /Is the cabinet sweating, or is something leaking\?/);
  assert.match(html, /Why the air handler&#x27;s location matters/);
  assert.match(html, /Water and energized HVAC equipment require distance/);
  for (const slug of ["water-around-indoor-ac-unit", "ac-ductwork-sweating-in-attic", "house-humid-with-ac-running", "ac-filter-wet", "ac-vent-sweating", "water-dripping-from-ac-vent"]) {
    assert.match(html, new RegExp(`href="/hvac/${slug}/"`));
  }
  assert.match(html, /src="\/images\/air-handler-cabinet-condensation\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/air-handler-cabinet-condensation\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("appliance-triggered light-flicker guide renders startup nuance, safety boundaries, reciprocal discovery, schema, and visual", async () => {
  const response = await render("/electrical/lights-flicker-when-appliance-turns-on"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Do My Lights Flicker When an Appliance Turns On\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/lights-flicker-when-appliance-turns-on\//);
  assert.match(html, /A brief startup dip is different from repeated flickering/);
  assert.match(html, /Why an appliance can briefly dim the lights/);
  assert.match(html, /When flickering lights are an electrical warning sign/);
  assert.match(html, /Keep the inspection outside the wiring/);
  assert.match(html, /href="\/electrical\/outlet-warm\/"/);
  assert.match(html, /href="\/electrical\/lights-flicker-randomly\/"/);
  assert.match(html, /src="\/images\/lights-flicker-appliance-startup-load\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/lights-flicker-appliance-startup-load\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("dishwasher drying guide renders material distinctions, safe checks, schema, and visual", async () => {
  const response = await render("/appliances/dishwasher-not-drying-dishes"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Dishwasher Not Drying Dishes\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/appliances\/dishwasher-not-drying-dishes\//);
  assert.match(html, /What does ‘not drying’ actually look like\?/);
  assert.match(html, /Dishwashers do not all use the same drying system/);
  assert.match(html, /Why are my plastic dishes still wet\?/);
  assert.match(html, /Keep troubleshooting outside electrical and heated parts/);
  assert.match(html, /href="\/appliances\/dishwasher-not-draining\/"/);
  assert.match(html, /src="\/images\/dishwasher-drying-performance-factors\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/dishwasher-drying-performance-factors\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("dishwasher cleaning guide renders symptom patterns, safe checks, reciprocal link, schema, and visual", async () => {
  const response = await render("/appliances/dishwasher-not-cleaning-dishes"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Dishwasher Not Cleaning Dishes\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/appliances\/dishwasher-not-cleaning-dishes\//);
  assert.match(html, /What is the dishwasher failing to clean\?/);
  assert.match(html, /Common reasons a dishwasher leaves dishes dirty/);
  assert.match(html, /What top-rack and bottom-rack patterns can tell you/);
  assert.match(html, /Keep hands out of the powered wash system/);
  assert.match(html, /href="\/appliances\/dishwasher-not-drying-dishes\/"/);
  assert.match(html, /href="\/appliances\/dishwasher-not-draining\/"/);
  assert.match(html, /src="\/images\/dishwasher-cleaning-performance-factors\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/dishwasher-cleaning-performance-factors\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("dishwasher drainage guide renders diagnostic branches, safety boundaries, schema, and visual", async () => {
  const response = await render("/appliances/dishwasher-not-draining"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Dishwasher Not Draining\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/appliances\/dishwasher-not-draining\//);
  assert.match(html, /Is the water in the dishwasher actually abnormal\?/);
  assert.match(html, /Standing water does not automatically mean the dishwasher&#x27;s drain pump failed/);
  assert.match(html, /Was a garbage disposal recently installed\?/);
  assert.match(html, /When to call an appliance technician—or a plumber/);
  assert.match(html, /Do not pour chemical drain cleaner into the dishwasher or its sump/);
  assert.match(html, /href="\/appliances\/dishwasher-not-cleaning-dishes\/"/);
  assert.match(html, /href="\/appliances\/dishwasher-not-drying-dishes\/"/);
  assert.match(html, /href="\/plumbing\/multiple-drains-back-up-at-same-time\/"/);
  assert.match(html, /src="\/images\/dishwasher-not-draining-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/dishwasher-not-draining-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("outlet-buzzing guide renders source distinctions, electrical stop conditions, schema, and visual", async () => {
  const response = await render("/electrical/outlet-buzzing"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Outlet Buzz\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/outlet-buzzing\//);
  assert.match(html, /Is the outlet actually making the noise\?/);
  assert.match(html, /What if the outlet buzzes with nothing plugged in\?/);
  assert.match(html, /When to stop using the outlet/);
  assert.match(html, /Keep the inspection outside the electrical box/);
  assert.match(html, /href="\/electrical\/outlet-warm\/"/);
  assert.match(html, /href="\/electrical\/lights-flicker-when-appliance-turns-on\/"/);
  assert.match(html, /src="\/images\/outlet-buzzing-source-check\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/outlet-buzzing-source-check\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("sink drain leak guide renders the highest-wet-point framework, safety, schema, and visual", async () => {
  const response = await render("/plumbing/sink-leaking-from-drain"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Sink Leaking From the Drain\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/sink-leaking-from-drain\//);
  assert.match(html, /First, determine whether the drain is actually leaking/);
  assert.match(html, /Find the highest wet point—not the lowest drip/);
  assert.match(html, /Where is the water starting\?/);
  assert.match(html, /Four common leak-finding mistakes/);
  assert.match(html, /Avoid force and improvised sealants/);
  assert.match(html, /href="\/plumbing\/multiple-drains-back-up-at-same-time\/"/);
  assert.match(html, /src="\/images\/sink-drain-leak-locations\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/sink-drain-leak-locations\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});


test("random light-flicker guide renders scope, timing, safety, canonical routing, schema, and visual", async () => {
  const response = await render("/electrical/lights-flicker-randomly"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Do My Lights Flicker Randomly\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/lights-flicker-randomly\//);
  assert.match(html, /Start with one question: what lights are flickering\?/);
  assert.match(html, /When does the flickering happen\?/);
  assert.match(html, /Could it actually be an appliance or AC starting\?/);
  assert.match(html, /What else happens at the same time\?/);
  assert.match(html, /Keep the investigation outside energized equipment/);
  assert.match(html, /href="\/electrical\/lights-flicker-when-appliance-turns-on\/"/);
  assert.match(html, /src="\/images\/random-light-flicker-scope\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/random-light-flicker-scope\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});


test("indoor window-condensation guide renders location, scope, leak distinction, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/condensation-inside-windows"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There Condensation on the Inside of My Windows\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/condensation-inside-windows\//);
  assert.match(html, /First, check which side of the glass is wet/);
  assert.match(html, /Does it affect one window or the whole house\?/);
  assert.match(html, /Condensation between panes is a different window problem/);
  assert.match(html, /Is it condensation or a window leak\?/);
  assert.match(html, /Do not turn observation into window disassembly/);
  assert.match(html, /href="\/hvac\/house-humid-with-ac-running\/"/);
  assert.match(html, /src="\/images\/window-condensation-location-guide\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /Conceptual illustration:/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/window-condensation-location-guide\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site|og\.png/);
});

test("between-pane window condensation guide renders surface location, repair choices, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/condensation-between-window-panes");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There Condensation Between My Window Panes\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/condensation-between-window-panes\//);
  assert.match(html, /First: which side of the glass is actually wet\?/);
  assert.match(html, /Does the whole window need to be replaced\?/);
  assert.match(html, /Do not drill or open the glazing unit/);
  assert.match(html, /href="\/moisture-and-mold\/condensation-inside-windows\/"/);
  assert.match(html, /href="\/moisture-and-mold\/mold-growing-around-windows\/"/);
  assert.match(html, /src="\/images\/window-condensation-surface-guide\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/window-condensation-surface-guide\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("whole-house humidity guide renders reciprocal window-condensation routing", async () => {
  const response = await render("/hvac/house-humid-with-ac-running"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /href="\/moisture-and-mold\/condensation-inside-windows\/"/);
});


test("window mold guide renders moisture-source framework, safety, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/mold-growing-around-windows"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is Mold Growing Around My Windows\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/mold-growing-around-windows\//);
  assert.match(html, /The first question: what is keeping the window area wet\?/);
  assert.match(html, /Condensation versus a window leak/);
  assert.match(html, /Do you need a mold test\?/);
  assert.match(html, /Do not disturb hidden or extensive growth/);
  assert.match(html, /href="\/moisture-and-mold\/condensation-inside-windows\/"/);
  assert.match(html, /href="\/moisture-and-mold\/condensation-between-window-panes\/"/);
  assert.match(html, /src="\/images\/mold-around-window-moisture-sources\.webp"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("window condensation guide renders reciprocal mold-moisture routing", async () => {
  const response = await render("/moisture-and-mold/condensation-inside-windows"); const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /href="\/moisture-and-mold\/mold-growing-around-windows\/"/);
  assert.match(html, /href="\/moisture-and-mold\/condensation-between-window-panes\/"/);
});

test("bedroom musty-smell guide renders location framework, mold caveat, schema, and visual", async () => {
 const response=await render("/moisture-and-mold/bedroom-smells-musty"); const html=await response.text();
 assert.equal(response.status,200);
 assert.match(html,/<title>Why Does My Bedroom Smell Musty\? \| My House Is Doing What\?<\/title>/);
 assert.match(html,/Start with where the smell is strongest/);
 assert.match(html,/A clue, not a diagnosis/);
 assert.match(html,/Do not turn an odor search into demolition/);
 assert.match(html,/href="\/moisture-and-mold\/condensation-inside-windows\/"/);
 assert.match(html,/src="\/images\/bedroom-musty-smell-check-zones\.webp"/);
 assert.match(html,/"@type":"Article"/); assert.match(html,/"@type":"BreadcrumbList"/);
 assert.doesNotMatch(html,/FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("bath-water sediment guide renders the three-clue framework, safety, schema, and visual", async () => {
  const response = await render("/plumbing/sediment-in-bath-water");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There Sediment in My Bath Water\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /Start with three clues: appearance, temperature, and location/);
  assert.match(html, /Does it happen with hot water, cold water, or both\?/);
  assert.match(html, /Is the sediment only in the bathtub\?/);
  assert.match(html, /Do not decide water safety by appearance/);
  assert.match(html, /href="\/plumbing\/water-under-water-heater\/"/);
  assert.match(html, /href="\/plumbing\/sediment-in-water\/"/);
  assert.match(html, /src="\/images\/bath-water-sediment-diagnostic-guide\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/bath-water-sediment-diagnostic-guide\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});


test("attic mold guide renders source patterns, configuration caveats, safety, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/mold-in-attic");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There Mold in My Attic\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/mold-in-attic\//);
  assert.match(html, /Where is the growth concentrated\?/);
  assert.match(html, /Could condensation or indoor-air leakage be causing it\?/);
  assert.match(html, /Do not walk on ceiling drywall/);
  assert.match(html, /href="\/hvac\/ac-ductwork-sweating-in-attic\/"/);
  assert.match(html, /href="\/moisture-and-mold\/water-stain-on-ceiling\/"/);
  assert.match(html, /src="\/images\/attic-mold-moisture-source-guide\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/attic-mold-moisture-source-guide\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("rain-wet ceiling guide renders timing, water travel, safety, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/ceiling-wet-after-rain");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Ceiling Wet After It Rains\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/ceiling-wet-after-rain\//);
  assert.match(html, /does the wet spot really follow the rain\?/i);
  assert.match(html, /The wet ceiling is not an exterior leak locator/);
  assert.match(html, /Do not climb onto a wet roof/);
  assert.match(html, /href="\/moisture-and-mold\/water-stain-on-ceiling\/"/);
  assert.match(html, /href="\/moisture-and-mold\/mold-in-attic\/"/);
  assert.match(html, /src="\/images\/ceiling-wet-after-rain-clues\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/ceiling-wet-after-rain-clues\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("ceiling mold guide renders moisture-source diagnosis, safety, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/mold-growing-on-ceiling");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Ceiling Getting Moldy\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/mold-growing-on-ceiling\//);
  assert.match(html, /Start with location, timing, and moisture source/);
  assert.match(html, /Is it condensation or a leak\?/);
  assert.match(html, /Do not turn a ceiling inspection into demolition/);
  assert.match(html, /href="\/hvac\/ac-ductwork-sweating-in-attic\/"/);
  assert.match(html, /src="\/images\/ceiling-mold-location-guide\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/ceiling-mold-location-guide\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});


test("ceiling water stain guide renders timing, source uncertainty, safety, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/water-stain-on-ceiling");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There a Water Stain on My Ceiling\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/water-stain-on-ceiling\//);
  assert.match(html, /First: is the stain wet right now\?/);
  assert.match(html, /What is directly above or near the stain\?/);
  assert.match(html, /Do not puncture/);
  assert.match(html, /Do not touch the wet fixture/);
  assert.match(html, /href="\/moisture-and-mold\/mold-growing-on-ceiling\/"/);
  assert.match(html, /src="\/images\/ceiling-water-stain-clues\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/ceiling-water-stain-clues\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("localized wall wet-spot guide renders timing, source uncertainty, safety, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/wet-spot-on-wall");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There a Wet Spot on My Wall\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/wet-spot-on-wall\//);
  assert.match(html, /First: is the wall actually wet right now\?/);
  assert.match(html, /Why the source may not be directly behind the spot/);
  assert.match(html, /Do not open the wall as a first-line test/);
  assert.match(html, /Do not touch the wet device/);
  assert.match(html, /href="\/moisture-and-mold\/walls-sweating\/"/);
  assert.match(html, /href="\/hvac\/water-around-indoor-ac-unit\/"/);
  assert.match(html, /src="\/images\/wet-spot-on-wall-source-clues\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/wet-spot-on-wall-source-clues\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("rain-related wall guide renders storm diagnosis, source uncertainty, safety, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/wall-wet-after-rain");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Wall Wet After It Rains\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/wall-wet-after-rain\//);
  assert.match(html, /does the wall get wet every time it rains\?/i);
  assert.match(html, /Why the wet spot may not be where the rain entered/);
  assert.match(html, /Do not caulk everything/);
  assert.match(html, /Do not walk on a roof/);
  assert.match(html, /Do not touch the wet device/);
  assert.match(html, /href="\/moisture-and-mold\/wet-spot-on-wall\/"/);
  assert.match(html, /href="\/moisture-and-mold\/walls-sweating\/"/);
  assert.match(html, /src="\/images\/wall-wet-after-rain-source-clues\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/wall-wet-after-rain-source-clues\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("sweating walls guide renders source distinction, safety, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/walls-sweating");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Are My Walls Sweating\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/walls-sweating\//);
  assert.match(html, /First: is water forming on the wall or coming from somewhere else\?/);
  assert.match(html, /Is it condensation, rainwater, or a plumbing leak\?/);
  assert.match(html, /Do not open the wall to diagnose the first clue/);
  assert.match(html, /href="\/hvac\/house-humid-with-ac-running\/"/);
  assert.match(html, /href="\/moisture-and-mold\/condensation-inside-windows\/"/);
  assert.match(html, /href="\/moisture-and-mold\/wet-spot-on-wall\/"/);
  assert.match(html, /src="\/images\/sweating-walls-moisture-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/sweating-walls-moisture-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("window rain-leak guide renders storm distinctions, safety, reciprocal links, schema, and visual", async () => {
  const response = await render("/moisture-and-mold/window-leaking-when-it-rains");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Window Leaking When It Rains\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/window-leaking-when-it-rains\//);
  assert.match(html, /Where does the water first become visible\?/);
  assert.match(html, /How flashing and wall drainage affect rainwater/);
  assert.match(html, /Do not seal every opening you see/);
  assert.match(html, /Do not use a ladder during or after a storm/);
  assert.match(html, /Do not touch the wet device/);
  assert.match(html, /href="\/moisture-and-mold\/wall-wet-after-rain\/"/);
  assert.match(html, /href="\/moisture-and-mold\/condensation-inside-windows\/"/);
  assert.match(html, /href="\/moisture-and-mold\/condensation-between-window-panes\/"/);
  assert.match(html, /src="\/images\/window-leaking-during-rain-source-clues\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/window-leaking-during-rain-source-clues\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("sink gurgling guide renders fixture-pattern distinctions, backup safety, schema, and visual", async () => {
  const response = await render("/plumbing/sink-gurgles-when-toilet-flushes");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Sink Gurgle When the Toilet Flushes\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/sink-gurgles-when-toilet-flushes\//);
  assert.match(html, /Start with what the sink does/);
  assert.match(html, /Then ask whether other fixtures react/);
  assert.match(html, /Dirty water is a backup—not another sound test/);
  assert.match(html, /href="\/plumbing\/shower-drain-gurgles-when-toilet-flushes\/"/);
  assert.match(html, /href="\/plumbing\/multiple-drains-back-up-at-same-time\/"/);
  assert.match(html, /src="\/images\/sink-gurgles-when-toilet-flushes-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/sink-gurgles-when-toilet-flushes-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("HVAC register airflow guide renders outlet-versus-upstream distinctions, safety, schema, and visual", async () => {
  const response = await render("/hvac/can-replacing-registers-improve-airflow");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Can Replacing HVAC Registers Improve Airflow\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/can-replacing-registers-improve-airflow\//);
  assert.match(html, /First: is the register itself restricting airflow\?/);
  assert.match(html, /Follow the whole airflow path/);
  assert.match(html, /Gross size is not free area/);
  assert.match(html, /Do not remove the register as a permanent upgrade or casual test/);
  assert.match(html, /do not close registers in other rooms/i);
  assert.match(html, /src="\/images\/hvac-register-airflow-bottlenecks\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/hvac-register-airflow-bottlenecks\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("one-vent weak-airflow guide renders localized diagnosis, safety, reciprocal link, schema, and visual", async () => {
  const response = await render("/hvac/weak-airflow-from-one-vent");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is Airflow Weak From One Vent\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/weak-airflow-from-one-vent\//);
  assert.match(html, /First: is it really just one vent\?/);
  assert.match(html, /Was this vent always weak, or did the airflow change\?/);
  assert.match(html, /Register damper versus balancing damper/);
  assert.match(html, /Do not remove the register as a casual airflow test/);
  assert.match(html, /href="\/hvac\/can-replacing-registers-improve-airflow\/"/);
  assert.match(html, /src="\/images\/weak-airflow-one-vent-source-clues\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/weak-airflow-one-vent-source-clues\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/hvac/can-replacing-registers-improve-airflow");
  assert.match(await reciprocal.text(), /href="\/hvac\/weak-airflow-from-one-vent\/"/);
});

test("breaker-tripping guide renders load patterns, protection distinctions, safety, schema, and visual", async () => {
  const response = await render("/electrical/circuit-breaker-keeps-tripping");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Circuit Breaker Keep Tripping\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/circuit-breaker-keeps-tripping\//);
  assert.match(html, /First: when does the breaker trip\?/);
  assert.match(html, /What kind of breaker is tripping\?/);
  assert.match(html, /Why a larger breaker is not a generic fix/);
  assert.match(html, /Keep the investigation outside energized equipment/);
  assert.match(html, /href="\/electrical\/lights-flicker-when-appliance-turns-on\/"/);
  assert.match(html, /href="\/electrical\/outlet-warm\/"/);
  assert.match(html, /href="\/electrical\/outlet-buzzing\/"/);
  assert.match(html, /src="\/images\/circuit-breaker-tripping-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/circuit-breaker-tripping-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  for (const path of ["/electrical/outlet-warm", "/electrical/outlet-buzzing", "/electrical/lights-flicker-when-appliance-turns-on"]) {
    const reciprocal = await render(path);
    assert.match(await reciprocal.text(), /href="\/electrical\/circuit-breaker-keeps-tripping\/"/, path);
  }
});

test("breaker-reset guide renders reset patterns, electrical safety, schema, visual, and reciprocal link", async () => {
  const response = await render("/electrical/circuit-breaker-wont-reset");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Won’t My Circuit Breaker Reset\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/circuit-breaker-wont-reset\//);
  assert.match(html, /First: does the breaker need to be moved fully to OFF\?/);
  assert.match(html, /If the breaker will not stay in the ON position/);
  assert.match(html, /One immediate retrip is enough evidence to stop/);
  assert.match(html, /Why you should not keep resetting—or install a larger breaker/);
  assert.match(html, /Keep the panel closed/);
  assert.match(html, /href="\/electrical\/circuit-breaker-keeps-tripping\/"/);
  assert.match(html, /href="\/electrical\/outlet-warm\/"/);
  assert.match(html, /href="\/electrical\/outlet-buzzing\/"/);
  assert.match(html, /src="\/images\/circuit-breaker-wont-reset-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/circuit-breaker-wont-reset-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/electrical/circuit-breaker-keeps-tripping");
  assert.match(await reciprocal.text(), /href="\/electrical\/circuit-breaker-wont-reset\/"/);
});

test("one-room power-loss guide renders scope mapping, safety, schema, visual, and reciprocal links", async () => {
  const response = await render("/electrical/no-power-in-one-room");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is There No Power in One Room\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/no-power-in-one-room\//);
  assert.match(html, /First: what exactly lost power\?/);
  assert.match(html, /Is the whole room out—or only part of it\?/);
  assert.match(html, /Could a GFCI elsewhere have shut off the room\?/);
  assert.match(html, /Do not power the room with extension cords/);
  assert.match(html, /Keep every check outside electrical boxes/);
  assert.match(html, /href="\/electrical\/circuit-breaker-keeps-tripping\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-wont-reset\/"/);
  assert.match(html, /src="\/images\/no-power-one-room-diagnostic-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/no-power-one-room-diagnostic-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  for (const path of ["/electrical/circuit-breaker-keeps-tripping", "/electrical/circuit-breaker-wont-reset"]) {
    const reciprocal = await render(path);
    assert.match(await reciprocal.text(), /href="\/electrical\/no-power-in-one-room\/"/, path);
  }
});

test("one-outlet power-loss guide renders switch, GFCI, breaker, safety, schema, visual, and reciprocal link", async () => {
  const response = await render("/electrical/one-outlet-has-no-power");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does One Outlet Have No Power\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/one-outlet-has-no-power\//);
  assert.match(html, /One outlet dead\? Start with these safe checks.*?Stop before touching anything.*?1\. Check the device.*?5\. Call an electrician/s);
  assert.match(html, /Is the whole receptacle dead—or only one half\?/);
  assert.match(html, /Could a GFCI somewhere else have tripped\?/);
  assert.match(html, /What if the breaker looks normal\?/);
  assert.match(html, /Keep every check outside electrical boxes/);
  assert.match(html, /href="\/electrical\/no-power-in-one-room\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-keeps-tripping\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-wont-reset\/"/);
  assert.match(html, /href="\/electrical\/outlet-warm\/"/);
  assert.match(html, /href="\/electrical\/outlet-buzzing\/"/);
  assert.match(html, /src="\/images\/one-dead-outlet-diagnostic-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/one-dead-outlet-diagnostic-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/electrical/no-power-in-one-room");
  assert.match(await reciprocal.text(), /href="\/electrical\/one-outlet-has-no-power\/"/);
});

test("GFCI reset guide renders reset patterns, product caveats, electrical safety, schema, visual, and reciprocal link", async () => {
  const response = await render("/electrical/gfci-outlet-wont-reset");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Won’t My GFCI Outlet Reset\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/gfci-outlet-wont-reset\//);
  assert.match(html, /What exactly happens when you press RESET\?/);
  assert.match(html, /Could the GFCI have no incoming power\?/);
  assert.match(html, /TEST and RESET answer different questions/);
  assert.match(html, /What do status lights and self-test features mean\?/);
  assert.match(html, /Do not turn reset failure into live electrical work/);
  assert.match(html, /href="\/electrical\/one-outlet-has-no-power\/"/);
  assert.match(html, /href="\/electrical\/gfci-outlet-keeps-tripping\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-wont-reset\/"/);
  assert.match(html, /href="\/electrical\/outlet-warm\/"/);
  assert.match(html, /href="\/electrical\/outlet-buzzing\/"/);
  assert.match(html, /src="\/images\/gfci-wont-reset-diagnostic-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/gfci-wont-reset-diagnostic-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/electrical/one-outlet-has-no-power");
  assert.match(await reciprocal.text(), /href="\/electrical\/gfci-outlet-wont-reset\/"/);
});

test("recurring GFCI trip guide renders timing patterns, electrical safety, schema, visual, and reciprocal link", async () => {
  const response = await render("/electrical/gfci-outlet-keeps-tripping");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My GFCI Outlet Keep Tripping\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/gfci-outlet-keeps-tripping\//);
  assert.match(html, /When does the GFCI trip\?/);
  assert.match(html, /Does it reset normally before it trips again\?/);
  assert.match(html, /Why can it trip with nothing plugged into the GFCI\?/);
  assert.match(html, /Keep every check non-invasive/);
  assert.match(html, /href="\/electrical\/gfci-outlet-wont-reset\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-keeps-tripping\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-wont-reset\/"/);
  assert.match(html, /href="\/electrical\/outlet-warm\/"/);
  assert.match(html, /href="\/electrical\/outlet-buzzing\/"/);
  assert.match(html, /src="\/images\/gfci-keeps-tripping-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/gfci-keeps-tripping-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/electrical/gfci-outlet-wont-reset");
  assert.match(await reciprocal.text(), /href="\/electrical\/gfci-outlet-keeps-tripping\/"/);
});

test("electrical-panel-buzzing guide renders claim audit, warning-first safety, schema, visual, and reciprocal link", async () => {
  const response = await render("/electrical/electrical-panel-buzzing");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Electrical Panel Buzzing\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/electrical-panel-buzzing\//);
  assert.match(html, /First: check for warning signs/);
  assert.match(html, /Is a humming or buzzing electrical panel normal\?/);
  assert.match(html, /Does the panel buzz when an appliance starts\?/);
  assert.match(html, /What if the panel is crackling, sizzling, or popping\?/);
  assert.match(html, /Keep the panel closed/);
  assert.match(html, /href="\/electrical\/outlet-buzzing\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-keeps-tripping\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-wont-reset\/"/);
  assert.match(html, /href="\/electrical\/lights-flicker-randomly\/"/);
  assert.match(html, /href="\/electrical\/lights-flicker-when-appliance-turns-on\/"/);
  assert.match(html, /href="\/electrical\/no-power-in-one-room\/"/);
  assert.match(html, /href="\/electrical\/one-outlet-has-no-power\/"/);
  assert.match(html, /src="\/images\/electrical-panel-buzzing-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/electrical-panel-buzzing-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/electrical/outlet-buzzing");
  assert.match(await reciprocal.text(), /href="\/electrical\/electrical-panel-buzzing\/"/);
});

test("half-house partial-power guide renders scope mapping, service uncertainty, safety, schema, visual, and reciprocal link", async () => {
  const response = await render("/electrical/half-house-has-no-power");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does Half My House Have No Power\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/half-house-has-no-power\//);
  assert.match(html, /First: is this really a half-house outage\?/);
  assert.match(html, /How a typical 120\/240-volt home service changes the pattern/);
  assert.match(html, /Does this mean you lost one leg of power\?/);
  assert.match(html, /What if some lights are dim while others get brighter\?/);
  assert.match(html, /Keep the panel, meter, and service equipment closed/);
  assert.match(html, /href="\/electrical\/no-power-in-one-room\/"/);
  assert.match(html, /href="\/electrical\/one-outlet-has-no-power\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-keeps-tripping\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-wont-reset\/"/);
  assert.match(html, /href="\/electrical\/electrical-panel-buzzing\/"/);
  assert.match(html, /src="\/images\/half-house-power-outage-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/half-house-power-outage-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/electrical/no-power-in-one-room");
  assert.match(await reciprocal.text(), /href="\/electrical\/half-house-has-no-power\/"/);
});

test("whole-house outage guide renders utility, service, partial-power, safety, schema, visual, and reciprocal routing", async () => {
  const response = await render("/electrical/whole-house-without-power");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Whole House Without Power\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/whole-house-without-power\//);
  assert.match(html, /First: is the entire house really without power\?/);
  assert.match(html, /What if your neighbors still have power\?/);
  assert.match(html, /Check the main breaker from the outside only/);
  assert.match(html, /What if the main breaker does not look tripped\?/);
  assert.match(html, /What if you see a damaged or downed service line\?/);
  assert.match(html, /No improvised backfeed connection/);
  assert.match(html, /href="\/electrical\/half-house-has-no-power\/"/);
  assert.match(html, /href="\/electrical\/no-power-in-one-room\/"/);
  assert.match(html, /href="\/electrical\/one-outlet-has-no-power\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-keeps-tripping\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-wont-reset\/"/);
  assert.match(html, /href="\/electrical\/electrical-panel-buzzing\/"/);
  assert.match(html, /href="\/electrical\/lights-flicker-randomly\/"/);
  assert.match(html, /src="\/images\/whole-house-power-outage-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/whole-house-power-outage-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/electrical/half-house-has-no-power");
  assert.match(await reciprocal.text(), /href="\/electrical\/whole-house-without-power\/"/);
});

test("shower pulsing guide renders fixture-scope diagnosis, well and utility branches, schema, visual, and reciprocal routing", async () => {
  const response = await render("/plumbing/shower-water-pulsing");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Shower Water Pulse\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/shower-water-pulsing\//);
  assert.match(html, /First: is the flow changing, or is the temperature changing\?/);
  assert.match(html, /Does the water pulse at only one shower\?/);
  assert.match(html, /What if your home uses a private well\?/);
  assert.match(html, /Could the water pressure regulator be involved\?/);
  assert.match(html, /Pulsing is a pattern, not a failed part/);
  assert.match(html, /Keep well controls closed/);
  assert.match(html, /href="\/plumbing\/shower-drain-gurgles-when-toilet-flushes\/"/);
  assert.match(html, /src="\/images\/shower-water-pulsing-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/shower-water-pulsing-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/plumbing/shower-drain-gurgles-when-toilet-flushes");
  assert.match(await reciprocal.text(), /href="\/plumbing\/shower-water-pulsing\/"/);
});

test("AC cycling guide renders normal-versus-short-cycle distinctions, safety, schema, visual, and reciprocal routing", async () => {
  const response = await render("/hvac/ac-keeps-turning-on-and-off");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My AC Keep Turning On and Off\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/ac-keeps-turning-on-and-off\//);
  assert.match(html, /Is it normal for an AC to turn on and off\?/);
  assert.match(html, /What is AC short cycling\?/);
  assert.match(html, /Is the indoor fan turning off or the outdoor AC unit\?/);
  assert.match(html, /Could a clogged condensate drain shut off cooling\?/);
  assert.match(html, /Could the AC be too large for the house\?/);
  assert.match(html, /Observe; do not defeat the shutdown/);
  assert.match(html, /href="\/hvac\/house-humid-with-ac-running\/"/);
  assert.match(html, /href="\/hvac\/ac-filter-wet\/"/);
  assert.match(html, /href="\/hvac\/water-around-indoor-ac-unit\/"/);
  assert.match(html, /href="\/hvac\/weak-airflow-from-one-vent\/"/);
  assert.match(html, /href="\/electrical\/lights-flicker-when-appliance-turns-on\/"/);
  assert.match(html, /src="\/images\/ac-short-cycling-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/ac-short-cycling-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/hvac/house-humid-with-ac-running");
  assert.match(await reciprocal.text(), /href="\/hvac\/ac-keeps-turning-on-and-off\/"/);
});

test("AC not-cooling guide renders fan-versus-cooling diagnosis, safety, schema, visual, and reciprocal routing", async () => {
  const response = await render("/hvac/ac-running-but-not-cooling");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My AC Running but Not Cooling the House\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/ac-running-but-not-cooling\//);
  assert.match(html, /First: is your AC actually cooling or just running the fan\?/);
  assert.match(html, /Is cool air coming from the vents\?/);
  assert.match(html, /Is the outdoor AC unit running\?/);
  assert.match(html, /Could a condensate drain problem stop cooling\?/);
  assert.match(html, /What if the AC runs all day but the house stays warm\?/);
  assert.match(html, /Do not force the diagnosis/);
  assert.match(html, /href="\/hvac\/ac-keeps-turning-on-and-off\/"/);
  assert.match(html, /href="\/hvac\/house-humid-with-ac-running\/"/);
  assert.match(html, /href="\/hvac\/ac-filter-wet\/"/);
  assert.match(html, /href="\/hvac\/water-around-indoor-ac-unit\/"/);
  assert.match(html, /href="\/hvac\/weak-airflow-from-one-vent\/"/);
  assert.match(html, /src="\/images\/ac-running-but-not-cooling-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/ac-running-but-not-cooling-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/hvac/ac-keeps-turning-on-and-off");
  assert.match(await reciprocal.text(), /href="\/hvac\/ac-running-but-not-cooling\/"/);
});

test("front-door rain-leak guide renders entry-path uncertainty, drainage safety, schema, visual, and reciprocal routing", async () => {
  const response = await render("/moisture-and-mold/front-door-leaking-when-it-rains");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is Water Leaking Around My Front Door When It Rains\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/moisture-and-mold\/front-door-leaking-when-it-rains\//);
  assert.match(html, /First: where does the water appear\?/);
  assert.match(html, /Could water be entering above the door\?/);
  assert.match(html, /What is door sill flashing, and why does it matter\?/);
  assert.match(html, /Water and electricity require distance/);
  assert.match(html, /Do not caulk every exterior joint/);
  assert.match(html, /href="\/moisture-and-mold\/wall-wet-after-rain\/"/);
  assert.match(html, /href="\/moisture-and-mold\/wet-spot-on-wall\/"/);
  assert.match(html, /src="\/images\/front-door-rain-leak-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/front-door-rain-leak-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/moisture-and-mold/wall-wet-after-rain");
  assert.match(await reciprocal.text(), /href="\/moisture-and-mold\/front-door-leaking-when-it-rains\/"/);
});

test("garbage-disposal humming guide renders model-specific jam, overload, and power-isolation guidance", async () => {
  const response = await render("/plumbing/garbage-disposal-hums-but-wont-spin");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Garbage Disposal Hum but Not Spin\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/garbage-disposal-hums-but-wont-spin\//);
  assert.match(html, /What does it mean when a garbage disposal hums\?/);
  assert.match(html, /What should you do before checking for a jam\?/);
  assert.match(html, /How can you safely check a jammed disposal\?/);
  assert.match(html, /Does your garbage disposal have a reset button\?/);
  assert.match(html, /wall switch alone is not a reliable isolation method/);
  assert.match(html, /Never put hands or fingers in the chamber/);
  assert.match(html, /model-specific methods, not interchangeable universal instructions/);
  assert.match(html, /href="\/appliances\/dishwasher-not-draining\/"/);
  assert.match(html, /src="\/images\/garbage-disposal-humming-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/garbage-disposal-humming-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/appliances/dishwasher-not-draining");
  assert.match(await reciprocal.text(), /href="\/plumbing\/garbage-disposal-hums-but-wont-spin\/"/);
});

test("refrigerator constant-running guide renders temperature-first diagnosis, safety, schema, and visual", async () => {
  const response = await render("/appliances/refrigerator-running-constantly");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Refrigerator Running Constantly\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/appliances\/refrigerator-running-constantly\//);
  assert.match(html, /Is it normal for a refrigerator to run all the time\?/);
  assert.match(html, /First, check whether the refrigerator is actually staying cold/);
  assert.match(html, /Is the compressor running, or are you hearing a fan\?/);
  assert.match(html, /Could blocked airflow or condenser conditions be responsible\?/);
  assert.match(html, /Can frost buildup cause a refrigerator to keep running\?/);
  assert.match(html, /Keep electrical and refrigeration systems closed/);
  assert.match(html, /40°F or below/);
  assert.match(html, /src="\/images\/refrigerator-running-constantly-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/refrigerator-running-constantly-patterns\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);
});

test("freezer frost guide renders design and location diagnosis, food safety, schema, visual, hub, and reciprocal routing", async () => {
  const response = await render("/appliances/freezer-frost-buildup");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is Frost Building Up in My Freezer\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/appliances\/freezer-frost-buildup\//);
  assert.match(html, /First, is the freezer manual-defrost or frost-free\?/);
  assert.match(html, /Where is the frost building up\?/);
  assert.match(html, /What does frost on the freezer&#x27;s back wall mean\?|What does frost on the freezer's back wall mean\?/);
  assert.match(html, /7 things to check when your freezer builds up frost/);
  assert.match(html, /How can you safely defrost a freezer\?/);
  assert.match(html, /Is the food still safe when frost builds up\?/);
  assert.match(html, /Sharp tools and added heat are not shortcuts/);
  assert.match(html, /0°F \(-18°C\) or below/);
  assert.match(html, /href="\/appliances\/refrigerator-running-constantly\/"/);
  assert.match(html, /src="\/images\/freezer-frost-buildup-causes\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/freezer-frost-buildup-causes\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const hub = await render("/appliances");
  assert.match(await hub.text(), /href="\/appliances\/freezer-frost-buildup\/"/);
  const reciprocal = await render("/appliances/refrigerator-running-constantly");
  assert.match(await reciprocal.text(), /href="\/appliances\/freezer-frost-buildup\/"/);
});

test("house sewer-gas odor guide renders emergency-first diagnosis, visual, schema, and reciprocal routing", async () => {
  const response = await render("/plumbing/house-smells-like-sewer-gas");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My House Smell Like Sewer Gas\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/house-smells-like-sewer-gas\//);
  assert.match(html, /First: Could this be a natural gas leak instead\?/);
  assert.match(html, /Do not diagnose a rotten-egg odor by smell/);
  assert.match(html, /What pattern does the sewer-like smell follow\?/);
  assert.match(html, /Could a dry P-trap be letting sewer gas in\?/);
  assert.match(html, /Can a bad toilet seal cause a sewer smell\?/);
  assert.match(html, /When is a sewer smell dangerous\?/);
  assert.match(html, /href="\/plumbing\/multiple-drains-back-up-at-same-time\/"/);
  assert.match(html, /href="\/plumbing\/toilet-gurgles-randomly\/"/);
  assert.match(html, /href="\/plumbing\/shower-drain-gurgles-when-toilet-flushes\/"/);
  assert.match(html, /src="\/images\/house-sewer-gas-odor-sources\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/house-sewer-gas-odor-sources\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/plumbing/multiple-drains-back-up-at-same-time");
  assert.match(await reciprocal.text(), /href="\/plumbing\/house-smells-like-sewer-gas\/"/);
});

test("water-heater popping guide renders sound distinctions, relief safety, schema, visual, and reciprocal routing", async () => {
  const response = await render("/plumbing/water-heater-popping-rumbling-noise");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Water Heater Making Popping Noises\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/water-heater-popping-rumbling-noise\//);
  assert.match(html, /What do popping, rumbling, crackling, hissing, and knocking suggest\?/);
  assert.match(html, /How can sediment make a water heater pop\?/);
  assert.match(html, /Gas and electric water heaters do not make every noise for the same reason/);
  assert.match(html, /Is a popping water heater dangerous\?/);
  assert.match(html, /Do not treat the relief system as a noise-control part/);
  assert.match(html, /Should you flush a water heater to stop the noise\?/);
  assert.match(html, /5 things to check when your water heater makes popping noises/);
  assert.match(html, /href="\/plumbing\/water-under-water-heater\/"/);
  assert.match(html, /href="\/plumbing\/sediment-in-water\/"/);
  assert.match(html, /src="\/images\/water-heater-popping-noises-causes\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/water-heater-popping-noises-causes\.webp/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const reciprocal = await render("/plumbing/water-under-water-heater");
  assert.match(await reciprocal.text(), /href="\/plumbing\/water-heater-popping-rumbling-noise\/"/);
});

test("furnace burning-smell guide renders early safety distinctions, visual, schema, hub, and reciprocal routing", async () => {
  const response = await render("/hvac/furnace-smells-like-burning");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Furnace Smell Like Burning When It Turns On\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /<h1[^>]*>Why Does My Furnace Smell Like Burning When It Turns On\?<\/h1>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/furnace-smells-like-burning\//);
  assert.match(html, /Mild dusty odor at the first seasonal startup/);
  assert.match(html, /Burning plastic, electrical, rubber, or hot-insulation odor/);
  assert.match(html, /Carbon monoxide is colorless and odorless/);
  assert.match(html, /src="\/images\/furnace-burning-smell-patterns\.webp"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/furnace-burning-smell-patterns\.webp/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const hub = await render("/hvac");
  assert.match(await hub.text(), /href="\/hvac\/furnace-smells-like-burning\/"/);
  const reciprocal = await render("/plumbing/house-smells-like-sewer-gas");
  assert.match(await reciprocal.text(), /href="\/hvac\/furnace-smells-like-burning\/"/);
});

test("smoke-alarm chirping guide renders emergency-first diagnosis, model boundaries, visual, schema, hub, and reciprocal routing", async () => {
  const response = await render("/electrical/smoke-alarm-chirping-after-battery-change");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Does My Smoke Alarm Keep Chirping After Changing the Battery\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /<h1[^>]*>Why Does My Smoke Alarm Keep Chirping After Changing the Battery\?<\/h1>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/electrical\/smoke-alarm-chirping-after-battery-change\//);
  assert.match(html, /First, is it chirping or sounding a full alarm\?/);
  assert.match(html, /Why does a smoke alarm still chirp with a new battery\?/);
  assert.match(html, /Why does my hardwired smoke alarm keep chirping\?/);
  assert.match(html, /Can a sealed-battery smoke alarm start chirping\?/);
  assert.match(html, /A full alarm changes the task/);
  assert.match(html, /7 things to check when a smoke alarm still chirps after a battery change/);
  assert.match(html, /href="\/electrical\/no-power-in-one-room\/"/);
  assert.match(html, /href="\/electrical\/circuit-breaker-keeps-tripping\/"/);
  assert.match(html, /src="\/images\/smoke-alarm-chirping-after-battery-change\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/smoke-alarm-chirping-after-battery-change\.webp/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const hub = await render("/electrical");
  assert.match(await hub.text(), /href="\/electrical\/smoke-alarm-chirping-after-battery-change\/"/);
  const reciprocal = await render("/electrical/no-power-in-one-room");
  assert.match(await reciprocal.text(), /href="\/electrical\/smoke-alarm-chirping-after-battery-change\/"/);
});

test("high-water-bill guide renders consumption-first diagnosis, visual, schema, hub, and reciprocal routing", async () => {
  const response = await render("/plumbing/water-bill-suddenly-high");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Water Bill Suddenly So High\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /<h1[^>]*>Why Is My Water Bill Suddenly So High\?<\/h1>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/water-bill-suddenly-high\//);
  assert.match(html, /First, did your water use increase or just the amount charged\?/);
  assert.match(html, /How can you tell whether the bill is incorrect\?/);
  assert.match(html, /How do you check a water meter for unexplained use\?/);
  assert.match(html, /Can a running toilet make your water bill spike\?/);
  assert.match(html, /Could estimated readings or meter replacement explain the increase\?/);
  assert.match(html, /The key fork in the diagnosis/);
  assert.match(html, /Do not use the house shutoff as a universal leak-location test/);
  assert.match(html, /href="\/plumbing\/toilet-keeps-running-after-flushing\/"/);
  assert.match(html, /href="\/moisture-and-mold\/wet-spot-on-wall\/"/);
  assert.match(html, /href="\/plumbing\/water-under-water-heater\/"/);
  assert.match(html, /src="\/images\/high-water-bill-diagnostic-guide\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/high-water-bill-diagnostic-guide\.webp/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const hub = await render("/plumbing");
  assert.match(await hub.text(), /href="\/plumbing\/water-bill-suddenly-high\/"/);
  const toilet = await render("/plumbing/toilet-keeps-running-after-flushing");
  assert.match(await toilet.text(), /href="\/plumbing\/water-bill-suddenly-high\/"/);
  const wetWall = await render("/moisture-and-mold/wet-spot-on-wall");
  assert.match(await wetWall.text(), /href="\/plumbing\/water-bill-suddenly-high\/"/);
});

test("furnace cold-air guide renders timing, thermostat, safety-control, heat-pump, schema, hub, and reciprocal routing", async () => {
  const response = await render("/hvac/furnace-blowing-cold-air");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Furnace Blowing Cold Air\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /<h1[^>]*>Why Is My Furnace Blowing Cold Air\?<\/h1>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/hvac\/furnace-blowing-cold-air\//);
  assert.match(html, /First, match the cold-air pattern/);
  assert.match(html, /Can a furnace blow cold air normally at startup or shutdown\?/);
  assert.match(html, /Could the thermostat fan setting be circulating unheated air\?/);
  assert.match(html, /Can a dirty filter or blocked airflow make the furnace blow cold air\?/);
  assert.match(html, /What if the heating system is actually a heat pump\?/);
  assert.match(html, /7 things to check when the furnace blows cold air/);
  assert.match(html, /href="\/hvac\/furnace-smells-like-burning\/"/);
  assert.match(html, /href="\/hvac\/weak-airflow-from-one-vent\/"/);
  assert.match(html, /src="\/images\/furnace-cold-air-diagnostic-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/furnace-cold-air-diagnostic-patterns\.webp/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const hub = await render("/hvac");
  assert.match(await hub.text(), /href="\/hvac\/furnace-blowing-cold-air\/"/);
  const reciprocal = await render("/hvac/furnace-smells-like-burning");
  assert.match(await reciprocal.text(), /href="\/hvac\/furnace-blowing-cold-air\/"/);
});

test("single-faucet low-flow guide renders fixture-scope diagnosis, visual, schema, hub, and reciprocal routing", async () => {
  const response = await render("/plumbing/low-water-pressure-one-faucet");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<title>Why Is My Water Pressure Low at Just One Faucet\? \| My House Is Doing What\?<\/title>/);
  assert.match(html, /<h1[^>]*>Why Is My Water Pressure Low at Just One Faucet\?<\/h1>/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/plumbing\/low-water-pressure-one-faucet\//);
  assert.match(html, /First, determine whether the low flow is isolated/);
  assert.match(html, /Low flow is not automatically low pressure/);
  assert.match(html, /Could the faucet aerator be clogged\?/);
  assert.match(html, /Is only the hot or cold side weak\?/);
  assert.match(html, /Could a shutoff valve or supply hose restrict flow\?/);
  assert.match(html, /What can you safely check before calling a plumber\?/);
  assert.match(html, /href="\/plumbing\/sediment-in-water\/"/);
  assert.match(html, /href="\/plumbing\/shower-water-pulsing\/"/);
  assert.match(html, /href="\/plumbing\/sink-leaking-from-drain\/"/);
  assert.match(html, /src="\/images\/low-water-pressure-one-faucet-patterns\.webp"/);
  assert.match(html, /width="1536" height="1024"/);
  assert.match(html, /https:\/\/myhouseisdoingwhat\.com\/images\/low-water-pressure-one-faucet-patterns\.webp/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(html, /FAQPage|SearchAction|github\.io|chatgpt\.site/);

  const hub = await render("/plumbing");
  assert.match(await hub.text(), /href="\/plumbing\/low-water-pressure-one-faucet\/"/);
  const reciprocal = await render("/plumbing/sediment-in-water");
  assert.match(await reciprocal.text(), /href="\/plumbing\/low-water-pressure-one-faucet\/"/);
});
