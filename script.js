// Фреймворк: Vue 3 - підключається одним тегом <script> з CDN без Babel і збірки,
// а його шаблони з v-for і v-if схожі на звичайний HTML з попередніх практикумів
const API_URL = 'https://jsonplaceholder.typicode.com/todos?userId=2';

console.log('script.js підключено');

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

// Функцію renderWishes з практикуму 7 видалено: її замінено компонентом WishItem,
// який рендериться через v-for, а Vue сам оновлює DOM, коли змінюється масив wishes

// компонент однієї картки бажання: отримує дані лише через props,
// клік по чекбоксу «придбано» передає батьківському компоненту подію toggle(id)
const WishItem = {
    props: ['id', 'name', 'price', 'priority', 'purchased'],
    emits: ['toggle', 'change-priority'],
    data() {
        return { levels: ['високий', 'середній', 'низький'] };
    },
    template: '#wish-item-template'
};

// головний компонент: реактивний масив бажань, форма додавання, сума і завантаження з API
Vue.createApp({
    components: { WishItem },
    template: '#app-template',
    data() {
        return {
            wishes: [
                { id: 'w1', title: 'Бездротові навушники', price: 2499, priority: 'високий', purchased: false },
                { id: 'w2', title: 'Ноутбук', price: 25000, priority: 'високий', purchased: false },
                { id: 'w3', title: 'Телефон', price: 15000, priority: 'середній', purchased: false },
                { id: 'w4', title: 'Грілка для рук', price: 350, priority: 'низький', purchased: false }
            ],
            newWish: { title: '', price: '', priority: 'високий' },
            isLoading: false,
            loadError: ''
        };
    },
    computed: {
        // підсумкова сума - похідне значення, Vue перераховує її сам після кожної зміни wishes
        total() {
            return totalPrice(this.wishes);
        }
    },
    methods: {
        // toggle(id) від WishItem: перемикає «придбано» у масиві, Vue сам перемальовує картку
        toggleWish(id) {
            const wish = this.wishes.find(item => item.id === id);
            wish.purchased = !wish.purchased;
        },
        // change на пріоритеті картки: оновлює пріоритет бажання в масиві
        changePriority(id, priority) {
            const wish = this.wishes.find(item => item.id === id);
            wish.priority = priority;
        },
        // submit форми: додає нове бажання в масив без перезавантаження сторінки й очищає форму
        addWish() {
            this.wishes.push({
                id: `w${Date.now()}`,
                title: this.newWish.title,
                price: Number(this.newWish.price),
                priority: this.newWish.priority,
                purchased: false
            });
            this.newWish = { title: '', price: '', priority: 'високий' };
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
        // завантажує бажання з JSONPlaceholder API (https://jsonplaceholder.typicode.com/todos?userId=2):
        // title - назва бажаного, completed - «вже придбано»; додає їх у реактивний масив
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
                const apiWishes = data.map(todo => ({
                    id: `api-${todo.id}`,
                    title: todo.title,
                    priority: 'середній',
                    purchased: todo.completed,
                    fromApi: true
                }));
                this.wishes = [...this.wishes.filter(wish => !wish.fromApi), ...apiWishes];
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
    mounted() {
        markHighPriority(this.wishes);
        const budget = 16000;
        for (const wish of this.wishes) {
            console.log(`${wish.title} (${wish.price} грн) у межах бюджету ${budget} грн: ${withinBudget(wish.price, budget)}`);
        }
        this.loadData();
    }
}).mount('#app');
