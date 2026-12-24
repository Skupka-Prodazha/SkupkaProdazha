const TG_TOKEN = "9190167301:AAHJXEnp8u4EEc7Ig0LHxbPyusD1qPPV_vo";
const TG_CHAT_ID = "985908155";

function sendToTelegram(text, keyboard = null) {
  if (TG_TOKEN.startsWith("ВСТАВЬТЕ") || TG_CHAT_ID.startsWith("ВСТАВЬТЕ")) {
    console.warn("Telegram не настроен:", text);
    showToast("Демо-режим: заявка сформирована");
    return Promise.resolve();
  }
  const url = `https://api.telegram.org/bot${TG_TOKEN}/sendMessage`;
  const body = { chat_id: TG_CHAT_ID, text, parse_mode: "HTML" };
    if (keyboard) body.reply_markup = { inline_keyboard: keyboard };
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })
    .then(r => r.json())
    .then(res => {
      if (!res.ok) throw new Error(res.description || "Telegram error");
      showToast("Заявка отправлена!");
    })
    .catch(err => {
      console.error(err);
      showToast("Ошибка отправки");
    });
}

function showToast(msg) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = document.createElement("div");
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3000);
}

let PRODUCTS = [];

async function loadProducts() {
  try {
    const res = await fetch("products.json?t=" + Date.now());
    PRODUCTS = await res.json();
  } catch (e) {
    console.error("Не удалось загрузить products.json", e);
    PRODUCTS = [];
  }
}

function getCart() {
  try { return JSON.parse(localStorage.getItem("cart") || "[]"); }
  catch { return []; }
}

function setCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function addToCart(productId) {
  const cart = getCart();
  if (!cart.includes(productId)) {
    cart.push(productId);
    setCart(cart);
    showToast("Товар добавлен в бронирование");
  } else {
    showToast("Товар уже в бронировании");
  }
}

function removeFromCart(productId) {
  setCart(getCart().filter(id => id !== productId));
  if (document.getElementById("cartTable")) renderCart();
}

function renderProducts() {
  const grid = document.getElementById("products");
  if (!grid) return;

    const min = Number(document.getElementById("priceMinInput").value) || 0;
  const max = Number(document.getElementById("priceMaxInput").value) || Infinity;
  const points = [...document.querySelectorAll(".point-filter:checked")].map(c => c.value);
  const cats = [...document.querySelectorAll(".cat-filter:checked")].map(c => c.value);
  const sort = document.getElementById("sort").value;
    const query = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();

      let list = PRODUCTS.filter(p =>
    p.price >= min &&
    p.price <= max &&
    (points.length === 0 || points.includes(p.point)) &&
    (cats.length === 0 || cats.includes(p.category)) &&
    (query === "" ||
      p.title.toLowerCase().includes(query) ||
      p.category.toLowerCase().includes(query) ||
      p.point.toLowerCase().includes(query))
  );

  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list.sort((a, b) => b.price - a.price);

  document.getElementById("count").textContent =
    `Показаны ${list.length === PRODUCTS.length ? "все" : list.length} (${list.length})`;

  grid.innerHTML = list.map(p => `
        <article class="product">
      <a href="product.html?id=${p.id}" class="product-link">
        <img src="${p.img}" alt="${p.title}">
        <div class="product-body">
          <div class="product-title">${p.title}</div>
          <div class="product-meta">${p.category} · ${p.point}</div>
        </div>
      </a>
      <div class="product-footer">
        <div class="product-price">${p.price.toFixed(2)} Br</div>
                ${p.status === "booked"
          ? `<span class="badge booked">Забронирован</span>`
          : `<button class="btn" onclick="addToCart(${p.id})">Забронировать</button>`}
      </div>
    </article>
  `).join("") || "<p>Ничего не найдено.</p>";
}

function initShop() {
  if (!document.getElementById("products")) return;

  const minRange = document.getElementById("priceMin");
  const maxRange = document.getElementById("priceMax");
  const minInput = document.getElementById("priceMinInput");
  const maxInput = document.getElementById("priceMaxInput");

  function syncFromInputs() {
    minRange.value = minInput.value;
    maxRange.value = maxInput.value;
    renderProducts();
  }
  function syncFromRanges() {
    minInput.value = minRange.value;
    maxInput.value = maxRange.value;
    renderProducts();
  }

  minRange.addEventListener("input", syncFromRanges);
  maxRange.addEventListener("input", syncFromRanges);
  minInput.addEventListener("input", syncFromInputs);
  maxInput.addEventListener("input", syncFromInputs);

  document.querySelectorAll(".point-filter, .cat-filter").forEach(cb =>
    cb.addEventListener("change", renderProducts)
   );

  document.getElementById("sort").addEventListener("change", renderProducts);

  const resetBtn = document.getElementById("resetFilters");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      minInput.value = 0;
      maxInput.value = 10000;
      minRange.value = 0;
      maxRange.value = 10000;
      document.querySelectorAll(".point-filter, .cat-filter").forEach(cb => cb.checked = false);
      document.getElementById("sort").value = "default";
      const searchInput = document.getElementById("searchInput");
      if (searchInput) searchInput.value = "";
      renderProducts();
    });
  }

  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.addEventListener("input", renderProducts);
  }

  renderProducts();
}
function initEstimate() {
  const form = document.getElementById("estimateForm");
  if (!form) return;

  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = form.name.value.trim();
    const phone = form.phone.value.trim();
    const type = form.type.value;
    const model = form.model.value.trim();
    const condition = form.condition.value;
    const comment = form.comment.value.trim();

    const text =
      `📥 <b>Новая заявка на оценку</b>\n` +
      `👤 Имя: ${name}\n` +
      `📞 Телефон: ${phone}\n` +
      `📦 Что продаёт: ${type}\n` +
      `🔧 Модель: ${model}\n` +
      `⭐ Состояние: ${condition}\n` +
      `💬 Комментарий: ${comment || "—"}`;

    sendToTelegram(text).then(() => form.reset());
  });
}

function renderCart() {
  const wrap = document.getElementById("cartTable");
  if (!wrap) return;

  const cart = getCart();
  const items = PRODUCTS.filter(p => cart.includes(p.id));
  const total = items.reduce((s, p) => s + p.price, 0);

  if (!items.length) {
    wrap.innerHTML = "<p>Корзина пуста. Перейдите в <a href='shop.html'>магазин</a>.</p>";
    return;
  }

  wrap.innerHTML = `
    <table>
      <thead>
        <tr><th></th><th>Товар</th><th>Цена</th><th>Подытог</th></tr>
      </thead>
      <tbody>
        ${items.map(p => `
          <tr>
            <td><button class="remove-btn" onclick="removeFromCart(${p.id})">×</button></td>
            <td>${p.title}</td>
            <td>${p.price.toFixed(2)} Br</td>
            <td>${p.price.toFixed(2)} Br</td>
          </tr>
        `).join("")}
        <tr class="total-row">
          <td colspan="3">Итого</td>
          <td>${total.toFixed(2)} Br</td>
        </tr>
      </tbody>
    </table>
  `;
}

function initBooking() {
  const form = document.getElementById("bookingForm");
  if (!form) return;

  renderCart();

  form.addEventListener("submit", e => {
    e.preventDefault();
    const cart = getCart();
    if (!cart.length) return showToast("Корзина пуста");

    const items = PRODUCTS.filter(p => cart.includes(p.id));
    const total = items.reduce((s, p) => s + p.price, 0);

    const name = form.name.value.trim();
    const city = form.city.value.trim();
    const phone = form.phone.value.trim();

    const list = items.map(p => `• ${p.title} — ${p.price.toFixed(2)} Br`).join("\n");

    const text =
      `🛒 <b>Новое бронирование</b>\n` +
      `👤 Имя: ${name}\n` +
      `🏙 Город: ${city || "—"}\n` +
      `📞 Телефон: ${phone}\n\n` +
      `Товары:\n${list}\n\n` +
      `<b>Итого: ${total.toFixed(2)} Br</b>`;

        const keyboard = [
      [
        { text: "✅ Подтвердить бронь", callback_data: `confirm:${items[0].id}` },
        { text: "❌ Продано", callback_data: `sold:${items[0].id}` }
      ]
    ];

    sendToTelegram(text, keyboard).then(() => {
      setCart([]);
      renderCart();
      form.reset();
    });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  await loadProducts();
  initShop();
  initEstimate();
  initBooking();
});
document.addEventListener("click", e => {
  const btn = e.target.closest("#phoneBtn");
  const menu = document.getElementById("phoneMenu");
  if (!menu) return;

  if (btn) {
    menu.classList.toggle("show");
  } else if (!e.target.closest(".phone-dropdown")) {
    menu.classList.remove("show");
  }
});
