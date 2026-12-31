(function () {
  const PHONE = "+19043955452";
  const EMAIL = "hello@eluxencarts.com";
  // Same Formspree form as the rest of the site. Empty = fall back to a prefilled email.
  const FORMSPREE_ID = "xaenbayy";

  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

  // Mobile menu
  const nav = document.getElementById("nav");
  const menuBtn = document.querySelector(".menu-btn");
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { nav.classList.remove("is-open"); menuBtn.setAttribute("aria-expanded", "false"); }
  });

  const form = document.getElementById("service-form");
  const status = document.getElementById("svc-status");
  const estimate = document.getElementById("svc-estimate");
  const detailLevel = document.getElementById("detail-level");
  const dateInput = document.getElementById("svc-date");

  // No booking in the past
  const today = new Date();
  dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  // "Join the plan" and other deep links preselect a service
  document.querySelectorAll("[data-service]").forEach((a) => {
    a.addEventListener("click", () => {
      const r = form.querySelector(`input[name=service][value="${a.dataset.service}"]`);
      if (r) { r.checked = true; update(); }
    });
  });
  const hash = new URLSearchParams(location.search).get("service");
  if (hash) {
    const r = form.querySelector(`input[name=service][value="${hash}"]`);
    if (r) r.checked = true;
  }

  const val = (name) => (form.querySelector(`[name="${name}"]:checked`) || {}).value || "";
  const field = (name) => (form.elements[name] && form.elements[name].value) || "";

  function priceFor() {
    const svc = val("service");
    const gas = val("power") === "Gas";
    const big = Number(field("seats")) >= 6;
    const show = val("detail_level") === "Show";
    const detail = show ? (big ? 279 : 249) : (big ? 179 : 149);
    const maint = gas ? 219 : 189;
    const pickup = field("area") === "Nocatee" ? 150 : 250;
    const own = form.elements.bought_from_eluxen.checked;
    switch (svc) {
      case "Maintenance": return `Maintenance: $${maint}, done at your home. No trip fee.`;
      case "Detailing": return `${show ? "Show" : "Signature"} detail: $${detail}, done at your home. No trip fee.`;
      case "Maintenance + detailing": return `Maintenance $${maint} + ${show ? "Show" : "Signature"} detail $${detail}, one visit at your home.`;
      case "Annual Care Plan": return `Annual Care Plan: $${gas ? 399 : 349} per year, two visits scheduled at signup.`;
      case "Repair": return own || !field("area")
        ? `Repair: $99 diagnostic at your home, then a written quote.${own ? " Pickup and return included for Eluxen carts." : ""}`
        : `Repair: $99 diagnostic at your home, then a written quote. If it needs the shop, pickup and return is $${pickup}, included on repairs over $1,500.`;
      case "Lithium battery": return "New lithium battery: from $1,749 installed, quoted in writing before anything is ordered. Lithium battery check: $99 at your home, credited toward any battery repair you approve.";
      case "Customization": return "Customization: quoted per build. For a full spec, the custom build page walks you through it.";
      default: return "";
    }
  }

  function update() {
    const svc = val("service");
    detailLevel.hidden = !/Detailing|detailing/.test(svc);
    const txt = priceFor();
    estimate.hidden = !txt;
    estimate.textContent = txt ? `${txt} Tax not included.` : "";
  }
  form.addEventListener("change", update);
  update();

  const showStatus = (kind, html) => {
    status.className = `form__status form__status--${kind}`;
    status.innerHTML = html;
    status.hidden = false;
  };

  function validate() {
    let ok = true;
    const svcGroup = form.querySelector("[aria-label=Service]");
    svcGroup.classList.toggle("is-invalid", !val("service"));
    if (!val("service")) ok = false;
    ["cart", "area", "name", "phone"].forEach((n) => {
      const el = form.elements[n];
      const bad = !el.value.trim();
      el.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad) ok = false;
    });
    return ok;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    if (f.get("_gotcha")) return;
    if (!validate()) {
      showStatus("err", "<strong>A few things are missing.</strong> Pick a service and fill in your cart, neighborhood, name and phone.");
      return;
    }
    const subject = `Service request: ${f.get("service")} · ${f.get("name")}`;
    f.set("topic", "Service request");
    f.set("estimate", priceFor());
    if (!f.get("bought_from_eluxen")) f.set("bought_from_eluxen", "No");

    if (!FORMSPREE_ID) {
      const lines = [...f.entries()].filter(([k]) => !k.startsWith("_")).map(([k, v]) => `${k}: ${v}`).join("\n");
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines)}`;
      return;
    }
    f.set("_subject", subject);
    // Formspree validates any field named "email": drop it when blank, catch typos before sending.
    const email = String(f.get("email") || "").trim();
    if (!email) f.delete("email");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showStatus("err", "<strong>That email doesn't look right.</strong> Fix it, or clear it and we'll text you.");
      form.elements.email.focus();
      return;
    }
    else f.set("_replyto", email);

    // Photos: optional, Formspree allows 10 files of 25 MB each per submission.
    const photos = f.getAll("photos").filter((p) => p && p.size);
    f.delete("photos");
    if (photos.length > 10 || photos.some((p) => p.size > 25 * 1024 * 1024)) {
      showStatus("err", `<strong>Those photos are too much to send here.</strong> Attach up to 10, each under 25 MB, or text them to <a href="sms:${PHONE}">(904) 395-5452</a>.`);
      return;
    }
    photos.forEach((p) => f.append("photos", p));

    const btn = form.querySelector("button[type=submit]");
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
      update();
      showStatus("ok", `<strong>Got it, ${esc(f.get("name"))}.</strong> We'll text ${esc(f.get("phone"))} to confirm a day and a two-hour arrival window. Same day in Nocatee? Text <a href="sms:${PHONE}">(904) 395-5452</a> to make sure it's seen.`);
    } catch (err) {
      showStatus("err", `<strong>That didn't send.</strong> Please text or call <a href="sms:${PHONE}">(904) 395-5452</a>, or email <a href="mailto:${EMAIL}">${EMAIL}</a>.`);
    } finally {
      btn.disabled = false;
      btn.textContent = "Request service";
    }
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
