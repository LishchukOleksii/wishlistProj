console.log('script.js підключено');

// прибрати статичні картки-заглушки з практикуму 2
const placeholders = document.querySelectorAll('#wishlist .card');
placeholders.forEach(placeholder => placeholder.remove());

// дані варіанта: масив бажань
const wishes = [
    { title: 'Бездротові навушники', price: 2499, priority: 'високий' },
    { title: 'Ноутбук', price: 25000, priority: 'високий' },
    { title: 'Телефон', price: 15000, priority: 'середній' },
    { title: 'Грілка для рук', price: 350, priority: 'низький' }
];

const listContainer = document.querySelector('#wishlist');
const totalPriceElement = document.querySelector('#total-price');

// підсумовує циклом for загальну вартість усіх бажань і виводить її в консоль
function totalPrice(items) {
    let sum = 0;
    for (let i = 0; i < items.length; i++) {
        sum += items[i].price;
    }
    console.log(`Кількість бажань: ${items.length}`);
    console.log(`Загальна вартість: ${sum} грн`);
    return sum;
}

// позначає бажання з високим пріоритетом
function markHighPriority(items) {
    for (const wish of items) {
        if (wish.priority === 'високий') {
            console.log(`${wish.title} - високий пріоритет`);
        } else {
            console.log(`${wish.title} - пріоритет: ${wish.priority}`);
        }
    }
}

// повертає true, якщо ціна вкладається в бюджет
const withinBudget = (price, budget) => price <= budget;

// виводить на сторінку картку article для кожного бажання з масиву:
// h3 - назва, p - ціна, атрибут data-priority і клас priority-high для високого пріоритету
function renderWishes(items) {
    listContainer.innerHTML = '';
    items.forEach(wish => {
        const card = document.createElement('article');
        const name = document.createElement('h3');
        const price = document.createElement('p');
        card.classList.add('card');
        name.textContent = wish.title;
        price.textContent = `${wish.price} грн`;
        price.classList.add('card__price');
        card.dataset.priority = wish.priority;
        if (wish.priority === 'високий') card.classList.add('priority-high');
        card.append(name, price);
        listContainer.append(card);
    });
}

renderWishes(wishes);

const total = totalPrice(wishes);
totalPriceElement.textContent = `${total} грн`;
markHighPriority(wishes);

const budget = 16000;
for (const wish of wishes) {
    console.log(`${wish.title} (${wish.price} грн) у межах бюджету ${budget} грн: ${withinBudget(wish.price, budget)}`);
}
