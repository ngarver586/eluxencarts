(function () {
  const PHONE = "+19043955452";
  const EMAIL = "hello@eluxencarts.com";
  // Formspree form ID (the part after /f/ in the form's endpoint). Empty = fall back to a prefilled email.
  const FORMSPREE_ID = "xaenbayy";

  // Photo paths in inventory.js are site-relative; make them absolute so /inventory/ and / both work.
  const inventory = (window.INVENTORY || []).map((c) => ({ ...c, photos: (c.photos || []).map((p) => (/^(\/|https?:)/.test(p) ? p : "/" + p)) }));

  const grid = document.getElementById("inventory-grid");
  const empty = document.getElementById("inventory-empty");
  const filtersEl = document.getElementById("filters");
  const state = { seats: "all", power: "all", lifted: false, streetLegal: false, sort: "new" };

  const money = (n) => (n ? "$" + n.toLocaleString("en-US") : "Call for price");
  const title = (c) => c.name || `${c.year} ${c.make} ${c.model}`;
  const fullName = (c) => `${c.year} ${c.make} ${c.model}`;
  const powerLabel = { lithium: "Lithium", "lead-acid": "Lead-acid", gas: "Gas" };
  const statusLabel = { available: "Available", pending: "Sale pending", sold: "Sold" };
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const mailLink = (c) => {
    const subject = c.inquirySubject || `Inquiry: ${fullName(c)} ${money(c.price)}`;
    const body = `Hi Eluxen Carts,\n\nI'm interested in the ${fullName(c)} listed at ${money(c.price)}. Is it still available?\n\nThanks!`;
    return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  const has = (v) => v !== undefined && v !== null && v !== "";
  const chevron = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}"/></svg>`;
  const photoNav = (n) => n > 1
    ? `<button class="photo-nav photo-nav--prev" data-step="-1" aria-label="Previous photo">${chevron(-1)}</button><button class="photo-nav photo-nav--next" data-step="1" aria-label="Next photo">${chevron(1)}</button>`
    : "";
  const wrapIndex = (i, n) => (i + n) % n;
  // Horizontal swipe on touch screens: calls onSwipe(-1|1) and reports whether it fired.
  function swipe(el, onSwipe) {
    let x0 = null, y0 = 0;
    el.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx < 0 ? 1 : -1);
    });
  }

  function specs(c, full) {
    return [
      ["Seats", c.seats],
      ["Battery", [c.voltage, powerLabel[c.power]].filter(Boolean).join(" ")],
      ["Top speed", c.topSpeed],
      ["Battery pack", full ? c.batteryDetail : undefined],
      ["Miles", has(c.miles) ? c.miles.toLocaleString("en-US") : undefined],
      ["Range", c.range],
      ["Lifted", has(c.lifted) ? (c.lifted ? "Yes" : "No") : undefined],
      ["Street legal", has(c.streetLegal) ? (c.streetLegal ? "Yes" : "No") : undefined],
      ["Battery year", c.batteryYear],
      ["Color", c.color],
      ["Warranty", c.warranty],
      ["Location", c.location]
    ].filter(([, v]) => has(v));
  }

  const ctas = (c, withEmail) => c.status === "sold" ? `
    <div class="card__ctas">
      <a class="btn btn--primary" href="sms:${PHONE}?&body=${encodeURIComponent(`Hi Eluxen, I saw the ${fullName(c)} sold. I'm looking for something like it.`)}">Text us for one like it</a>
      ${c.reportUrl ? `<a class="btn btn--ghost" href="${esc(c.reportUrl)}" target="_blank" rel="noopener">View the Cart Report ↗</a>` : ""}
    </div>` : `
    <div class="card__ctas">
      <a class="btn btn--primary" href="tel:${PHONE}">Schedule a walkthrough</a>
      ${c.reportUrl ? `<a class="btn btn--ghost" href="${esc(c.reportUrl)}" target="_blank" rel="noopener">View the Cart Report ↗</a>` : ""}
    </div>
    ${withEmail ? `<a class="detail__email" href="${mailLink(c)}">Or email about this cart</a>` : ""}`;

  function card(c) {
    const s = specs(c).slice(0, 4);
    const tags = c.highlights || [];
    const shown = tags.slice(0, 3);
    return `
      <article class="card${c.status === "sold" ? " is-sold" : ""}">
        <div class="card__photo" data-id="${esc(c.id)}" data-i="0">
          <button class="card__media" data-open="${esc(c.id)}" aria-label="View photos and details for ${esc(title(c))}">
            <img src="${esc(c.photos[0])}" alt="${esc(fullName(c))}" loading="lazy" />
            <span class="pill pill--${c.status}">${statusLabel[c.status]}</span>
            ${c.photos.length > 1 ? `<span class="card__count">1 / ${c.photos.length}</span>` : ""}
          </button>
          ${photoNav(c.photos.length)}
        </div>
        <div class="card__body">
          <div class="card__top">
            <div>
              <p class="card__meta">${esc(c.year)}${c.location ? ` · ${esc(c.location)}` : ""}</p>
              <h3>${esc(title(c))}</h3>
            </div>
            <p class="card__price">${money(c.price)}</p>
          </div>
          <dl class="specs">${s.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
          ${c.summary ? `<p class="card__summary">${esc(c.summary)}</p>` : ""}
          ${shown.length ? `<ul class="tags">${shown.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
          ${ctas(c, false)}
          <button class="card__details linklike" data-open="${esc(c.id)}">See all photos &amp; full details</button>
        </div>
      </article>`;
  }

  // Sold carts sit in a compact "Recently sold" row under the live inventory.
  const soldGrid = document.getElementById("sold-grid");
  const soldWrap = document.getElementById("sold");
  const soldCard = (c) => `
      <button class="sold-card" data-open="${esc(c.id)}" aria-label="See photos and details for the sold ${esc(fullName(c))}">
        <img src="${esc(c.photos[0])}" alt="" loading="lazy" />
        <span class="sold-card__body">
          <span class="sold-card__name">${esc(c.year)} ${esc(c.make)} ${esc(c.model)}</span>
          <span class="sold-card__price">Sold${c.price ? ` · ${money(c.price)}` : ""}</span>
        </span>
      </button>`;

  function render() {
    if (!grid) return;
    const live = inventory.filter((c) => c.status !== "sold");
    const sold = inventory.filter((c) => c.status === "sold");
    soldWrap.hidden = !sold.length;
    soldGrid.innerHTML = sold.map(soldCard).join("");

    let list = live.filter((c) => {
      if (state.seats !== "all" && (state.seats === "6" ? c.seats < 6 : c.seats !== +state.seats)) return false;
      if (state.power !== "all" && c.power !== state.power) return false;
      if (state.lifted && !c.lifted) return false;
      if (state.streetLegal && !c.streetLegal) return false;
      return true;
    });
    if (state.sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (state.sort === "price-desc") list.sort((a, b) => b.price - a.price);
    filtersEl.hidden = live.length < 2;
    empty.hidden = live.length > 0;
    grid.classList.toggle("is-single", list.length === 1);
    grid.innerHTML = list.length
      ? list.map(card).join("")
      : live.length ? `<p class="no-match">No carts match those filters. <button class="linklike" id="reset">Clear filters</button></p>` : "";
  }

  filtersEl?.addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    state[b.dataset.filter] = b.dataset.value;
    filtersEl.querySelectorAll(`.chip[data-filter="${b.dataset.filter}"]`).forEach((x) => x.classList.toggle("is-on", x === b));
    render();
  });
  filtersEl?.addEventListener("change", (e) => {
    if (e.target.id === "sort") state.sort = e.target.value;
    else if (e.target.dataset.filter) state[e.target.dataset.filter] = e.target.checked;
    render();
  });
  grid?.addEventListener("click", (e) => {
    if (e.target.id === "reset") {
      Object.assign(state, { seats: "all", power: "all", lifted: false, streetLegal: false });
      filtersEl.querySelectorAll(".chip").forEach((x) => x.classList.toggle("is-on", x.dataset.value === "all"));
      filtersEl.querySelectorAll("input[type=checkbox]").forEach((x) => (x.checked = false));
      render();
      return;
    }
    const step = e.target.closest(".card__photo .photo-nav");
    if (step) { stepCard(step.closest(".card__photo"), +step.dataset.step); return; }
    const o = e.target.closest("[data-open]");
    if (o) {
      const photo = o.closest(".card__photo");
      openDetail(o.dataset.open, photo ? +photo.dataset.i : 0);
    }
  });

  soldGrid?.addEventListener("click", (e) => {
    const o = e.target.closest("[data-open]");
    if (o) openDetail(o.dataset.open);
  });

  // Card photo arrows: step through a listing's photos in place.
  function stepCard(el, d) {
    const c = inventory.find((x) => x.id === el.dataset.id);
    if (!c || c.photos.length < 2) return;
    const i = wrapIndex(+el.dataset.i + d, c.photos.length);
    el.dataset.i = i;
    el.querySelector(".card__media img").src = c.photos[i];
    el.querySelector(".card__count").textContent = `${i + 1} / ${c.photos.length}`;
  }
  let touch = null;
  grid?.addEventListener("touchstart", (e) => {
    const el = e.target.closest(".card__photo");
    touch = el ? { el, x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  grid?.addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) stepCard(touch.el, dx < 0 ? 1 : -1);
    touch = null;
  });

  // Detail dialog
  const dlg = document.getElementById("detail");
  const body = document.getElementById("detail-body");
  let current = null;
  function showPhoto(i) {
    if (!current) return;
    current.i = wrapIndex(i, current.c.photos.length);
    document.getElementById("detail-main").src = current.c.photos[current.i];
    const count = dlg.querySelector(".detail__count");
    if (count) count.textContent = `${current.i + 1} / ${current.c.photos.length}`;
    dlg.querySelectorAll(".detail__thumbs button").forEach((x, n) => {
      x.classList.toggle("is-on", n === current.i);
      if (n === current.i) x.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }
  function openDetail(id, start = 0) {
    const c = inventory.find((x) => x.id === id);
    if (!c) return;
    current = { c, i: 0 };
    const desc = Array.isArray(c.description) ? c.description : c.description ? [c.description] : c.summary ? [c.summary] : [];
    body.innerHTML = `
      <div class="detail__gallery">
        <div class="detail__stage">
          <img id="detail-main" src="${esc(c.photos[0])}" alt="${esc(fullName(c))}" />
          ${photoNav(c.photos.length)}
          ${c.photos.length > 1 ? `<span class="detail__count">1 / ${c.photos.length}</span>` : ""}
        </div>
        ${c.photos.length > 1 ? `<div class="detail__thumbs">${c.photos.map((p, i) => `<button data-i="${i}" class="${i ? "" : "is-on"}" aria-label="Photo ${i + 1}"><img src="${esc(p)}" alt="" /></button>`).join("")}</div>` : ""}
      </div>
      <div class="detail__info">
        <span class="pill pill--${c.status}">${statusLabel[c.status]}</span>
        <p class="card__meta">${esc(fullName(c))}${c.location ? ` · ${esc(c.location)}` : ""}</p>
        <h2 id="detail-title">${esc(title(c))}</h2>
        <p class="detail__price">${money(c.price)}</p>
        <dl class="specs specs--full">${specs(c, true).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        ${c.highlights?.length ? `<ul class="tags">${c.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
        <div class="detail__desc">${desc.map((d) => `<p>${esc(d)}</p>`).join("")}</div>
        <p class="detail__note">Want it louder, brighter, or a different look? Upgrades can be installed before delivery. <a href="/#upgrades" data-close>See pricing</a></p>
        ${ctas(c, true)}
      </div>`;
    dlg.showModal();
    if (start) showPhoto(start);
  }
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest(".detail__close") || e.target.closest("[data-close]")) dlg.close();
    const t = e.target.closest(".detail__thumbs button");
    if (t) showPhoto(+t.dataset.i);
    const step = e.target.closest(".detail__stage .photo-nav");
    if (step) showPhoto(current.i + +step.dataset.step);
  });
  dlg.addEventListener("keydown", (e) => {
    if (!current || current.c.photos.length < 2) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); showPhoto(current.i - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); showPhoto(current.i + 1); }
  });
  // The homepage carousel opens the same detail dialog.
  window.openCartDetail = openDetail;

  swipe(body, (d) => { if (current && current.c.photos.length > 1) showPhoto(current.i + d); });

  // Mobile menu
  const menuBtn = document.querySelector(".menu-btn");
  const nav = document.getElementById("nav");
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { nav.classList.remove("is-open"); menuBtn.setAttribute("aria-expanded", "false"); }
  });

  // Contact form -> Formspree (or a prefilled email when no form ID is set)
  const form = document.getElementById("contact-form");
  const formStatus = document.getElementById("form-status");
  const formFine = form?.querySelector(".form__fine");
  if (form && !FORMSPREE_ID) formFine.textContent = "Opens your email app with your message filled in.";
  const showStatus = (kind, html) => {
    formStatus.className = `form__status form__status--${kind}`;
    formStatus.innerHTML = html;
    formStatus.hidden = false;
  };
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    if (f.get("_gotcha")) return;
    const subject = `${f.get("topic")}: ${f.get("name")}`;
    if (!FORMSPREE_ID) {
      const text = `${f.get("message")}\n\nName: ${f.get("name")}\nReply to: ${f.get("reply")}`;
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      return;
    }
    f.set("_subject", `Website: ${subject}`);
    // Formspree sends its autoresponse to a field named "email": pull one out of the combined field.
    const replyEmail = ((String(f.get("reply")).match(/[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+/) || [])[0] || "").replace(/\.+$/, "");
    if (replyEmail) { f.set("_replyto", replyEmail); f.set("email", replyEmail); }
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Sending…";
    formStatus.hidden = true;
    try {
      const res = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, { method: "POST", body: f, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // Google Ads form_submit conversion: only counted once Formspree accepts the form.
      if (window.gtag) gtag("event", "conversion", { send_to: "AW-18531936305/8FCFCKLPgMYdELHQ24RF", event_label: location.pathname });
      form.reset();
      showStatus("ok", `<strong>Thanks, ${esc(f.get("name"))}. Your message is on its way.</strong> We'll get back to you at ${esc(f.get("reply"))}.`);
    } catch (err) {
      showStatus("err", `<strong>That didn't send.</strong> Please text or call <a href="sms:${PHONE}">(904) 395-5452</a>, or email <a href="mailto:${EMAIL}">${EMAIL}</a>.`);
    } finally {
      btn.disabled = false;
      btn.textContent = "Send message";
    }
  });

  document.getElementById("year").textContent = new Date().getFullYear();
  render();

  // Google reviews from reviews.json (refreshed daily by .github/workflows/google-reviews.yml).
  const stars = (n) => {
    const full = Math.round(n * 2) / 2;
    return `<span class="stars" role="img" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map((i) =>
      `<i class="${full >= i ? "on" : full >= i - 0.5 ? "half" : ""}"></i>`).join("")}</span>`;
  };
  fetch("/reviews.json", { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || !d.rating || !d.count || !d.reviews?.length) return;
      const section = document.getElementById("reviews");
      if (!section) return;
      const score = document.getElementById("reviews-score");
      score.href = d.url;
      score.innerHTML = `<strong>${d.rating.toFixed(1)}</strong>${stars(d.rating)}<span>${d.count} Google review${d.count === 1 ? "" : "s"}</span>`;
      document.getElementById("reviews-all").href = d.url;
      document.getElementById("reviews-grid").innerHTML = d.reviews.slice(0, 4).map((r) => `
        <figure class="review">
          ${stars(r.rating)}
          <blockquote>${esc(r.text)}</blockquote>
          <figcaption>
            ${r.photo ? `<img src="${esc(r.photo)}" alt="" width="36" height="36" loading="lazy" referrerpolicy="no-referrer" />` : `<span class="review__initial">${esc(r.author.charAt(0))}</span>`}
            <span><a href="${esc(r.authorUrl || d.url)}" target="_blank" rel="noopener">${esc(r.author)}</a><small>${esc(r.when)} on Google</small></span>
          </figcaption>
        </figure>`).join("");
      section.hidden = false;
    })
    .catch(() => {});
})();
