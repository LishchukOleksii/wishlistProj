const API_URL = 'https://jsonplaceholder.typicode.com/todos?userId=2';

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
        sum += items[i].price ?? 0;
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
// h3 - назва, p - ціна, атрибут data-priority і клас priority-high для високого пріоритету,
// select для зміни пріоритету вже доданого бажання; для бажань з API - позначка «вже придбано»
function renderWishes(items) {
    listContainer.innerHTML = '';
    items.forEach((wish, index) => {
        const card = document.createElement('article');
        const name = document.createElement('h3');
        const priorityLabel = document.createElement('label');
        const prioritySelect = document.createElement('select');
        card.classList.add('card');
        name.textContent = wish.title;
        card.append(name);
        if (wish.price !== undefined) {
            const price = document.createElement('p');
            price.textContent = `${wish.price} грн`;
            price.classList.add('card__price');
            card.append(price);
        }
        if (wish.completed !== undefined) {
            const status = document.createElement('p');
            status.classList.add('card__status');
            status.textContent = wish.completed ? 'Вже придбано' : 'Ще не придбано';
            card.classList.toggle('card--bought', wish.completed);
            card.append(status);
        }
        card.dataset.priority = wish.priority;
        card.dataset.index = index;
        if (wish.priority === 'високий') card.classList.add('priority-high');
        priorityLabel.classList.add('card__priority');
        priorityLabel.textContent = 'Пріоритет: ';
        prioritySelect.classList.add('card__priority-select');
        for (const level of ['високий', 'середній', 'низький']) {
            const option = document.createElement('option');
            option.value = level;
            option.textContent = level;
            prioritySelect.append(option);
        }
        prioritySelect.value = wish.priority;
        priorityLabel.append(prioritySelect);
        card.append(priorityLabel);
        listContainer.append(card);
    });
}

// оновлює підсумкову суму всіх цін у p#total-price
function updateTotal() {
    totalPriceElement.textContent = `${totalPrice(wishes)} грн`;
}

renderWishes(wishes);
updateTotal();
markHighPriority(wishes);

const form = document.querySelector('#wish-form');
const nameInput = document.querySelector('#wish-name');
const priceInput = document.querySelector('#wish-price');
const priorityInput = document.querySelector('#wish-priority');

// submit форми: без перезавантаження сторінки додає нове бажання в масив,
// перемальовує список, оновлює суму й очищає форму
form.addEventListener('submit', event => {
    event.preventDefault();
    const title = nameInput.value.trim();
    const price = Number(priceInput.value);
    const priority = priorityInput.value;
    wishes.push({ title, price, priority });
    renderWishes(wishes);
    updateTotal();
    form.reset();
});

// input на ціні: від'ємне значення - власне повідомлення про помилку
priceInput.addEventListener('input', () => {
    if (priceInput.value !== '' && Number(priceInput.value) < 0) {
        priceInput.setCustomValidity('Ціна не може бути від\'ємною');
    } else {
        priceInput.setCustomValidity('');
    }
});

// change на пріоритеті вже доданого бажання (делегування на контейнер):
// перефарбовує позначку пріоритету картки без повного перерендеру
listContainer.addEventListener('change', event => {
    if (!event.target.classList.contains('card__priority-select')) return;
    const card = event.target.closest('.card');
    const priority = event.target.value;
    wishes[card.dataset.index].priority = priority;
    card.dataset.priority = priority;
    card.classList.toggle('priority-high', priority === 'високий');
});

const budget = 16000;
for (const wish of wishes) {
    console.log(`${wish.title} (${wish.price} грн) у межах бюджету ${budget} грн: ${withinBudget(wish.price, budget)}`);
}

const refreshButton = document.querySelector('#refresh-btn');
const loadStatus = document.querySelector('#load-status');
const loadError = document.querySelector('#load-error');

// показує чи ховає стан завантаження і блокує кнопку «Оновити» на час запиту
function showLoading(isLoading) {
    loadStatus.hidden = !isLoading;
    refreshButton.disabled = isLoading;
}

// виводить зрозуміле користувачу повідомлення про помилку
function showError(message) {
    loadError.textContent = message;
    loadError.hidden = false;
}

// завантажує бажання з JSONPlaceholder API (https://jsonplaceholder.typicode.com/todos?userId=2):
// title - назва бажаного, completed - «вже придбано»; додає їх у масив і перемальовує список
async function loadData() {
    showLoading(true);
    loadError.hidden = true;
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`Сервер відповів кодом ${response.status}`);
        }
        const data = await response.json();
        console.log(data);
        const apiWishes = data.map(todo => ({
            title: todo.title,
            priority: 'середній',
            completed: todo.completed,
            fromApi: true
        }));
        const ownWishes = wishes.filter(wish => !wish.fromApi);
        wishes.length = 0;
        wishes.push(...ownWishes, ...apiWishes);
        renderWishes(wishes);
        updateTotal();
    } catch (error) {
        if (error instanceof TypeError) {
            showError('Список бажань недоступний офлайн');
        } else {
            showError('Не вдалося завантажити дані. Спробуйте пізніше.');
        }
        console.error(error);
    } finally {
        showLoading(false);
    }
}

// click на кнопці «Оновити»: повторний запит без перезавантаження сторінки
refreshButton.addEventListener('click', loadData);

loadData();
