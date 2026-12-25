(function () {
  const PHONE = "+19043955452";
  const EMAIL = "hello@eluxencarts.com";
  // Formspree form ID (the part after /f/ in the form's endpoint). Empty = fall back to a prefilled email.
  const FORMSPREE_ID = "xaenbayy";
  const SITE = "https://eluxencarts.com";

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
          <div class="card__links">
            <a class="card__details" href="/carts/${esc(c.id)}/" data-open="${esc(c.id)}">See all photos &amp; full details</a>
            ${shareButton(c)}
          </div>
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
      // The details link is a real link to the cart's page; a plain click opens the dialog, Cmd/Ctrl-click a new tab.
      if (o.tagName === "A" && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
      e.preventDefault();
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

  // Cart detail: the same gallery + info layout is used in the dialog and on each cart's own page (/carts/<id>/).
  function detailHTML(c, inDialog) {
    const desc = Array.isArray(c.description) ? c.description : c.description ? [c.description] : c.summary ? [c.summary] : [];
    const H = inDialog ? "h2" : "h1";
    return `
      <div class="detail__gallery">
        <div class="detail__stage">
          <img class="detail__main" src="${esc(c.photos[0])}" alt="${esc(fullName(c))}" />
          ${photoNav(c.photos.length)}
          ${c.photos.length > 1 ? `<span class="detail__count">1 / ${c.photos.length}</span>` : ""}
        </div>
        ${c.photos.length > 1 ? `<div class="detail__thumbs">${c.photos.map((p, i) => `<button data-i="${i}" class="${i ? "" : "is-on"}" aria-label="Photo ${i + 1}"><img src="${esc(p)}" alt="" /></button>`).join("")}</div>` : ""}
      </div>
      <div class="detail__info">
        <div class="detail__top">
          <span class="pill pill--${c.status}">${statusLabel[c.status]}</span>
          ${shareButton(c)}
        </div>
        <p class="card__meta">${esc(fullName(c))}${c.location ? ` · ${esc(c.location)}` : ""}</p>
        <${H} id="${inDialog ? "detail-title" : "cart-title"}">${esc(title(c))}</${H}>
        <p class="detail__price">${money(c.price)}</p>
        <dl class="specs specs--full">${specs(c, true).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        ${c.highlights?.length ? `<ul class="tags">${c.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
        <div class="detail__desc">${desc.map((d) => `<p>${esc(d)}</p>`).join("")}</div>
        <p class="detail__note">Want it louder, brighter, or a different look? Upgrades can be installed before delivery. <a href="/#upgrades" data-close>See pricing</a></p>
        ${ctas(c, true)}
      </div>`;
  }

  // Photo gallery inside a rendered detail (arrows, thumbnails, swipe). Returns a step function for keyboard use.
  function gallery(root, c, start) {
    let i = 0;
    const show = (n) => {
      i = wrapIndex(n, c.photos.length);
      root.querySelector(".detail__main").src = c.photos[i];
      const count = root.querySelector(".detail__count");
      if (count) count.textContent = `${i + 1} / ${c.photos.length}`;
      root.querySelectorAll(".detail__thumbs button").forEach((x, k) => {
        x.classList.toggle("is-on", k === i);
        if (k === i) x.scrollIntoView({ block: "nearest", inline: "nearest" });
      });
    };
    if (start) show(start);
    return { show, step: (d) => { if (c.photos.length > 1) show(i + d); } };
  }
  function bindGallery(root, getG) {
    root.addEventListener("click", (e) => {
      const g = getG();
      if (!g) return;
      const t = e.target.closest(".detail__thumbs button");
      if (t) g.show(+t.dataset.i);
      const step = e.target.closest(".detail__stage .photo-nav");
      if (step) g.step(+step.dataset.step);
    });
    swipe(root, (d) => getG()?.step(d));
  }
  const arrowKeys = (getG) => (e) => {
    const g = getG();
    if (!g || e.target.closest("input, textarea, select, .share-menu")) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); g.step(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); g.step(1); }
  };

  // Detail dialog
  const dlg = document.getElementById("detail");
  const body = document.getElementById("detail-body");
  let dlgGallery = null;
  function openDetail(id, start = 0) {
    const c = inventory.find((x) => x.id === id);
    if (!c || !dlg) return;
    body.innerHTML = detailHTML(c, true);
    dlg.showModal();
    dlgGallery = gallery(body, c, start);
  }
  if (dlg) {
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest(".detail__close") || e.target.closest("[data-close]")) dlg.close();
    });
    dlg.addEventListener("keydown", arrowKeys(() => dlgGallery));
    dlg.addEventListener("close", () => { dlgGallery = null; closeShareMenu(); });
    bindGallery(body, () => dlgGallery);
  }
  // The homepage carousel opens the same detail dialog.
  window.openCartDetail = openDetail;
  // Old-style deep links (/inventory/#<cart-id>) open that cart's detail.
  const hashId = decodeURIComponent(location.hash.slice(1));
  if (dlg && hashId && inventory.some((c) => c.id === hashId)) openDetail(hashId);

  // A cart's own page: the static fallback in #cart-detail is replaced by the full interactive detail.
  const cartPage = document.getElementById("cart-detail");
  const pageCart = cartPage && inventory.find((x) => x.id === cartPage.dataset.cart);
  if (pageCart) {
    cartPage.innerHTML = detailHTML(pageCart, false);
    const g = gallery(cartPage, pageCart, 0);
    bindGallery(cartPage, () => g);
    document.addEventListener("keydown", (e) => { if (!dlg?.open) arrowKeys(() => g)(e); });
  }

  // Sharing: every cart has a stable page at https://eluxencarts.com/carts/<id>/ with its own link preview.
  function shareButton(c) {
    return `<button class="share-btn" type="button" data-share="${esc(c.id)}" aria-haspopup="true" aria-label="Share the ${esc(fullName(c))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/></svg><span>Share</span></button>`;
  }
  const cartUrl = (c) => `${SITE}/carts/${encodeURIComponent(c.id)}/`;
  const shareText = (c) => c.status === "sold"
    ? `Sold by Eluxen Carts: ${fullName(c)}`
    : `${fullName(c)}${c.price ? ` for ${money(c.price)}` : ""} at Eluxen Carts`;
  const track = (method, c) => { if (window.gtag) gtag("event", "share", { method, content_type: "cart", item_id: c.id }); };
  const icons = {
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/></svg>',
    sms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg>'
  };
  let menu = null;
  function closeShareMenu() {
    if (!menu) return;
    menu.opener?.setAttribute("aria-expanded", "false");
    menu.remove();
    menu = null;
  }
  async function copyLink(url) {
    try { await navigator.clipboard.writeText(url); return true; } catch (e) {
      const t = document.createElement("textarea");
      t.value = url; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0";
      (menu || document.body).appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (_) {}
      t.remove(); return ok;
    }
  }
  function openShareMenu(btn, c) {
    closeShareMenu();
    const url = cartUrl(c), text = shareText(c);
    menu = document.createElement("div");
    menu.className = "share-menu";
    menu.setAttribute("role", "dialog");
    menu.setAttribute("aria-label", "Share this cart");
    menu.opener = btn;
    menu.innerHTML = `
      <p class="share-menu__title">Share this cart</p>
      <div class="share-menu__grid">
        <button type="button" data-method="facebook">${icons.facebook}Facebook</button>
        <button type="button" data-method="x">${icons.x}X</button>
        <button type="button" data-method="sms">${icons.sms}Text</button>
        <button type="button" data-method="email">${icons.email}Email</button>
        ${navigator.share ? `<button type="button" data-method="native">${icons.more}More</button>` : ""}
      </div>
      <label class="share-menu__link"><span>Link to this cart</span>
        <span class="share-menu__row"><input type="text" readonly value="${esc(url)}" /><button type="button" data-method="copy">${icons.link}<b>Copy</b></button></span>
      </label>`;
    (btn.closest("dialog") || document.body).appendChild(menu);
    btn.setAttribute("aria-expanded", "true");
    // Place under the button, kept on screen.
    const r = btn.getBoundingClientRect(), m = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.right - m.width, innerWidth - m.width - 8));
    const top = r.bottom + 8 + m.height > innerHeight ? Math.max(8, r.top - m.height - 8) : r.bottom + 8;
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    menu.querySelector("button").focus();
    menu.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-method]");
      if (b) e.preventDefault();
      if (e.target.matches("input")) e.target.select();
      if (!b) return;
      const how = b.dataset.method, eu = encodeURIComponent(url), et = encodeURIComponent(text);
      track(how, c);
      // Opened from buttons (not sms:/mailto: links) so the site's call/text conversion tracking doesn't count shares.
      if (how === "facebook") window.open(`https://www.facebook.com/sharer/sharer.php?u=${eu}`, "_blank", "noopener,width=640,height=560");
      if (how === "x") window.open(`https://x.com/intent/post?text=${et}&url=${eu}`, "_blank", "noopener,width=640,height=560");
      if (how === "sms") location.href = `sms:?&body=${encodeURIComponent(`${text}: ${url}`)}`;
      if (how === "email") location.href = `mailto:?subject=${et}&body=${encodeURIComponent(`Take a look at this cart:\n\n${text}\n${url}`)}`;
      if (how === "native") { closeShareMenu(); navigator.share({ title: text, text, url }).catch(() => {}); return; }
      if (how === "copy") {
        const ok = await copyLink(url);
        b.querySelector("b").textContent = ok ? "Copied" : "Press Ctrl+C";
        if (!ok) menu?.querySelector("input").select();
        setTimeout(() => { const l = b.querySelector("b"); if (l) l.textContent = "Copy"; }, 2000);
        return;
      }
      closeShareMenu();
    });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-share]");
    if (b) {
      e.preventDefault();
      const c = inventory.find((x) => x.id === b.dataset.share);
      if (!c) return;
      if (menu && menu.opener === b) { closeShareMenu(); return; }
      // Phones and tablets get the system share sheet (Messages, WhatsApp, Instagram, AirDrop, copy...).
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        closeShareMenu();
        navigator.share({ title: shareText(c), text: shareText(c), url: cartUrl(c) })
          .then(() => track("native", c))
          .catch((err) => { if (err && err.name !== "AbortError") openShareMenu(b, c); });
        return;
      }
      openShareMenu(b, c);
      return;
    }
    if (menu && !menu.contains(e.target)) closeShareMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu) { e.preventDefault(); e.stopPropagation(); const o = menu.opener; closeShareMenu(); o?.focus(); }
  }, true);
  addEventListener("resize", closeShareMenu);
  addEventListener("scroll", (e) => { if (menu && !menu.contains(e.target)) closeShareMenu(); }, true);

  // Mobile menu
  const menuBtn = document.querySelector(".menu-btn");
  const nav = document.getElementById("nav");
  menuBtn?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  nav?.addEventListener("click", (e) => {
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
      window.trackLead?.("form");
      form.reset();
      showStatus("ok", `<strong>Thanks, ${esc(f.get("name"))}. Your message is on its way.</strong> We'll get back to you at ${esc(f.get("reply"))}.`);
    } catch (err) {
      showStatus("err", `<strong>That didn't send.</strong> Please text or call <a href="sms:${PHONE}">(904) 395-5452</a>, or email <a href="mailto:${EMAIL}">${EMAIL}</a>.`);
    } finally {
      btn.disabled = false;
      btn.textContent = "Send message";
    }
  });

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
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
