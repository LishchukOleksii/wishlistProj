// Фреймворк: Vue 3 - підключається одним тегом <script> з CDN без Babel і збірки,
// а його шаблони з v-for і v-if схожі на звичайний HTML з попередніх практикумів
// власний локальний сервер з практикуму 14 (server/server.js) замість JSONPlaceholder
const API_URL = '/api/wishes';

console.log('script.js підключено');

// модель одного бажання: id (унікальне число), title, price, url, purchased, priority,
// saved - скільки гривень уже накопичено на купівлю
const defaultWishes = [
    { id: 1, title: 'Бездротові навушники', price: 2499, url: 'https://rozetka.com.ua/ua/search/?text=навушники', purchased: false, priority: 'високий', saved: 1200 },
    { id: 2, title: 'Ноутбук', price: 25000, url: 'https://rozetka.com.ua/ua/search/?text=ноутбук', purchased: false, priority: 'високий', saved: 6000 },
    { id: 3, title: 'Телефон', price: 15000, url: 'https://rozetka.com.ua/ua/search/?text=телефон', purchased: false, priority: 'середній', saved: 0 },
    { id: 4, title: 'Грілка для рук', price: 350, url: 'https://rozetka.com.ua/ua/search/?text=грілка', purchased: false, priority: 'низький', saved: 350 }
];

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

// безпека: посилання на товар приймаємо лише зі схемою http: чи https:,
// інакше рядок на кшталт javascript:alert('XSS') виконався б як код при кліку по href
function safeUrl(url) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
    } catch (error) {
        return '';
    }
}

// зберігає масив бажань у localStorage рядком JSON
function saveToLocalStorage(items) {
    localStorage.setItem('wishes', JSON.stringify(items));
}

// читає масив бажань з localStorage; пошкоджений JSON не ламає застосунок - повертаємо порожній список
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem('wishes');
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

// id видалених бажань - щоб повторне завантаження з API не повертало їх у список
function loadDeletedIds() {
    try {
        return JSON.parse(localStorage.getItem('deletedWishes')) ?? [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

// IndexedDB: база WishlistDB версії 1, object store "wishes" з keyPath "id"
const DB_NAME = 'WishlistDB';
const DB_VERSION = 1;
const STORE_NAME = 'wishes';

// відкриває базу; onupgradeneeded створює object store лише під час першого запуску чи зміни версії
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = event => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// додає новий запис або оновлює наявний з тим самим id (put) у транзакції readwrite
async function addItem(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// оновлення - той самий put: запис з наявним id перезаписується, а не дублюється
const updateItem = item => addItem(item);

// читає всі записи сховища в транзакції readonly
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// видаляє запис за id у транзакції readwrite
async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// одноразова міграція: якщо store порожній, а в localStorage є бажання - переносимо їх в IndexedDB
// і ставимо прапорець wishesMigrated, щоб не дублювати перенесення при наступних запусках
async function migrateFromLocalStorage() {
    if (localStorage.getItem('wishesMigrated') === 'true') return;
    const items = await getAllItems();
    const saved = loadFromLocalStorage();
    if (items.length === 0 && saved.length > 0) {
        for (const item of saved) {
            await addItem(item);
        }
        console.log(`Перенесено з localStorage в IndexedDB: ${saved.length}`);
    }
    localStorage.setItem('wishesMigrated', 'true');
}

// Функцію renderWishes з практикуму 7 видалено: її замінено компонентом WishItem,
// який рендериться через v-for, а Vue сам оновлює DOM, коли змінюється масив wishes

// компонент однієї картки бажання: отримує дані лише через props,
// клік по чекбоксу «придбано» передає батьківському компоненту подію toggle(id)
const WishItem = {
    props: ['id', 'name', 'price', 'priority', 'url', 'saved', 'purchased'],
    emits: ['toggle', 'change-priority', 'save-money', 'remove'],
    data() {
        return { levels: ['високий', 'середній', 'низький'], amount: '' };
    },
    computed: {
        // посилання для href лише після перевірки схеми (дані з localStorage/IndexedDB теж могли бути змінені)
        safeLink() {
            return this.url ? safeUrl(this.url) : '';
        },
        // відсоток накопиченого від ціни товару - з нього береться ширина прогрес-бару;
        // саму зміну ширини плавно анімує CSS transition, JS лише задає нове значення
        progress() {
            return Math.min(100, Math.floor(this.saved * 100 / this.price));
        }
    },
    methods: {
        // «Відкласти»: передає батьківському компоненту суму, яку додали до накопиченого
        addSavings() {
            this.$emit('save-money', this.id, Number(this.amount));
            this.amount = '';
        }
    },
    template: '#wish-item-template'
};

// головний компонент: реактивний масив бажань, форма додавання, сума, сховище і завантаження з API
const app = Vue.createApp({
    components: { WishItem },
    template: '#app-template',
    data() {
        return {
            wishes: [],
            newWish: { title: '', price: '', priority: 'високий', url: '' },
            isLoading: false,
            loadError: '',
            storageError: '',
            useIndexedDB: true,
            storageReady: false,
            notice: null,
            page: 'home',
            params: {},
            notFoundPath: ''
        };
    },
    computed: {
        // список для поточного маршруту: «/» - усі бажання, «/purchased» - лише куплені
        visibleWishes() {
            if (this.page === 'purchased') {
                return this.wishes.filter(wish => wish.purchased);
            }
            return this.wishes;
        },
        // бажання для маршруту «/wishes/:id» - шукаємо запис за id серед даних зі сховища
        selectedWish() {
            return this.wishes.find(wish => String(wish.id) === this.params.id);
        },
        // підсумкова сума - похідне значення, Vue перераховує її сам після кожної зміни wishes
        total() {
            return totalPrice(this.wishes);
        }
    },
    methods: {
        // props для компонента WishItem з одного запису масиву бажань
        cardProps(wish) {
            return {
                id: wish.id,
                name: wish.title,
                price: wish.price,
                priority: wish.priority,
                url: wish.url,
                saved: wish.saved ?? 0,
                purchased: wish.purchased
            };
        },
        // відкриває IndexedDB, виконує міграцію й читає список; без IndexedDB працюємо з localStorage
        async initStorage() {
            try {
                const isFirstRun = localStorage.getItem('wishesMigrated') !== 'true';
                await migrateFromLocalStorage();
                if (isFirstRun && (await getAllItems()).length === 0) {
                    for (const wish of defaultWishes) {
                        await addItem(wish);
                    }
                }
                await this.reloadWishes();
            } catch (error) {
                this.useIndexedDB = false;
                this.storageError = 'Сховище IndexedDB недоступне (наприклад, у режимі приватного перегляду) - бажання збережуться лише в localStorage.';
                console.error(error);
                const saved = loadFromLocalStorage();
                this.wishes = saved.length > 0 ? saved : defaultWishes.map(wish => ({ ...wish }));
            }
            this.storageReady = true;
        },
        // перечитує список з IndexedDB після кожної CRUD-операції
        async reloadWishes() {
            this.wishes = await getAllItems();
        },
        // зберігає зміну одного бажання: put в IndexedDB і копія всього списку в localStorage
        async saveWish(wish) {
            if (this.useIndexedDB) {
                await updateItem({ ...wish });
                await this.reloadWishes();
            }
            saveToLocalStorage(this.wishes);
        },
        // toggle(id) від WishItem: позначення «куплено» - put з оновленим полем purchased
        async toggleWish(id) {
            const wish = this.wishes.find(item => item.id === id);
            wish.purchased = !wish.purchased;
            // безпека: назву передаємо як текст, а не HTML-рядок - шаблон Vue {{ }} екранує її,
            // тож <img src=x onerror=...> у назві показується на екрані і не виконується
            this.notice = {
                title: wish.title,
                action: wish.purchased ? 'позначено як придбане' : 'знову в списку'
            };
            await this.saveWish(wish);
        },
        // change на пріоритеті картки: оновлює пріоритет бажання і зберігає його
        async changePriority(id, priority) {
            const wish = this.wishes.find(item => item.id === id);
            wish.priority = priority;
            await this.saveWish(wish);
        },
        // save-money(id, amount) від WishItem: збільшує накопичену суму (не більше ціни) і зберігає її,
        // після чого прогрес-бар картки плавно розтягується до нового значення
        async saveMoney(id, amount) {
            const wish = this.wishes.find(item => item.id === id);
            wish.saved = Math.min(wish.price, (wish.saved ?? 0) + amount);
            await this.saveWish(wish);
        },
        // remove(id) від WishItem: видалення товару зі списку (delete)
        async removeWish(id) {
            const wish = this.wishes.find(item => item.id === id);
            this.notice = { title: wish.title, action: 'видалено' };
            if (this.useIndexedDB) {
                await deleteItem(id);
                await this.reloadWishes();
            } else {
                this.wishes = this.wishes.filter(item => item.id !== id);
            }
            saveToLocalStorage(this.wishes);
            localStorage.setItem('deletedWishes', JSON.stringify([...loadDeletedIds(), id]));
        },
        // submit форми: додає нове бажання без перезавантаження сторінки, зберігає його й очищає форму
        async addWish() {
            const wish = {
                id: Date.now(),
                title: this.newWish.title,
                price: Number(this.newWish.price),
                url: this.newWish.url ? safeUrl(this.newWish.url) : '',
                purchased: false,
                priority: this.newWish.priority,
                saved: 0
            };
            this.wishes.push(wish);
            this.newWish = { title: '', price: '', priority: 'високий', url: '' };
            await this.saveWish(wish);
        },
        // input на ціні: від'ємне значення - власне повідомлення про помилку
        validatePrice(event) {
            const priceInput = event.target;
            if (priceInput.value !== '' && Number(priceInput.value) < 0) {
                priceInput.setCustomValidity('Ціна не може бути від\'ємною');
            } else {
                priceInput.setCustomValidity('');
            }
        },
        // input на посиланні: дозволені лише адреси http:// та https://
        validateUrl(event) {
            const urlInput = event.target;
            if (urlInput.value !== '' && safeUrl(urlInput.value) === '') {
                urlInput.setCustomValidity('Посилання має починатися з http:// або https://');
            } else {
                urlInput.setCustomValidity('');
            }
        },
        // завантажує бажання з власного сервера (GET /api/wishes, server/server.js на http://localhost:3000);
        // раніше тут був JSONPlaceholder - змінилася лише адреса запиту, обробка помилок та сама;
        // нові записи (яких ще немає за id) додаються в сховище
        async loadData() {
            this.isLoading = true;
            this.loadError = '';
            try {
                const response = await fetch(API_URL);
                if (!response.ok) {
                    throw new Error(`Сервер відповів кодом ${response.status}`);
                }
                const data = await response.json();
                console.log(data);
                const knownIds = [...this.wishes.map(wish => wish.id), ...loadDeletedIds()];
                const apiWishes = data.filter(wish => !knownIds.includes(wish.id));
                for (const wish of apiWishes) {
                    this.wishes.push(wish);
                    if (this.useIndexedDB) await addItem(wish);
                }
                if (this.useIndexedDB) await this.reloadWishes();
                saveToLocalStorage(this.wishes);
            } catch (error) {
                if (error instanceof TypeError) {
                    this.loadError = 'Список бажань недоступний офлайн';
                } else {
                    this.loadError = 'Не вдалося завантажити дані. Спробуйте пізніше.';
                }
                console.error(error);
            } finally {
                this.isLoading = false;
            }
        }
    },
    async mounted() {
        await this.initStorage();
        markHighPriority(this.wishes);
        const budget = 16000;
        for (const wish of this.wishes) {
            console.log(`${wish.title} (${wish.price} грн) у межах бюджету ${budget} грн: ${withinBudget(wish.price, budget)}`);
        }
        this.loadData();
    }
}).mount('#wishlist-app');

// SPA: hash-роутинг (адреса сторінки після #, працює без налаштування сервера).
// Таблиця маршрутів: патерн шляху → view-функція, що показує потрібну «сторінку» в main#app;
// кожна view повторно використовує компонент WishItem і дані зі сховища IndexedDB
const routes = [
    { path: '/', view: renderHome },
    { path: '/wishes/:id', view: renderWishDetail },
    { path: '/purchased', view: renderPurchased }
];

// «/» - форма додавання і список усіх бажаних товарів
function renderHome() {
    app.page = 'home';
}

// «/wishes/:id» - деталі одного товару (ціна, посилання) за id з параметра маршруту
function renderWishDetail(params) {
    app.params = params;
    app.page = 'detail';
}

// «/purchased» - лише вже куплені товари (purchased: true)
function renderPurchased() {
    app.page = 'purchased';
}

// неіснуючий маршрут - сторінка «Не знайдено» з посиланням на головну
function renderNotFound(path) {
    app.notFoundPath = path;
    app.page = 'not-found';
}

// порівнює шлях із патернами маршрутів і витягує параметри на кшталт :id
function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);
    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;
        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = decodeURIComponent(pathParts[i]);
                return true;
            }
            return part === pathParts[i];
        });
        if (isMatch) return { view: route.view, params };
    }
    return null;
}

// визначає поточний шлях з location.hash і викликає відповідну view-функцію
function render() {
    const path = location.hash.slice(1) || '/';
    const match = matchRoute(path);
    if (match) {
        match.view(match.params);
    } else {
        renderNotFound(path);
    }
    window.scrollTo(0, 0);
}

// клієнтська навігація: змінюємо лише хеш, сторінка не перезавантажується
function navigate(href) {
    location.hash = href;
}

// кнопки «назад»/«вперед» і будь-яка зміна хеша - перемальовуємо вміст за новим шляхом
window.addEventListener('hashchange', render);

// клік по посиланню з data-link (меню, назва картки, «До списку») - навігація без звичайного переходу
document.addEventListener('click', event => {
    const link = event.target.closest('a[data-link]');
    if (!link) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
});

render();
