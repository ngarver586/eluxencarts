// Homepage: featured carts carousel (reads window.INVENTORY; app.js owns the detail dialog).
(function () {
  const track = document.getElementById("featured-track");
  if (!track) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const money = (n) => (n ? "$" + n.toLocaleString("en-US") : "Call for price");
  const abs = (p) => (/^(\/|https?:)/.test(p) ? p : "/" + p);
  const order = { available: 0, pending: 1, sold: 2 };
  const carts = (window.INVENTORY || []).slice().sort((a, b) => order[a.status] - order[b.status]).slice(0, 8);
  const label = { available: "Available", pending: "Sale pending", sold: "Sold" };
  const power = { lithium: "Lithium", "lead-acid": "Lead-acid", gas: "Gas" };
  const i = {
    seat: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8zM7 7h.01"/></svg>'
  };
  track.innerHTML = carts.map((c) => `
    <button class="hp-cart${c.status === "sold" ? " is-sold" : ""}" data-open="${esc(c.id)}" aria-label="See photos and details for the ${esc(c.year)} ${esc(c.make)} ${esc(c.model)}">
      <span class="hp-cart__img"><img src="${esc(abs(c.photos[0]))}" alt="" loading="lazy" /><em class="hp-cart__status hp-cart__status--${c.status}">${label[c.status]}</em></span>
      <span class="hp-cart__body">
        <strong class="hp-cart__name">${esc(c.year)} ${esc(c.make)} ${esc(c.model)}</strong>
        <span class="hp-cart__price">${c.status === "sold" ? `<s>${money(c.price)}</s> Sold` : money(c.price)}</span>
        <span class="hp-cart__chips">
          <span>${i.seat}${esc(c.seats)} Passenger</span>
          ${c.power ? `<span>${i.bolt}${power[c.power] || esc(c.power)}</span>` : ""}
          <span>${i.tag}${c.lifted ? "Lifted" : "Pre-owned"}</span>
        </span>
      </span>
    </button>`).join("");

  track.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open]");
    if (b && window.openCartDetail) window.openCartDetail(b.dataset.open);
  });
  document.querySelectorAll(".hp-carousel__btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      const card = track.querySelector(".hp-cart");
      const step = card ? card.getBoundingClientRect().width + 20 : 320;
      track.scrollBy({ left: step * +btn.dataset.dir, behavior: "smooth" });
    })
  );
})();
