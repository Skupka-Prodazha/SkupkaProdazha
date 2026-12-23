// ====== НАСТРОЙКА TELEGRAM ======
// Вставьте токен бота и chat_id (инструкция ниже в тексте)
const TG_TOKEN = "ВСТАВЬТЕ_ТОКЕН_БОТА";
const TG_CHAT_ID = "ВСТАВЬТЕ_CHAT_ID";

function sendToTelegram(text) {
  if (TG_TOKEN.startsWith("ВСТАВЬТЕ") || TG_CHAT_ID.startsWith("ВСТАВЬТЕ")) {
    console.warn("Telegram не настроен. Сообщение:", text);
    showToast("Демо-режим: заявка сформирована");
    return Promise.resolve();
  }
  const url = `https://api.telegram.org/bot${TG_TOKEN}/sendMessage`;
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: TG_CHAT_ID, text, parse_mode: "HTML" })
  })
    .then(r => r.json())
    .then(res => {
      if (!res.ok) throw new Error(res.description || "Telegram error");
      showToast("Заявка отправлена!");
    })
    .catch(err => {
      console.error(err);
      showToast("Ошибка отправки. Попробуйте ещё раз.");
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

// ====== ТОВАРЫ ======
// Замените на свои товары. img — путь к файлу в папке images/
const PRODUCTS = [
  {
    id: 1,
    title: "Корпусной пассивный сабвуфер Alpine SBE-1243BR",
    price: 450,
    category: "Аудиотехника",
    point: "ул. Свиридова 13",
    img: "images/subwoofer.jpg"
  },
  {
    id: 2,
    title: "Наручные часы в подарочной коробке",
    price: 220,
    category: "Часы и фитнес-браслеты",
    point: "пр. Речицкий 75",
    img: "images/watch.jpg"
  },
  {
    id: 3,
    title: "Дрель-шуруповёрт Bosch с набором",
    price: 350,
    category: "Инструмент, расходники",
    point: "пр. Речицкий 75",
    img: "images/drill.jpg"
  }
];

// ====== КОРЗИНА ======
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

// ====== КАТАЛОГ ======
function renderProducts() {
  const grid = document.getElementById("products");
  if (!grid) return;

  const min = Number(document.getElementById("priceMinInput").value) || 0;
  const max = Number(document.getElementById("priceMaxInput").value) || Infinity;
  const points = [...document.querySelectorAll(".point-filter:checked")].map(c => c.value);
  const cats = [...document.querySelectorAll(".cat-filter:checked")].map(c => c.value);
  const sort = document.getElementById("sort").value;

  let list = PRODUCTS.filter(p =>
    p.price >= min && p.price <= max &&
    points.includes(p.point) &&
    cats.includes(p.category)
  );

  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list.sort((a, b) => b.price - a.price);

  document.getElementById("count").textContent =
    `Показаны ${list.length === PRODUCTS.length ? "все" : list.length} (${list.length})`;

  grid.innerHTML = list.map(p => `
    <article class="product">
      <img src="${p.img}" alt="${p.title}">
      <div class="product-body">
        <div class="product-title">${p.title}</div>
        <div class="product-meta">${p.category} · ${p.point}</div>
        <div class="product-price">${p.price.toFixed(2)} Br</div>
        <button class="btn" onclick="addToCart(${p.id})">Забронировать</button>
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

  renderProducts();
}

// ====== ФОРМА ОЦЕНКИ ======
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

// ====== БРОНИРОВАНИЕ ======
function renderCart() {
  const wrap = document.getElementById("cartTable");
  if (!wrap) return;

  const cart = getCart();
  const items = PRODUCTS.filter(p =>
