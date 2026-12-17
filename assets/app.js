/* Didi Bows — логіка магазину. Товари: data/products.json, налаштування: data/config.json */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const main = $("#main");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let CFG = null, PRODUCTS = [], lang = "uk";
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("didi_" + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("didi_" + k, JSON.stringify(v)); } catch {} }
  };

  /* ---------- i18n ---------- */
  const T = (key, vars) => {
    let s = (I18N[lang] && I18N[lang][key]) ?? I18N.uk[key] ?? key;
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  };
  const L = (obj) => (obj == null ? "" : typeof obj === "string" ? obj : obj[lang] || obj.uk || Object.values(obj)[0] || "");
  const colorName = (c) => (I18N[lang].colors || {})[c] || I18N.uk.colors[c] || c;
  const money = (n) => Math.round(n).toLocaleString("uk-UA") + " " + CFG.currency;

  function setLang(l) {
    lang = CFG.languages.includes(l) ? l : CFG.defaultLanguage;
    
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => (el.textContent = T(el.dataset.i18n)));
    $("#lang").innerHTML = CFG.languages.map((l) => `<button data-lang="${l}" class="${l === lang ? "on" : ""}" aria-pressed="${l === lang}" title="${esc(I18N[l].langName)}">${I18N[l].short}</button>`).join("");
    $("#burger").setAttribute("aria-label", T("menu"));
    renderFooter();
    route();
  }

  /* ---------- placeholder art (поки немає фото) ---------- */
  const HEX = window.COLOR_HEX;
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
    return "#" + [f(r), f(g), f(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  function art(icon, color = "pink", bg = true) {
    let c = HEX[color] || HEX.pink;
    if (color === "white") c = "#FFFFFF";
    const d = color === "black" ? "#16121A" : shade(c === "#FFFFFF" ? "#EBD9E2" : c, -0.28);
    const fill = c, back = color === "white" ? "#F6EEF6" : shade(c, 0.6);
    const sw = 'stroke="' + d + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
    const shapes = {
      bow: `<path d="M200 190C150 110 60 80 55 150s80 110 145 40z" fill="${fill}" ${sw}/><path d="M200 190c50-80 140-110 145-40s-80 110-145 40z" fill="${fill}" ${sw}/><path d="M188 205l-48 110 34-6 16 30 22-128M212 205l48 110-34-6-16 30-22-128" fill="${fill}" ${sw}/><rect x="176" y="166" width="48" height="52" rx="18" fill="${shade(fill, -0.06)}" ${sw}/><path d="M105 140c20 0 45 15 65 38M295 140c-20 0-45 15-65 38" fill="none" stroke="${d}" stroke-width="3" opacity=".5"/>`,
      earrings: [130, 270].map((x) => `<path d="M${x} 70c-20 0-20 30 0 34" fill="none" stroke="#CDB98B" stroke-width="5" stroke-linecap="round"/><line x1="${x}" y1="104" x2="${x}" y2="140" stroke="#CDB98B" stroke-width="4"/><path d="M${x} 170c-25-35-60-45-62-22s35 32 62 22zM${x} 170c25-35 60-45 62-22s-35 32-62 22z" fill="${fill}" ${sw}/><circle cx="${x}" cy="170" r="11" fill="${shade(fill, -0.06)}" ${sw}/><circle cx="${x}" cy="250" r="32" fill="#FFFDF8" stroke="#E6DCCB" stroke-width="4"/><circle cx="${x - 10}" cy="240" r="8" fill="#fff"/><line x1="${x}" y1="182" x2="${x}" y2="218" stroke="#CDB98B" stroke-width="4"/>`).join(""),
      clip: `<rect x="60" y="215" width="280" height="40" rx="20" fill="#E9E2EC" ${sw.replace(d, "#BFB3C6")}/><path d="M200 225c-55-70-125-80-130-35s70 70 130 35zM200 225c55-70 125-80 130-35s-70 70-130 35z" fill="${fill}" ${sw}/><path d="M190 238l-30 80 26-6 14 22M210 238l30 80-26-6-14 22" fill="${fill}" ${sw}/><rect x="180" y="200" width="40" height="46" rx="16" fill="${shade(fill, -0.06)}" ${sw}/>`,
      scrunchie: (() => { let s = ""; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = 200 + Math.cos(a) * 105, y = 200 + Math.sin(a) * 105; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="44" fill="${i % 2 ? fill : shade(fill, -0.05)}" ${sw}/>`; } return s + `<circle cx="200" cy="200" r="62" fill="${back}" ${sw}/>`; })(),
      gift: `<rect x="80" y="170" width="240" height="160" rx="18" fill="#fff" ${sw}/><rect x="66" y="140" width="268" height="50" rx="16" fill="#fff" ${sw}/><rect x="182" y="140" width="36" height="190" fill="${fill}" ${sw}/><path d="M200 140c-40-60-100-60-95-25s55 35 95 25zM200 140c40-60 100-60 95-25s-55 35-95 25z" fill="${fill}" ${sw}/>`,
      perfume: `<rect x="170" y="60" width="60" height="50" rx="10" fill="${fill}" ${sw}/><rect x="185" y="108" width="30" height="24" fill="#E9E2EC" ${sw.replace(d, "#BFB3C6")}/><rect x="100" y="130" width="200" height="210" rx="40" fill="#fff" ${sw}/><rect x="130" y="200" width="140" height="70" rx="14" fill="${fill}" ${sw}/>`
    };
    const body = shapes[icon] || shapes.bow;
    return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${bg ? `<rect width="400" height="400" fill="${back}"/><circle cx="330" cy="70" r="90" fill="#fff" opacity=".35"/><circle cx="60" cy="350" r="70" fill="#fff" opacity=".3"/>` : ""}${body}</svg>`;
  }
  const catOf = (p) => CFG.categories.find((c) => c.id === p.category) || {};
  function pic(p, color, i = 0) {
    const src = (p.images || [])[i];
    if (src) return `<img src="${esc(src)}" alt="${esc(L(p.name))}" loading="lazy">`;
    return art(catOf(p).icon, color || (p.colors || [])[0] || "pink");
  }

  /* ---------- data helpers ---------- */
  const visibleCats = () => CFG.categories.filter((c) => !c.hidden);
  const visibleProducts = () => PRODUCTS.filter((p) => !p.hidden && !(catOf(p).hidden));
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const days = () => CFG.delivery.productionDays;

  /* ---------- cart ---------- */
  let cart = store.get("cart", []);
  let promo = store.get("promo", "");
  const saveCart = () => { store.set("cart", cart); updateCount(); };
  function updateCount() {
    cart = cart.filter((l) => byId(l.id));
    const n = cart.reduce((s, l) => s + l.qty, 0);
    const el = $("#cartCount");
    el.hidden = !n; el.textContent = n;
    el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
  }
  function flyToCart(from, color, icon) {
    const target = $(".cart-btn");
    if (!from || !target || !from.getBoundingClientRect || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
    const el = document.createElement("div"); el.className = "fly"; el.innerHTML = art(icon || "bow", color || "pink", false);
    document.body.appendChild(el);
    const x0 = a.left + a.width / 2 - 22, y0 = a.top + a.height / 2 - 22, x1 = b.left + b.width / 2 - 22, y1 = b.top + b.height / 2 - 22;
    const anim = el.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(.6)`, opacity: 0 },
      { transform: `translate(${x0 + (x1 - x0) * .35}px, ${Math.max(70, Math.min(y0, y1) - 80)}px) scale(1.15)`, opacity: 1, offset: .4 },
      { transform: `translate(${x1}px, ${y1}px) scale(.35)`, opacity: .6 }
    ], { duration: 750, easing: "cubic-bezier(.5,0,.4,1)" });
    anim.onfinish = () => { el.remove(); target.classList.remove("wiggle"); void target.offsetWidth; target.classList.add("wiggle"); };
  }
  function addToCart(id, color, qty = 1, from) {
    const pp = byId(id); flyToCart(from, color || (pp.colors || [])[0], catOf(pp).icon);
    const ex = cart.find((l) => l.id === id && l.color === (color || ""));
    if (ex) ex.qty = Math.min(99, ex.qty + qty); else cart.push({ id, color: color || "", qty });
    saveCart(); toast(T("added") + " 🎀");
  }
  function totals() {
    const sub = cart.reduce((s, l) => s + byId(l.id).price * l.qty, 0);
    let disc = 0, promoMsg = "", promoOk = false;
    if (promo) {
      const pc = CFG.promoCodes.find((x) => x.active !== false && x.code.toUpperCase() === promo.toUpperCase());
      if (!pc) promoMsg = T("promo_bad");
      else if (sub < (pc.minTotal || 0)) promoMsg = T("promo_min", { sum: money(pc.minTotal) });
      else { promoOk = true; disc = pc.type === "percent" ? Math.round(sub * pc.value / 100) : Math.min(sub, pc.value); promoMsg = T("promo_ok"); }
    }
    const gift = store.get("gift", false) && CFG.giftWrap.enabled ? CFG.giftWrap.price : 0;
    const after = sub - disc;
    const freeShip = CFG.delivery.freeFrom && after >= CFG.delivery.freeFrom;
    return { sub, disc, gift, total: after + gift, freeShip, promoMsg, promoOk };
  }

  /* ---------- UI bits ---------- */
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 1800); }
  const priceHtml = (p) => `${money(p.price)}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ""}`;
  const tagsHtml = (p) => (p.tags || []).map((t) => `<span class="tag tag--${esc(t)}">${esc(T("tag_" + t))}</span>`).join("") + (p.madeToOrder || p.inStock === false ? `<span class="tag">${T("made_to_order")}</span>` : "");
  function card(p) {
    const dots = (p.colors || []).slice(0, 5).map((c) => `<i class="dot" style="background:${HEX[c] || "#eee"}" title="${esc(colorName(c))}"></i>`).join("");
    return `<article class="card">
      <a class="card__img" href="#/p/${esc(p.id)}" aria-label="${esc(L(p.name))}">${pic(p)}<div class="card__tags">${tagsHtml(p)}</div></a>
      <div class="card__body">
        <a class="card__name" href="#/p/${esc(p.id)}">${esc(L(p.name))}</a>
        <div class="dots">${dots}</div>
        <div class="card__foot"><span class="price">${priceHtml(p)}</span>
          <button class="add-mini" data-add="${esc(p.id)}" aria-label="${esc(T("add_to_cart"))}">+</button></div>
      </div></article>`;
  }
  const catTile = (c) => `<a class="cat" href="#/catalog/${c.id}">${art(c.icon, c.id === "earrings" ? "lavender" : c.id === "scrunchies" ? "peach" : c.id === "clips" ? "mint" : "pink", false)}<b>${esc(L(c.name))}</b></a>`;

  /* ---------- pages ---------- */
  function pageHome() {
    const pop = visibleProducts().filter((p) => (p.tags || []).includes("hit")).slice(0, 8);
    const sets = visibleProducts().filter((p) => p.category === "sets").slice(0, 4);
    return `
    <section class="wrap hero">
      <div>
        <h1>${T("hero_title")}</h1>
        <p class="muted">${T("hero_text")}</p>
        <div class="hero__btns"><a class="btn" href="#/catalog">${T("hero_btn")}</a><a class="btn btn--ghost" href="#/custom">${T("hero_btn2")}</a></div>
        <div class="badges"><span class="badge">🎀 ${T("badge_handmade")}</span><span class="badge">📦 ${T("badge_delivery")}</span><span class="badge">🎨 ${T("badge_custom")}</span></div>
      </div>
      <div class="hero__art">${art("bow", "pink", false)}${[[14,22,0],[78,16,.8],[84,70,1.6],[18,76,2.3],[50,8,1.2]].map(([x,y,d])=>`<span class="sparkle" style="left:${x}%;top:${y}%;animation-delay:${d}s">✦</span>`).join("")}</div>
    </section>
    <section class="wrap section"><div class="section__head"><h2>${T("categories")}</h2></div><div class="cats">${visibleCats().map(catTile).join("")}</div></section>
    ${pop.length ? `<section class="wrap section"><div class="section__head"><h2>${T("popular")}</h2><a href="#/catalog">${T("see_all")} →</a></div><div class="grid">${pop.map(card).join("")}</div></section>` : ""}
    ${sets.length ? `<section class="wrap section"><div class="section__head"><div><h2>${T("sets_title")}</h2><p class="muted" style="margin:0">${T("sets_text")}</p></div><a href="#/catalog/sets">${T("see_all")} →</a></div><div class="grid">${sets.map(card).join("")}</div></section>` : ""}
    <section class="wrap section"><div class="cta"><div><h2>${T("custom_cta_title")}</h2><p class="muted" style="margin:0">${T("custom_cta_text")}</p></div><a class="btn btn--lav" href="#/custom">${T("custom_cta_btn")}</a></div></section>`;
  }

  let catState = { q: "", sort: "default" };
  function pageCatalog(cat) {
    const chips = [`<a class="chip ${!cat ? "on" : ""}" href="#/catalog">${T("all")}</a>`].concat(visibleCats().map((c) => `<a class="chip ${cat === c.id ? "on" : ""}" href="#/catalog/${c.id}">${esc(L(c.name))}</a>`)).join("");
    return `<section class="wrap">
      <h1>${cat ? esc(L((CFG.categories.find((c) => c.id === cat) || {}).name)) : T("nav_catalog")}</h1>
      <div class="filters"><div class="chips">${chips}</div>
        <div class="filters__right">
          <input class="input" type="search" id="q" placeholder="${esc(T("search"))}" value="${esc(catState.q)}" style="max-width:220px">
          <select class="input" id="sort" style="max-width:220px" aria-label="${esc(T("sort"))}">
            ${["default", "price_asc", "price_desc", "new"].map((s) => `<option value="${s}" ${catState.sort === s ? "selected" : ""}>${T("sort_" + s)}</option>`).join("")}
          </select></div></div>
      <div class="grid" id="grid"></div></section>`;
  }
  function fillGrid(cat) {
    const q = catState.q.trim().toLowerCase();
    let list = visibleProducts().filter((p) => (!cat || p.category === cat) && (!q || (L(p.name) + " " + L(p.description)).toLowerCase().includes(q)));
    const rank = (p) => ((p.tags || []).includes("hit") ? 0 : (p.tags || []).includes("new") ? 1 : 2);
    if (catState.sort === "price_asc") list.sort((a, b) => a.price - b.price);
    else if (catState.sort === "price_desc") list.sort((a, b) => b.price - a.price);
    else if (catState.sort === "new") list.sort((a, b) => ((b.tags || []).includes("new") ? 1 : 0) - ((a.tags || []).includes("new") ? 1 : 0));
    else list.sort((a, b) => rank(a) - rank(b));
    $("#grid").innerHTML = list.length ? list.map(card).join("") : `<p class="muted">${T("nothing_found")}</p>`;
    animateIn($("#grid"));
  }

  function pageProduct(id) {
    const p = byId(id);
    if (!p) return pageNotFound();
    const colors = p.colors || [];
    const sel = colors[0] || "";
    const imgs = p.images || [];
    const inc = (p.includes || []).map(byId).filter(Boolean);
    return `<section class="wrap">
      <a class="back" href="#/catalog/${esc(p.category)}">${T("back")}</a>
      <div class="product">
        <div class="gallery"><div class="gallery__main" id="gmain">${pic(p, sel)}</div>
          ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((s, i) => `<button data-thumb="${i}" class="${i ? "" : "on"}"><img src="${esc(s)}" alt=""></button>`).join("")}</div>` : ""}
        </div>
        <div>
          <div class="card__tags" style="position:static;margin-bottom:10px">${tagsHtml(p)}</div>
          <h1>${esc(L(p.name))}</h1>
          <div class="product__price price">${priceHtml(p)}</div>
          <p>${esc(L(p.description))}</p>
          ${inc.length ? `<div class="includes"><b>${T("set_includes")}</b><ul>${inc.map((x) => `<li><a href="#/p/${esc(x.id)}">${esc(L(x.name))}</a></li>`).join("")}</ul></div>` : ""}
          ${colors.length ? `<h4 style="margin-top:20px">${T("color")}: <span id="cname">${esc(colorName(sel))}</span></h4>
            <div class="swatches">${colors.map((c, i) => `<button class="swatch ${i ? "" : "on"}" data-color="${esc(c)}" aria-pressed="${!i}"><i style="background:${HEX[c] || "#eee"}"></i>${esc(colorName(c))}</button>`).join("")}</div>` : ""}
          <div class="buy-row">
            <div class="qty" aria-label="${esc(T("qty"))}"><button data-q="-1" aria-label="−">−</button><span id="pq">1</span><button data-q="1" aria-label="+">+</button></div>
            <button class="btn" id="buy" data-id="${esc(p.id)}">${p.madeToOrder || p.inStock === false ? T("order_made") : T("add_to_cart")}</button>
          </div>
          <p class="stock-note">${p.madeToOrder || p.inStock === false ? "✂️ " + T("made_to_order_note", { days: days() }) : "✓ " + T("in_stock")}</p>
          ${imgs.length ? "" : `<p class="muted" style="font-size:.85rem">📷 ${T("photo_soon")}</p>`}
        </div>
      </div></section>`;
  }

  function pageCart() {
    if (!cart.length) return `<section class="wrap empty">${art("bow", "lavender", false)}<h2>${T("cart_empty")}</h2><a class="btn" href="#/catalog">${T("cart_empty_btn")}</a></section>`;
    return `<section class="wrap"><h1>${T("cart")}</h1><div class="cart">
      <div class="box">${cart.map((l, i) => { const p = byId(l.id); return `<div class="line">
        <a class="line__img" href="#/p/${esc(p.id)}">${pic(p, l.color)}</a>
        <div><a class="card__name" href="#/p/${esc(p.id)}">${esc(L(p.name))}</a>
          <div class="line__meta">${l.color ? esc(T("color")) + ": " + esc(colorName(l.color)) + " · " : ""}${money(p.price)}</div></div>
        <div class="line__right"><b>${money(p.price * l.qty)}</b>
          <div class="qty"><button data-lq="${i}" data-d="-1" aria-label="−">−</button><span>${l.qty}</span><button data-lq="${i}" data-d="1" aria-label="+">+</button></div>
          <button class="link-btn" data-rm="${i}">${T("remove")}</button></div></div>`; }).join("")}</div>
      <aside class="box summary" id="summary">${summaryHtml(true)}</aside></div></section>`;
  }
  function summaryHtml(withButton) {
    const t = totals();
    const free = CFG.delivery.freeFrom;
    const pct = free ? Math.min(100, ((t.sub - t.disc) / free) * 100) : 0;
    return `<h3>${withButton ? T("total") : T("co_summary")}</h3>
      ${withButton ? "" : cart.map((l) => { const p = byId(l.id); return `<div class="sum-row"><span>${esc(L(p.name))}${l.color ? " (" + esc(colorName(l.color)) + ")" : ""} × ${l.qty}</span><span>${money(p.price * l.qty)}</span></div>`; }).join("") + "<hr style='border:0;border-top:1px solid var(--line)'>"}
      <div class="sum-row"><span>${T("subtotal")}</span><span>${money(t.sub)}</span></div>
      ${t.disc ? `<div class="sum-row" style="color:var(--pink-deep)"><span>${T("discount")} (${esc(promo.toUpperCase())})</span><span>−${money(t.disc)}</span></div>` : ""}
      ${t.gift ? `<div class="sum-row"><span>${T("gift_wrap")}</span><span>${money(t.gift)}</span></div>` : ""}
      <div class="sum-row"><span>${T("delivery")}</span><span>${t.freeShip ? T("delivery_free") : T("delivery_np")}</span></div>
      <div class="sum-row sum-row--total"><span>${T("total")}</span><span>${money(t.total)}</span></div>
      ${free && !t.freeShip ? `<div class="progress"><i style="width:${pct}%"></i></div><small class="muted">${T("free_from", { sum: money(free) })}</small>` : ""}
      <form class="promo" id="promoForm"><input class="input" id="promoIn" placeholder="${esc(T("promo"))}" value="${esc(promo)}" aria-label="${esc(T("promo"))}"><button class="btn btn--sm btn--ghost">${T("apply")}</button></form>
      ${promo ? `<div class="${t.promoOk ? "msg-ok" : "msg-err"}">${esc(t.promoMsg)}</div>` : ""}
      ${withButton ? `<a class="btn btn--block" style="margin-top:16px" href="#/checkout">${T("checkout")}</a><a class="btn btn--ghost btn--block" style="margin-top:10px" href="#/catalog">${T("continue_shopping")}</a>` : ""}`;
  }

  function field(name, label, opts = {}) {
    const tag = opts.textarea ? `<textarea class="input" id="f_${name}" name="${name}" ${opts.req ? "required" : ""} placeholder="${esc(opts.ph || "")}"></textarea>`
      : `<input class="input" id="f_${name}" name="${name}" type="${opts.type || "text"}" ${opts.req ? "required" : ""} ${opts.ac ? `autocomplete="${opts.ac}"` : ""} placeholder="${esc(opts.ph || "")}" ${opts.min ? `min="${opts.min}"` : ""}>`;
    return `<div class="field" ${opts.id ? `id="${opts.id}"` : ""}><label for="f_${name}">${esc(label)}${opts.req ? " *" : ""}</label>${tag}<span class="err">${esc(opts.errText || T("req"))}</span></div>`;
  }

  function pageCheckout() {
    if (!cart.length) return pageCart();
    const pay = CFG.payment;
    const opts = [["card", T("pay_card"), T("pay_card_note")]];
    if (pay.onlinePayLink) opts.push(["online", T("pay_online"), T("pay_online_note")]);
    if (pay.codEnabled) opts.push(["cod", T("pay_cod"), pay.codNote]);
    const saved = store.get("customer", {});
    setTimeout(() => { for (const k in saved) { const el = $("#f_" + k); if (el && !el.value) el.value = saved[k]; } }, 0);
    return `<section class="wrap"><a class="back" href="#/cart">${T("back")}</a><h1>${T("co_title")}</h1>
    <form id="coForm" class="cart" novalidate>
      <div style="display:grid;gap:18px">
        <div class="box"><h3>${T("co_contacts")}</h3>
          ${field("name", T("co_name"), { req: true, ac: "name" })}
          <div class="row2">${field("phone", T("co_phone"), { req: true, type: "tel", ac: "tel", ph: "+380", errText: T("bad_phone") })}
          <div class="field"><label for="f_messenger">${T("co_messenger")}</label><select class="input" id="f_messenger" name="messenger"><option>Telegram</option><option>Viber</option><option>Instagram</option><option>SMS / дзвінок</option></select></div></div>
        </div>
        <div class="box"><h3>${T("co_delivery")}</h3>
          <div class="field"><label>${T("co_np_type")}</label><div class="seg">
            ${[["branch", T("np_branch")], ["locker", T("np_locker")], ["courier", T("np_courier")]].map(([v, n], i) => `<label><input type="radio" name="npType" value="${v}" ${i ? "" : "checked"}><span>${n}</span></label>`).join("")}</div></div>
          ${field("city", T("co_city"), { req: true, ac: "address-level2" })}
          ${field("np", T("co_np_number"), { req: true, id: "npField", ph: "№" })}
          ${field("address", T("co_address"), { id: "addrField", ac: "street-address" })}
        </div>
        <div class="box"><h3>${T("co_payment")}</h3><div class="radio-cards">
          ${opts.map(([v, n, note], i) => `<label class="radio-card"><input type="radio" name="pay" value="${v}" ${i ? "" : "checked"}><span><b>${n}</b><small>${esc(note)}</small></span></label>`).join("")}</div></div>
        <div class="box">
          ${CFG.giftWrap.enabled ? `<label class="check" style="margin-bottom:12px"><input type="checkbox" id="giftChk" ${store.get("gift", false) ? "checked" : ""}><span>🎁 ${T("co_gift")} (+${money(CFG.giftWrap.price)})</span></label>
          <div id="giftNote" ${store.get("gift", false) ? "" : "hidden"}>${field("giftText", T("co_gift_note"), {})}</div>` : ""}
          ${field("comment", T("co_comment"), { textarea: true })}
          <input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off">
          <label class="check"><input type="checkbox" id="agree" required><span>${T("co_agree")}</span></label>
        </div>
      </div>
      <aside class="box summary"><div id="summary">${summaryHtml(false)}</div>
        <button class="btn btn--block" style="margin-top:16px" id="coSubmit">${T("co_submit")}</button>
        <p class="msg-err" id="coErr" hidden></p></aside>
    </form></section>`;
  }

  function pageCustom() {
    const types = I18N[lang].custom_types.concat(T("custom_type_other"));
    return `<section class="wrap prose" style="max-width:720px"><h1>${T("custom_title")}</h1><p class="muted">${T("custom_intro")}</p>
      <form class="box" id="customForm" novalidate>
        <div class="field"><label>${T("custom_type")}</label><div class="seg">${types.map((t, i) => `<label><input type="radio" name="type" value="${esc(t)}" ${i ? "" : "checked"}><span>${esc(t)}</span></label>`).join("")}</div></div>
        <div class="row2">${field("colors", T("custom_colors"), {})}${field("qty", T("custom_qty"), { type: "number", min: 1 })}</div>
        ${field("deadline", T("custom_deadline"), { type: "date" })}
        ${field("desc", T("custom_desc"), { textarea: true, req: true })}
        <div class="row2">${field("name", T("co_name"), { req: true, ac: "name" })}${field("contact", T("custom_contact"), { req: true })}</div>
        <input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off">
        <button class="btn" id="customSubmit">${T("custom_submit")}</button>
        <p class="msg-err" id="cuErr" hidden></p>
      </form></section>`;
  }

  function pageInfo() {
    const pay = CFG.payment;
    return `<section class="wrap prose"><h1>${T("info_title")}</h1>
      <div class="cards2">
        <div class="box"><h3>📦 ${T("info_delivery_h")}</h3><p>${T("info_delivery", { cost: esc(CFG.delivery.approxCost), free: money(CFG.delivery.freeFrom), days: days() })}</p></div>
        <div class="box"><h3>💳 ${T("info_pay_h")}</h3><p>• ${T("info_pay_card")}${pay.onlinePayLink ? "<br>• " + T("info_pay_online") : ""}${pay.codEnabled ? "<br>• " + T("info_pay_cod") : ""}</p></div>
        <div class="box"><h3>🔄 ${T("info_return_h")}</h3><p>${T("info_return")}</p></div>
        <div class="box"><h3>🎀 ${T("info_care_h")}</h3><p>${T("info_care")}</p></div>
      </div></section>`;
  }
  const pageAbout = () => `<section class="wrap"><div class="hero"><div class="prose"><h1>${T("about_title")}</h1><p>${T("about_text")}</p><p>${T("about_text2")}</p><a class="btn" href="#/custom">${T("custom_cta_btn")}</a></div><div class="hero__art" style="order:0">${art("gift", "lavender", false)}</div></div></section>`;
  const pageNotFound = () => `<section class="wrap empty">${art("bow", "lavender", false)}<h2>404</h2><a class="btn" href="#/">${T("nav_home")}</a></section>`;

  /* ---------- order sending ---------- */
  const lastOrder = { data: null };
  function orderId() { const d = new Date(); return "DB" + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + "-" + Math.floor(100 + Math.random() * 900); }
  async function sendForm(payload) {
    if (!CFG.orders.web3formsKey) return "nokey";
    const r = await fetch("https://api.web3forms.com/submit", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(Object.assign({ access_key: CFG.orders.web3formsKey, from_name: "Didi Bows сайт" }, payload))
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) throw new Error(j.message || "send failed");
    return "ok";
  }
  function validate(form) {
    let ok = true;
    $$(".field", form).forEach((f) => {
      const inp = $(".input", f); if (!inp || f.closest("[hidden]")) return;
      let bad = inp.required && !inp.value.trim();
      if (inp.type === "tel" && inp.value.trim()) bad = inp.value.replace(/\D/g, "").length < 10;
      f.classList.toggle("invalid", bad); if (bad && ok) { inp.focus(); ok = false; }
    });
    return ok;
  }

  async function submitOrder(e) {
    e.preventDefault();
    const f = e.target, btn = $("#coSubmit"), err = $("#coErr");
    err.hidden = true;
    if (!validate(f)) return;
    if (!$("#agree").checked) { err.textContent = T("co_agree"); err.hidden = false; return; }
    if (f.botcheck.checked) return;
    const v = (n) => (f[n] ? f[n].value.trim() : "");
    const npType = f.npType.value, pay = f.pay.value, t = totals(), id = orderId();
    const npLabel = { branch: "Відділення", locker: "Поштомат", courier: "Кур'єр" }[npType];
    const payLabel = { card: "Переказ на картку", online: "Онлайн карткою", cod: "Накладений платіж" }[pay];
    const items = cart.map((l) => { const p = byId(l.id); return `• ${L(p.name)}${l.color ? " — " + (I18N.uk.colors[l.color] || l.color) : ""} × ${l.qty} = ${money(p.price * l.qty)}`; }).join("\n");
    const text = [
      `Замовлення ${id}`, "", items, "",
      `Сума: ${money(t.sub)}`, t.disc ? `Знижка (${promo.toUpperCase()}): −${money(t.disc)}` : "", t.gift ? `Подарункове пакування: ${money(t.gift)}` : "",
      `До сплати: ${money(t.total)} ${t.freeShip ? "(доставка безкоштовна)" : "+ доставка за тарифами НП"}`, "",
      `Ім'я: ${v("name")}`, `Телефон: ${v("phone")}`, `Зв'язок: ${v("messenger")}`,
      `Доставка: Нова Пошта, ${npLabel}, ${v("city")}${npType === "courier" ? ", " + v("address") : ", №" + v("np")}`,
      `Оплата: ${payLabel}`, t.gift && v("giftText") ? `Листівка: ${v("giftText")}` : "", v("comment") ? `Коментар: ${v("comment")}` : "",
      `Мова сайту: ${lang}`
    ].filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n");
    store.set("customer", { name: v("name"), phone: v("phone"), city: v("city"), np: v("np"), address: v("address") });
    btn.disabled = true; btn.textContent = T("co_sending");
    let status;
    try { status = await sendForm({ subject: `${CFG.orders.orderEmailSubject} ${id} — ${money(t.total)}`, "Замовлення": text, name: v("name"), phone: v("phone") }); }
    catch (ex) { btn.disabled = false; btn.textContent = T("co_submit"); err.textContent = T("send_error"); err.hidden = false; return; }
    lastOrder.data = { id, text, total: t.total, pay, status };
    cart = []; promo = ""; store.set("promo", ""); store.set("gift", false); saveCart();
    location.hash = "#/thanks";
  }
  function pageThanks() {
    const o = lastOrder.data;
    if (!o) return pageHome();
    const pay = CFG.payment, c = CFG.contacts;
    const payBox = o.pay === "card" ? `<p>${esc(T("thanks_card", { card: pay.cardNumber, holder: pay.cardHolder, bank: pay.bankName, sum: money(o.total), id: o.id }))}</p><button class="btn btn--sm btn--ghost" data-copy="${esc(pay.cardNumber.replace(/\s/g, ""))}">${T("copy")}</button>`
      : o.pay === "online" ? `<a class="btn" href="${esc(pay.onlinePayLink)}" target="_blank" rel="noopener">${T("thanks_online_btn")} (${money(o.total)})</a>` : `<p>${T("thanks_cod")}</p>`;
    const contactLinks = [c.telegram && `<a class="btn btn--sm btn--lav" target="_blank" rel="noopener" href="https://t.me/${esc(c.telegram.replace(/^@/, ""))}">Telegram</a>`, c.instagram && `<a class="btn btn--sm btn--lav" target="_blank" rel="noopener" href="https://instagram.com/${esc(c.instagram.replace(/^@/, ""))}">Instagram</a>`, c.email && `<a class="btn btn--sm btn--lav" href="mailto:${esc(c.email)}?subject=${encodeURIComponent("Замовлення " + o.id)}&body=${encodeURIComponent(o.text)}">E-mail</a>`].filter(Boolean).join(" ");
    return `<section class="wrap thanks">${art("gift", "pink", false).replace("<svg", '<svg style="width:150px;margin:0 auto"')}
      <h1>${o.status === "ok" ? T("thanks_title") : T("fallback_title")}</h1>
      <p>${T("thanks_text", { id: o.id })}</p>
      ${o.status !== "ok" ? `<div class="box"><p>${T("fallback_text")}</p><div class="order-text">${esc(o.text)}</div><p style="margin-top:12px"><button class="btn btn--sm" data-copy-order>${T("copy")}</button> ${contactLinks}</p></div>` : ""}
      <div class="box"><h3>${T("co_payment")}</h3>${payBox}</div>
      <a class="btn btn--ghost" href="#/catalog">${T("continue_shopping")}</a></section>`;
  }

  async function submitCustom(e) {
    e.preventDefault();
    const f = e.target, btn = $("#customSubmit"), err = $("#cuErr");
    err.hidden = true;
    if (!validate(f) || f.botcheck.checked) return;
    const v = (n) => (f[n] ? f[n].value.trim() : "");
    const text = [`Індивідуальне замовлення`, `Що: ${v("type")}`, `Кольори: ${v("colors")}`, `Кількість: ${v("qty")}`, `Термін: ${v("deadline")}`, `Опис: ${v("desc")}`, `Ім'я: ${v("name")}`, `Контакт: ${v("contact")}`].join("\n");
    btn.disabled = true; btn.textContent = T("co_sending");
    let status;
    try { status = await sendForm({ subject: `Заявка на індивідуальне замовлення — ${v("name")}`, "Заявка": text, name: v("name") }); }
    catch { btn.disabled = false; btn.textContent = T("custom_submit"); err.textContent = T("send_error"); err.hidden = false; return; }
    if (status === "ok") f.outerHTML = `<div class="box"><h3>${T("custom_thanks")}</h3></div>`;
    else f.outerHTML = `<div class="box"><p>${T("fallback_text")}</p><div class="order-text">${esc(text)}</div><p style="margin-top:12px"><button class="btn btn--sm" data-copy="${esc(text)}">${T("copy")}</button></p></div>`;
  }

  function removeLine(i, btn) {
    const line = btn.closest(".line");
    const done = () => { cart.splice(i, 1); saveCart(); route(true); };
    if (!line || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    line.classList.add("out"); setTimeout(done, 320);
  }

  /* ---------- animations ---------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: .08 }) : null;
  function animateIn(root = main) {
    const groups = new Map();
    $$(".card, .cat, .box, .section__head, .cta, .includes, .cards2 > *", root).forEach((el) => {
      if (el.classList.contains("reveal") || el.closest(".reveal:not(.in)") && el.closest(".reveal") !== el) return;
      const parent = el.parentElement, n = groups.get(parent) || 0; groups.set(parent, n + 1);
      el.style.setProperty("--d", Math.min(n, 8) * 0.07 + "s");
      el.classList.add("reveal");
      if (io) io.observe(el); else el.classList.add("in");
    });
  }

  /* ---------- router ---------- */
  function route(quiet) {
    const parts = (location.hash.replace(/^#\/?/, "") || "").split("/").map(decodeURIComponent);
    const [page, arg] = parts;
    $$(".nav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + parts.filter(Boolean).join("/")));
    let html;
    switch (page) {
      case "": case undefined: html = pageHome(); break;
      case "catalog": html = pageCatalog(arg); break;
      case "p": html = pageProduct(arg); break;
      case "cart": html = pageCart(); break;
      case "checkout": html = pageCheckout(); break;
      case "thanks": html = pageThanks(); break;
      case "custom": html = pageCustom(); break;
      case "info": html = pageInfo(); break;
      case "about": html = pageAbout(); break;
      default: html = pageNotFound();
    }
    main.innerHTML = html;
    if (!quiet) { main.classList.remove("page-in"); void main.offsetWidth; main.classList.add("page-in"); }
    if (page === "catalog") fillGrid(arg);
    if (!quiet) animateIn();
    if (page === "checkout") updateNpFields();
    const p = page === "p" && byId(arg);
    document.title = (p ? L(p.name) + " — " : "") + "Didi Bows";
  }
  function updateNpFields() {
    const f = $("#coForm"); if (!f) return;
    const courier = f.npType.value === "courier";
    $("#npField").hidden = courier; $("#f_np").required = !courier;
    $("#addrField").hidden = !courier; $("#f_address").required = courier;
    $("#addrField label").textContent = T("co_address") + (courier ? " *" : "");
  }
  let lastHash = location.hash;
  window.addEventListener("hashchange", () => {
    $("#nav").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false");
    const keepScroll = lastHash.startsWith("#/catalog") && location.hash.startsWith("#/catalog");
    lastHash = location.hash;
    route();
    if (!keepScroll) window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  });

  /* ---------- events ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, [data-add]"); if (!t) return;
    if (t.dataset.lang) { store.set("langChosen", t.dataset.lang); return setLang(t.dataset.lang); }
    if (t.id === "burger") { const o = $("#nav").classList.toggle("open"); t.setAttribute("aria-expanded", o); return; }
    if (t.dataset.add) { const p = byId(t.dataset.add); return addToCart(p.id, (p.colors || [])[0], 1, t); }
    if (t.dataset.color) {
      $$(".swatch").forEach((s) => { s.classList.toggle("on", s === t); s.setAttribute("aria-pressed", s === t); });
      $("#cname").textContent = colorName(t.dataset.color);
      const p = byId($("#buy").dataset.id); if (!(p.images || []).length) $("#gmain").innerHTML = pic(p, t.dataset.color);
      return;
    }
    if (t.dataset.thumb != null) { const p = byId($("#buy").dataset.id); $("#gmain").innerHTML = pic(p, null, +t.dataset.thumb); $$(".thumbs button").forEach((b) => b.classList.toggle("on", b === t)); return; }
    if (t.dataset.q) { const el = $("#pq"); el.textContent = Math.max(1, Math.min(99, +el.textContent + +t.dataset.q)); return; }
    if (t.id === "buy") { const c = $(".swatch.on"); addToCart(t.dataset.id, c ? c.dataset.color : "", +$("#pq").textContent, $("#gmain")); t.textContent = T("added"); setTimeout(() => (t.textContent = T("add_to_cart")), 1200); return; }
    if (t.dataset.lq != null) { const l = cart[+t.dataset.lq]; l.qty = Math.max(0, Math.min(99, l.qty + +t.dataset.d)); if (!l.qty) return removeLine(+t.dataset.lq, t); saveCart(); return route(true); }
    if (t.dataset.rm != null) return removeLine(+t.dataset.rm, t);
    if (t.dataset.copy != null || t.hasAttribute("data-copy-order")) {
      const txt = t.dataset.copy ?? lastOrder.data.text;
      navigator.clipboard?.writeText(txt).then(() => toast(T("copied")), () => {});
      return;
    }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id === "promoForm") {
      e.preventDefault(); promo = $("#promoIn").value.trim(); store.set("promo", promo);
      const s = $("#summary"); s.innerHTML = summaryHtml(!$("#coForm")); const box = s.closest(".summary") || s; box.classList.remove("flash"); void box.offsetWidth; box.classList.add("flash"); return;
    }
    if (e.target.id === "coForm") return submitOrder(e);
    if (e.target.id === "customForm") return submitCustom(e);
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "q") { catState.q = e.target.value; fillGrid(location.hash.split("/")[2]); }
    const f = e.target.closest(".field.invalid"); if (f) f.classList.remove("invalid");
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "sort") { catState.sort = e.target.value; fillGrid(location.hash.split("/")[2]); }
    if (e.target.name === "npType") updateNpFields();
    if (e.target.id === "giftChk") { store.set("gift", e.target.checked); $("#giftNote").hidden = !e.target.checked; $("#summary").innerHTML = summaryHtml(false); }
  });

  function renderFooter() {
    const c = CFG.contacts;
    const links = [
      c.phone && `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">📞 ${esc(c.phone)}</a>`,
      c.telegram && `<a href="https://t.me/${esc(c.telegram.replace(/^@/, ""))}" target="_blank" rel="noopener">Telegram</a>`,
      c.viber && `<a href="viber://chat?number=${esc(c.viber.replace(/[^\d]/g, ""))}">Viber</a>`,
      c.instagram && `<a href="https://instagram.com/${esc(c.instagram.replace(/^@/, ""))}" target="_blank" rel="noopener">Instagram</a>`,
      c.email && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`
    ].filter(Boolean);
    $("#footerContacts").innerHTML = links.join("") || `<a href="#/custom">${T("nav_custom")}</a>`;
  }

  const onScroll = () => $(".header").classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- start ---------- */
  Promise.all([fetch("data/config.json").then((r) => r.json()), fetch("data/products.json").then((r) => r.json())])
    .then(([cfg, prods]) => {
      CFG = cfg; PRODUCTS = prods;
      $("#year").textContent = new Date().getFullYear();
      updateCount();
      setLang(store.get("langChosen", null) || CFG.defaultLanguage);
    })
    .catch((e) => { main.innerHTML = `<div class="wrap"><p class="msg-err">Помилка завантаження даних: ${esc(e.message)}. Перевірте, що файли data/*.json записані без помилок (коми, лапки).</p></div>`; });
})();
