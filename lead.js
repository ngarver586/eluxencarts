// Shared lead helpers, loaded on every main page:
//  1. adds a "Lead source" line to every form, so a Formspree email says which ad or site it came from
//  2. fills Google rating badges ([data-rating]) and review grids ([data-reviews]) from reviews.json
//  3. sends the short quote forms (.quick-form) to Formspree
//  4. Google Analytics and the Meta pixel: page views, plus call, text, book and form events.
//     Keep names, phones, emails and form text out of these events. /privacy/ describes what is sent.
(function () {
  const PHONE = "+19043955452";
  const EMAIL = "hello@eluxencarts.com";
  const FORMSPREE_ID = "xaenbayy";
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

  // ---- Lead source: first page of the visit wins, kept for this browser tab only.
  const readSource = () => {
    const q = new URLSearchParams(location.search);
    const utm = ["utm_source", "utm_campaign", "utm_content"].map((k) => q.get(k)).filter(Boolean).join(" / ").slice(0, 200);
    let from = "Direct or unknown";
    let ref = "";
    try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (_) { /* unreadable referrer */ }
    if (q.has("gclid") || q.has("gbraid") || q.has("wbraid")) from = `Google ad${utm ? ` (${utm})` : ""}`;
    else if (utm) from = utm;
    else if (ref && ref !== location.hostname) from = ref;
    return `${from}, landed on ${location.pathname}`;
  };
  let source = "";
  try {
    source = sessionStorage.getItem("lead-source") || readSource();
    sessionStorage.setItem("lead-source", source);
  } catch (_) { source = readSource(); }
  window.leadSource = () => source;
  // Fires whenever any script on the page builds FormData from a form.
  document.addEventListener("formdata", (e) => {
    e.formData.set("Lead source", source);
    e.formData.set("Page", location.pathname);
  });

  // ---- Analytics
  const GA4_ID = "G-4WKJFMSK8M";
  const PIXEL_ID = "579400522228542"; // shared with cartfol.io: filter by eluxencarts.com in Events Manager
  if (window.gtag) gtag("config", GA4_ID);
  // Skip the Meta pixel for browsers that ask not to be tracked across sites.
  if (!navigator.globalPrivacyControl) {
    if (!window.fbq) {
      const n = (window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); });
      window._fbq = window._fbq || n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      const t = document.createElement("script");
      t.async = true;
      t.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(t);
    }
    // No automatic button or page-detail capture: only the events sent below.
    fbq("set", "autoConfig", false, PIXEL_ID);
    fbq("init", PIXEL_ID);
    fbq("track", "PageView");
  }
  const EVENTS = {
    call: ["call_click", "Contact"],
    text: ["text_click", "Contact"],
    book: ["book_click", "Schedule"],
    form: ["generate_lead", "Lead"],
  };
  // Google Ads conversions are sent separately, from the page head and each form script.
  window.trackLead = (kind) => {
    const [ga, meta] = EVENTS[kind];
    if (window.gtag) gtag("event", ga, { send_to: GA4_ID, method: kind });
    if (window.fbq) fbq("track", meta, { content_category: kind });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="tel:"],a[href^="sms:"],a[href*="book.squareup.com"]');
    if (!a) return;
    const href = a.getAttribute("href");
    window.trackLead(href.startsWith("tel:") ? "call" : href.startsWith("sms:") ? "text" : "book");
  }, true);

  // ---- Google rating and reviews
  const badges = document.querySelectorAll("[data-rating]");
  const grids = document.querySelectorAll("[data-reviews]");
  if (badges.length || grids.length) {
    const stars = (n) => `<span class="stars" role="img" aria-label="${Number(n)} out of 5 stars">${[1, 2, 3, 4, 5].map((i) =>
      `<i class="${n >= i ? "on" : n >= i - 0.5 ? "half" : ""}"></i>`).join("")}</span>`;
    fetch("/reviews.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || !d.rating || !d.count) return;
        badges.forEach((b) => {
          b.href = d.url;
          b.innerHTML = `${stars(d.rating)}<span>${d.rating.toFixed(1)} from ${Number(d.count)} Google review${d.count === 1 ? "" : "s"}</span>`;
          b.classList.add("is-ready");
        });
        if (!d.reviews?.length) return;
        grids.forEach((g) => {
          g.innerHTML = d.reviews.slice(0, 3).map((r) => `
            <figure class="review">
              ${stars(r.rating)}
              <blockquote>${esc(r.text)}</blockquote>
              <figcaption><span><a href="${esc(r.authorUrl || d.url)}" target="_blank" rel="noopener">${esc(r.author)}</a><small>${esc(r.when)} on Google</small></span></figcaption>
            </figure>`).join("");
          g.closest("section").hidden = false;
        });
      })
      .catch(() => {});
  }

  // ---- Short quote forms
  document.querySelectorAll(".quick-form").forEach((form) => {
    const status = form.querySelector(".form__status");
    const btn = form.querySelector("button[type=submit]");
    const label = btn.textContent;
    const show = (kind, html) => {
      status.className = `form__status form__status--${kind}`;
      status.innerHTML = html;
      status.hidden = false;
    };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      if (f.get("_gotcha")) return;
      const missing = ["cart", "name", "phone"].filter((n) => {
        const el = form.elements[n];
        const bad = !el.value.trim();
        el.setAttribute("aria-invalid", bad ? "true" : "false");
        return bad;
      });
      if (missing.length) {
        show("err", "<strong>Almost there.</strong> Fill in your cart, name and phone.");
        form.elements[missing[0]].focus();
        return;
      }
      f.set("_subject", `${f.get("topic")}: ${f.get("cart")} · ${f.get("name")}`);
      btn.disabled = true;
      btn.textContent = "Sending…";
      status.hidden = true;
      try {
        const res = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, { method: "POST", body: f, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        // Google Ads form_submit conversion: only counted once Formspree accepts the form.
        if (window.gtag) gtag("event", "conversion", { send_to: "AW-18531936305/8FCFCKLPgMYdELHQ24RF", event_label: location.pathname });
        window.trackLead?.("form");
        form.reset();
        show("ok", `<strong>Got it, ${esc(f.get("name"))}.</strong> We'll text ${esc(f.get("phone"))}. Want to speed it up? Text a photo of the cart to <a href="sms:${PHONE}">(904) 395-5452</a>.`);
      } catch (err) {
        show("err", `<strong>That didn't send.</strong> Please text or call <a href="tel:${PHONE}">(904) 395-5452</a>, or email <a href="mailto:${EMAIL}">${EMAIL}</a>.`);
      } finally {
        btn.disabled = false;
        btn.textContent = label;
      }
    });
  });
})();
