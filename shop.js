const products = [
  { id: 'drill', category: 'power', name: 'Дрель-шуруповёрт 18 В', price: 7490, stock: 5, specs: '45 Н·м · 2 аккумулятора', description: 'Для сборки мебели, работы с крепежом и сверления дерева. В комплекте два аккумулятора и зарядное устройство.' },
  { id: 'grinder', category: 'power', name: 'Угловая шлифмашина 125 мм', price: 5290, stock: 3, specs: '900 Вт · диск 125 мм', description: 'Сетевая шлифмашина для резки и зачистки металла. Боковую рукоятку можно установить справа или слева.' },
  { id: 'rotary', category: 'power', name: 'Перфоратор SDS-plus', price: 8990, stock: 0, specs: '2,6 Дж · кейс', description: 'Три режима для сверления и долбления. Оснастка фиксируется в патроне SDS-plus.' },
  { id: 'sockets', category: 'hand', name: 'Набор торцевых головок', price: 3890, stock: 8, specs: '46 предметов · ¼ дюйма', description: 'Головки, биты и трещотка в пластиковом кейсе. Подходит для мелкого ремонта и сборки.' },
  { id: 'laser', category: 'measure', name: 'Лазерный уровень', price: 4590, stock: 4, specs: '2 линии · до 15 м', description: 'Проецирует горизонтальную и вертикальную линии для разметки стен и монтажа полок.' },
  { id: 'glasses', category: 'safety', name: 'Защитные очки', price: 590, stock: 12, specs: 'Прозрачные линзы · поликарбонат', description: 'Лёгкие очки закрывают глаза спереди и по бокам. Дужки с мягкими наконечниками.' },
];

const categories = {
  power: 'Электроинструмент',
  hand: 'Ручной инструмент',
  measure: 'Измерение',
  safety: 'Защита',
};
const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});
const storageKey = 'workshop-tools-cart-v1';
const deliveryFee = 490;
const productById = new Map(products.map((product) => [product.id, product]));
const catalog = document.querySelector('#products');
const template = document.querySelector('#product-template');
const categoriesMenu = document.querySelector('#categories');
const search = document.querySelector('#search');
const sort = document.querySelector('#sort');
const available = document.querySelector('#available');
const cartDialog = document.querySelector('#cart');
const productDialog = document.querySelector('#detail');
const checkout = document.querySelector('#checkout');
const shipping = document.querySelector('#shipping');
const cartItems = document.querySelector('#cart-items');
const orderStatus = document.querySelector('#order-status');
let category = 'all';

function readCart() {
  const quantities = new Map();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    for (const [id, quantity] of Object.entries(saved || {})) {
      const product = productById.get(id);
      if (product && Number.isInteger(quantity) && quantity > 0 && product.stock > 0) {
        quantities.set(id, Math.min(quantity, product.stock));
      }
    }
  } catch {
    // The cart still works for the current page when storage is unavailable.
  }
  return quantities;
}

const cart = readCart();

function saveCart() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(cart)));
  } catch {
    // The current cart remains in memory.
  }
}

function normalize(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

function updateAddButton(button, product) {
  const quantity = cart.get(product.id) || 0;
  button.disabled = quantity >= product.stock;
  button.textContent = product.stock && quantity ? 'В корзине: ' + quantity
    : product.stock ? 'В корзину' : 'Нет в наличии';
  button.setAttribute('aria-label', product.stock ? 'В корзину: ' + product.name : 'Нет в наличии: ' + product.name);
}

function addButton(button, product) {
  button.dataset.addProduct = product.id;
  updateAddButton(button, product);
  button.onclick = () => changeQuantity(product.id, (cart.get(product.id) || 0) + 1);
}

function renderCatalog() {
  const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  const visible = products.filter((product) => {
    const description = normalize(product.name + ' ' + product.specs + ' ' + categories[product.category]);
    return (category === 'all' || product.category === category)
      && (!available.checked || product.stock > 0)
      && words.every((word) => description.includes(word));
  });
  if (sort.value !== 'default') {
    visible.sort((left, right) => sort.value === 'ascending' ? left.price - right.price : right.price - left.price);
  }
  catalog.replaceChildren();
  for (const product of visible) {
    const card = template.content.cloneNode(true);
    card.querySelector('.product-name').textContent = product.name;
    card.querySelector('.product-category').textContent = categories[product.category];
    card.querySelector('.product-spec').textContent = product.specs;
    card.querySelector('.product-price').textContent = money.format(product.price);
    card.querySelector('img').src = 'assets/' + product.id + '.webp';
    const detailButton = card.querySelector('.product-image');
    detailButton.setAttribute('aria-label', 'Подробнее: ' + product.name);
    detailButton.onclick = () => openDetail(product);
    addButton(card.querySelector('.add'), product);
    catalog.append(card);
  }
  document.querySelector('#results').textContent = visible.length
    ? 'Найдено товаров: ' + visible.length
    : 'Товаров по этим условиям нет. Измените поиск или фильтры.';
}

function openDetail(product) {
  document.querySelector('#detail-title').textContent = product.name;
  const image = document.querySelector('#detail-image');
  image.src = 'assets/' + product.id + '.webp';
  image.alt = product.name;
  document.querySelector('#detail-description').textContent = product.description;
  document.querySelector('#detail-price').textContent = money.format(product.price);
  addButton(document.querySelector('#detail-add'), product);
  productDialog.showModal();
}

function changeQuantity(id, quantity) {
  const product = productById.get(id);
  const feedback = document.querySelector('#feedback');
  if (quantity > product.stock) {
    feedback.textContent = 'В наличии только ' + product.stock + ' шт.';
    return;
  }
  if (quantity > 0) {
    cart.set(id, quantity);
  } else {
    cart.delete(id);
  }
  feedback.textContent = product.name + (quantity > 0 ? ' в корзине: ' + quantity : ' — удалено');
  orderStatus.textContent = '';
  saveCart();
  renderCart();
}

function quantityButton(label, description, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-label', description);
  button.addEventListener('click', handler);
  return button;
}

function renderCart() {
  const previousFocus = cartItems.contains(document.activeElement)
    ? document.activeElement.getAttribute('aria-label') : null;
  let count = 0;
  let total = 0;
  cartItems.replaceChildren();
  for (const [id, quantity] of cart) {
    const product = productById.get(id);
    count += quantity;
    total += product.price * quantity;
    const row = document.createElement('article');
    row.className = 'cart-row';
    const title = document.createElement('h3');
    title.textContent = product.name;
    const price = document.createElement('p');
    price.textContent = money.format(product.price * quantity);
    const controls = document.createElement('div');
    controls.className = 'quantity';
    const decrease = quantityButton('−', 'Уменьшить: ' + product.name, () => changeQuantity(id, quantity - 1));
    const number = document.createElement('output');
    number.value = quantity;
    number.setAttribute('aria-label', 'Количество: ' + product.name);
    const increase = quantityButton('+', 'Увеличить: ' + product.name, () => changeQuantity(id, quantity + 1));
    increase.disabled = quantity >= product.stock;
    const remove = quantityButton('Удалить', 'Удалить: ' + product.name, () => changeQuantity(id, 0));
    remove.className = 'remove';
    controls.append(decrease, number, increase, remove);
    row.append(title, price, controls);
    cartItems.append(row);
  }
  document.querySelector('#cart-count').textContent = count;
  for (const button of document.querySelectorAll('[data-add-product]')) {
    updateAddButton(button, productById.get(button.dataset.addProduct));
  }
  checkout.hidden = !count;
  if (!count) {
    const empty = document.createElement('p');
    empty.textContent = 'Корзина пуста.';
    cartItems.append(empty);
  }
  if (count && shipping.value === 'courier') total += deliveryFee;
  document.querySelector('#cart-total').textContent = money.format(total);
  if (previousFocus) {
    const replacement = [...cartItems.querySelectorAll('button:not(:disabled)')]
      .find((button) => button.getAttribute('aria-label') === previousFocus);
    (replacement || cartDialog.querySelector('[data-close]')).focus();
  }
}

categoriesMenu.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-category]');
  if (!button) return;
  category = button.dataset.category;
  for (const item of categoriesMenu.querySelectorAll('button')) {
    item.setAttribute('aria-pressed', String(item === button));
  }
  renderCatalog();
});
search.addEventListener('input', renderCatalog);
sort.addEventListener('change', renderCatalog);
available.addEventListener('change', renderCatalog);
shipping.addEventListener('change', renderCart);
document.querySelector('#cart-open').addEventListener('click', () => cartDialog.showModal());
for (const dialog of [cartDialog, productDialog]) {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
}
checkout.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!cart.size) return;
  const amount = document.querySelector('#cart-total').textContent;
  cart.clear();
  saveCart();
  checkout.reset();
  renderCart();
  cartDialog.querySelector('[data-close]').focus();
  orderStatus.textContent = 'Демозаказ на ' + amount + ' оформлен. Оплата не проводилась.';
});
renderCatalog();
renderCart();
