console.log('script.js підключено');

// дані варіанта: масив бажань
const wishes = [
    { title: 'Бездротові навушники', price: 2499, priority: 'високий' },
    { title: 'Ноутбук', price: 25000, priority: 'високий' },
    { title: 'Телефон', price: 15000, priority: 'середній' },
    { title: 'Грілка для рук', price: 350, priority: 'низький' }
];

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

totalPrice(wishes);
markHighPriority(wishes);

const budget = 16000;
for (const wish of wishes) {
    console.log(`${wish.title} (${wish.price} грн) у межах бюджету ${budget} грн: ${withinBudget(wish.price, budget)}`);
}
