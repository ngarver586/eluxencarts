// Builds a shareable page for every cart in inventory.js: /carts/<id>/index.html
// with Open Graph / Twitter link-preview tags, a 1200x630 preview image (/images/share/<id>.jpg),
// Product structured data, and the sitemap entries. Pages for carts no longer in inventory.js are removed.
//
// Run from the repo root:  npm i --no-save sharp && node scripts/build-cart-pages.mjs
// GitHub Actions runs it on every push to main that touches inventory.js (.github/workflows/cart-pages.yml).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import sharp from "sharp";

const SITE = "https://eluxencarts.com";
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const write = (p, s) => {
  const f = path.join(root, p);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  if (fs.existsSync(f) && fs.readFileSync(f, "utf8") === s) return;
  fs.writeFileSync(f, s);
  console.log("wrote", p);
};

const sandbox = { window: {} };
vm.runInNewContext(read("inventory.js"), sandbox);
const inventory = sandbox.window.INVENTORY || [];

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const money = (n) => (n ? "$" + n.toLocaleString("en-US") : "Call for price");
const fullName = (c) => `${c.year} ${c.make} ${c.model}`;
const title = (c) => c.name || fullName(c);
const abs = (p) => (/^https?:/.test(p) ? p : SITE + "/" + p.replace(/^\//, ""));
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s);
const statusLabel = { available: "Available", pending: "Sale pending", sold: "Sold" };
const powerLabel = { lithium: "Lithium", "lead-acid": "Lead-acid", gas: "Gas" };

// The cart pages share the inventory page's header, footer, scripts and dialog.
const template = read("inventory/index.html");
const mainStart = template.indexOf("<main");
const mainEnd = template.indexOf("</main>") + "</main>".length;
if (mainStart < 0 || mainEnd < mainStart) throw new Error("inventory/index.html has no <main>");

function page(c) {
  const url = `${SITE}/carts/${encodeURIComponent(c.id)}/`;
  const image = `${SITE}/images/share/${c.id}.jpg`;
  const ogTitle = c.status === "sold"
    ? `Sold: ${fullName(c)} | Eluxen Carts`
    : `${fullName(c)} · ${money(c.price)} | Eluxen Carts`;
  const specBits = [
    c.seats && `${c.seats} seats`,
    [c.voltage, powerLabel[c.power]].filter(Boolean).join(" "),
    c.lifted && "lifted",
    c.topSpeed,
    c.miles !== undefined && `${c.miles.toLocaleString("en-US")} miles`
  ].filter(Boolean).join(", ");
  const desc = clip(`${statusLabel[c.status]}${c.price ? `, ${money(c.price)}` : ""}. ${specBits}. ${c.summary || ""}`.replace(/\s+/g, " ").trim(), 155);
  const text = Array.isArray(c.description) ? c.description : c.description ? [c.description] : c.summary ? [c.summary] : [];
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${fullName(c)} golf cart`,
    description: text.join(" ") || desc,
    image: (c.photos || []).map(abs),
    brand: { "@type": "Brand", name: c.make },
    ...(c.color ? { color: c.color } : {}),
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "USD",
      ...(c.price ? { price: c.price } : {}),
      availability: c.status === "available" ? "https://schema.org/InStock" : c.status === "pending" ? "https://schema.org/LimitedAvailability" : "https://schema.org/SoldOut",
      seller: { "@id": SITE + "/#business", "@type": "LocalBusiness", name: "Eluxen Carts", url: SITE + "/" }
    }
  };
  const meta = `
  <link rel="canonical" href="${url}" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="Eluxen Carts" />
  <meta property="og:url" content="${url}" />
  <meta property="og:title" content="${esc(ogTitle)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:secure_url" content="${image}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${esc(fullName(c))}" />
  ${c.price ? `<meta property="product:price:amount" content="${c.price}" />
  <meta property="product:price:currency" content="USD" />
  ` : ""}<meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(ogTitle)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${image}" />
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;

  // Static fallback for link-preview crawlers and no-JS visitors; app.js swaps in the full gallery.
  const main = `<main id="top" class="cart-page">
    <div class="wrap">
      <p class="cart-page__crumbs"><a href="/inventory/">&larr; All inventory</a></p>
      <div class="cart-page__panel" id="cart-detail" data-cart="${esc(c.id)}">
        <div class="detail__gallery">
          <div class="detail__stage"><img class="detail__main" src="/${esc(c.photos[0].replace(/^\//, ""))}" alt="${esc(fullName(c))}" /></div>
        </div>
        <div class="detail__info">
          <span class="pill pill--${c.status}">${statusLabel[c.status]}</span>
          <p class="card__meta">${esc(fullName(c))}${c.location ? ` · ${esc(c.location)}` : ""}</p>
          <h1 id="cart-title">${esc(title(c))}</h1>
          <p class="detail__price">${money(c.price)}</p>
          <div class="detail__desc">${text.map((d) => `<p>${esc(d)}</p>`).join("")}</div>
          <div class="card__ctas"><a class="btn btn--primary" href="tel:+19043955452">Call (904) 395-5452</a></div>
        </div>
      </div>
    </div>
  </main>`;

  // Kept near 60 characters so Google shows the whole title.
  const pageTitle = c.status === "sold"
    ? `Sold: ${fullName(c)} | Eluxen Carts`
    : `${fullName(c)} for Sale, ${money(c.price)} | Eluxen Carts`;
  let html = template.slice(0, mainStart) + main + template.slice(mainEnd);
  html = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(pageTitle)}</title>`)
    // The inventory page's own canonical and link-preview tags must not leak into cart pages.
    .replace(/\n[ \t]*<link rel="canonical"[^>]*>/g, "")
    .replace(/\n[ \t]*<meta (?:property="og:|name="twitter:)[^>]*>/g, "")
    .replace(/<meta name="description"[^>]*\/>/, `<meta name="description" content="${esc(desc)}" />${meta}`)
    .replace(' aria-current="page"', "");
  return `<!-- Generated by scripts/build-cart-pages.mjs from inventory.js. Edit inventory.js, not this file. -->\n${html}`;
}

async function shareImage(c) {
  const out = path.join(root, "images/share", `${c.id}.jpg`);
  const src = path.join(root, c.photos[0].replace(/^\//, ""));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  // Whole cart in frame (no cropped roof or wheels), on a blurred fill of the same photo.
  const backdrop = await sharp(src).resize(1200, 630, { fit: "cover" }).blur(30).modulate({ brightness: 0.7 }).toBuffer();
  const photo = await sharp(src).resize(1200, 630, { fit: "inside" }).toBuffer();
  const buf = await sharp(backdrop).composite([{ input: photo, gravity: "centre" }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  if (fs.existsSync(out) && Buffer.compare(fs.readFileSync(out), buf) === 0) return;
  fs.writeFileSync(out, buf);
  console.log("wrote", path.relative(root, out));
}

const ids = new Set();
for (const c of inventory) {
  if (!c.id || !/^[a-z0-9-]+$/.test(c.id)) throw new Error(`Cart id must be lowercase letters, numbers and dashes: ${c.id}`);
  if (ids.has(c.id)) throw new Error(`Duplicate cart id: ${c.id}`);
  ids.add(c.id);
  write(`carts/${c.id}/index.html`, page(c));
  await shareImage(c);
}

// Remove pages and images of carts that were taken out of inventory.js.
for (const dir of fs.existsSync(path.join(root, "carts")) ? fs.readdirSync(path.join(root, "carts")) : []) {
  if (!ids.has(dir) && fs.existsSync(path.join(root, "carts", dir, "index.html"))) {
    fs.rmSync(path.join(root, "carts", dir), { recursive: true });
    console.log("removed", `carts/${dir}/`);
  }
}
for (const f of fs.existsSync(path.join(root, "images/share")) ? fs.readdirSync(path.join(root, "images/share")) : []) {
  if (f.endsWith(".jpg") && !ids.has(f.slice(0, -4))) {
    fs.rmSync(path.join(root, "images/share", f));
    console.log("removed", `images/share/${f}`);
  }
}

// Sitemap: cart pages live between the carts markers.
const sitemap = read("sitemap.xml");
const entries = inventory.map((c) => `  <url><loc>${SITE}/carts/${c.id}/</loc><changefreq>weekly</changefreq><priority>${c.status === "sold" ? "0.5" : "0.9"}</priority></url>`).join("\n");
const block = `  <!-- carts:start (generated by scripts/build-cart-pages.mjs) -->\n${entries}\n  <!-- carts:end -->`;
write("sitemap.xml", /<!-- carts:start[\s\S]*?<!-- carts:end -->/.test(sitemap)
  ? sitemap.replace(/  <!-- carts:start[\s\S]*?<!-- carts:end -->/, block)
  : sitemap.replace("</urlset>", `${block}\n</urlset>`));
