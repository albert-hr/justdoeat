/*
 * Camada de dados do Just Do Eat (demonstração).
 * Dados-base são gerados de forma determinística. Tudo o que o usuário faz
 * (pedidos, avaliações, ações do admin) fica no localStorage e dispara o evento
 * "jde:change", então qualquer painel aberto se atualiza ao vivo, inclusive entre abas.
 */
(function () {
    const K = {
        orders: 'jde.orders.v2',
        orderState: 'jde.orderState',
        reviews: 'jde.reviews.v2',
        users: 'jde.users.extra',
        userState: 'jde.userState',
        restState: 'jde.restState',
        visits: 'jde.visits',
        activity: 'jde.activity',
        products: 'justdoeat-products-v2'
    };
    const DAY = 864e5;
    const SEED_DAYS = 60;

    const STATUS = {
        novo: 'Novo',
        preparando: 'Em preparo',
        entrega: 'Saiu para entrega',
        entregue: 'Entregue',
        cancelado: 'Cancelado'
    };
    const STATUS_FLOW = ['novo', 'preparando', 'entrega', 'entregue'];

    const RESTAURANTS = [
        { slug: 'sabordavila', name: 'Sabor da Vila', category: 'comidas', kind: 'Lanches', cover: 'images/photos/burger2.jpg', page: 'sabordavila.html', target: 4.8, volume: 8, ticket: 0, own: true },
        { slug: 'mcdonalds', name: "Mc. Donald's", category: 'comidas', kind: 'Lanches', cover: 'images/photos/burger.jpg', page: 'mcdonalds.html', target: 4.9, volume: 13, ticket: 34 },
        { slug: 'burgerking', name: 'Burger King', category: 'comidas', kind: 'Lanches', cover: 'images/photos/burger2.jpg', page: 'burgerking.html', target: 4.8, volume: 11, ticket: 38 },
        { slug: 'starbucks', name: 'Starbucks', category: 'bebidas', kind: 'Cafés', cover: 'images/photos/coffee.jpg', page: 'starbucks.html', target: 4.7, volume: 9, ticket: 29 },
        { slug: 'outback', name: 'Outback', category: 'comidas', kind: 'Pratos', cover: 'images/photos/steak.jpg', page: 'outback.html', target: 4.7, volume: 6, ticket: 84 },
        { slug: 'habibs', name: "Habib's", category: 'comidas', kind: 'Árabe', cover: 'images/photos/esfiha.jpg', page: 'habibs.html', target: 4.3, volume: 10, ticket: 27 }
    ];

    const DEFAULT_PRODUCTS = [
        { id: 'x-salada', name: 'X-Salada', description: 'Pão brioche, hambúrguer 150 g, queijo, alface e tomate', price: 'R$ 24,00', category: 'Lanches', image: 'images/photos/burger2.jpg', active: true },
        { id: 'x-bacon', name: 'X-Bacon', description: 'Hambúrguer 150 g, bacon crocante, cheddar e maionese da casa', price: 'R$ 28,00', category: 'Lanches', image: 'images/photos/burger.jpg', active: true },
        { id: 'x-tudo', name: 'X-Tudo', description: 'Duplo, bacon, ovo, queijo, salada e molho especial', price: 'R$ 32,00', category: 'Lanches', image: 'images/photos/burger2.jpg', active: true },
        { id: 'batata-rustica', name: 'Batata Rústica', description: 'Batatas com casca, alho e alecrim', price: 'R$ 16,00', category: 'Porções', image: 'images/photos/fries.jpg', active: true },
        { id: 'aneis-de-cebola', name: 'Anéis de Cebola', description: 'Empanados e sequinhos, com molho barbecue', price: 'R$ 18,00', category: 'Porções', image: 'images/photos/onion.jpg', active: true },
        { id: 'pizza-marguerita', name: 'Pizza Marguerita', description: 'Molho de tomate, mussarela e manjericão', price: 'R$ 35,00', category: 'Comidas', image: 'images/photos/pizza.jpg', active: true },
        { id: 'marmita-do-dia', name: 'Marmita do Dia', description: 'Arroz, feijão, proteína do dia e salada', price: 'R$ 22,00', category: 'Comidas', image: 'images/photos/lunch.jpg', active: true },
        { id: 'espetinho-kebab', name: 'Espetinho Kebab', description: 'Carne temperada na brasa com vinagrete', price: 'R$ 20,00', category: 'Comidas', image: 'images/photos/kebab.jpg', active: true },
        { id: 'milkshake-chocolate', name: 'Milkshake de Chocolate', description: 'Sorvete, calda e chantilly, 400 ml', price: 'R$ 17,00', category: 'Bebidas', image: 'images/photos/shake.jpg', active: true },
        { id: 'cha-gelado', name: 'Chá Gelado', description: 'Chá preto com limão, 500 ml', price: 'R$ 9,00', category: 'Bebidas', image: 'images/photos/icedtea.jpg', active: true },
        { id: 'cafe-com-leite', name: 'Café com Leite', description: 'Café coado na hora com leite vaporizado', price: 'R$ 8,00', category: 'Bebidas', image: 'images/photos/latte.jpg', active: true },
        { id: 'brownie-sorvete', name: 'Brownie com Sorvete', description: 'Brownie quente, sorvete de creme e calda', price: 'R$ 15,00', category: 'Sobremesas', image: 'images/photos/dessert.jpg', active: true }
    ];

    const GENERIC_ITEMS = {
        mcdonalds: [['Big Mac', 29], ['McChicken', 24], ['Batata Grande', 16], ['McShake', 15], ['McNuggets 10un', 26]],
        burgerking: [['Whopper', 32], ['Combo Whopper', 44], ['Onion Rings', 17], ['Chicken Crispy', 27], ['Milkshake', 16]],
        starbucks: [['Caffè Latte', 17], ['Cappuccino', 18], ['Frappuccino', 27], ['Cookie', 12], ['Chá Gelado', 15]],
        outback: [['Ribs', 94], ['Bloomin Onion', 46], ['Costela Grelhada', 88], ['Cheesecake', 32], ['Chá Gelado', 14]],
        habibs: [['Esfiha de Carne', 5], ['Kibe', 6], ['Beirute', 28], ['Combo 10 Esfihas', 42], ['Guaraná 2L', 12]]
    };

    const FIRST = ['Ana', 'Bruno', 'Camila', 'Diego', 'Elisa', 'Felipe', 'Gabriela', 'Heitor', 'Isabela', 'João', 'Karina', 'Lucas', 'Marina', 'Nicolas', 'Olívia', 'Paulo', 'Rafaela', 'Samuel', 'Talita', 'Vinícius', 'Yasmin', 'Rodrigo', 'Beatriz', 'Mateus'];
    const LAST = ['Silva', 'Lima', 'Souza', 'Oliveira', 'Santos', 'Pereira', 'Costa', 'Almeida', 'Ribeiro', 'Carvalho', 'Gomes', 'Martins', 'Rocha', 'Barbosa', 'Nunes'];
    const COMMENTS = {
        5: ['Chegou quentinho e antes do prazo.', 'Melhor lanche da região, sem dúvida.', 'Capricho na embalagem e sabor excelente.', 'Pedi de novo no dia seguinte. Recomendo.', 'Atendimento ótimo e comida na temperatura certa.', 'Porção generosa e preço justo.'],
        4: ['Muito bom, só demorou um pouco.', 'Gostoso, voltarei a pedir.', 'Boa comida, embalagem poderia ser melhor.', 'Tudo certo, só faltou um molho.'],
        3: ['Razoável. Esperava mais pelo preço.', 'Veio morno, mas o sabor estava bom.', 'Ok, nada de especial.'],
        2: ['Demorou bastante e chegou frio.', 'Faltou um item do pedido.'],
        1: ['Pedido errado e sem retorno do restaurante.']
    };

    function rng(seed) {
        let a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    const pick = (rand, list) => list[Math.floor(rand() * list.length)];
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const slugify = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const parseMoney = (v) => (typeof v === 'number' ? v : Number(String(v || '').replace(/[^\d,]/g, '').replace(',', '.')) || 0);

    function read(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (error) {
            return fallback;
        }
    }
    function write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) { /* armazenamento indisponível */ }
        notify();
    }

    const listeners = new Set();
    function notify() {
        cache.clear();
        listeners.forEach((fn) => { try { fn(); } catch (error) { /* ignora */ } });
        window.dispatchEvent(new Event('jde:change'));
    }
    const cache = new Map();
    function memo(key, fn) {
        if (!cache.has(key)) cache.set(key, fn());
        return cache.get(key);
    }
    window.addEventListener('storage', (event) => {
        if (event.key && event.key.startsWith('jde.') || event.key === K.products) {
            cache.clear();
            listeners.forEach((fn) => { try { fn(); } catch (error) { /* ignora */ } });
        }
    });
    function subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
    }

    /* ---------- Cardápio ---------- */
    function products() {
        return read(K.products, null) || DEFAULT_PRODUCTS.map((p) => ({ ...p }));
    }
    function saveProducts(list) {
        write(K.products, list);
    }
    function productImage(name, restaurant) {
        const found = products().find((p) => norm(p.name) === norm(name));
        if (found && found.image) return found.image;
        const text = norm(name);
        const guesses = [['shake', 'shake'], ['cafe', 'latte'], ['latte', 'latte'], ['cappuccino', 'latte'], ['cha', 'icedtea'], ['frappuccino', 'coffee'], ['pizza', 'pizza'], ['batata', 'fries'], ['onion', 'onion'], ['cebola', 'onion'], ['esfiha', 'esfiha'], ['kibe', 'kebab'], ['kebab', 'kebab'], ['beirute', 'kebab'], ['ribs', 'steak'], ['costela', 'steak'], ['brownie', 'dessert'], ['cheesecake', 'dessert'], ['cookie', 'dessert'], ['marmita', 'lunch'], ['guarana', 'icedtea'], ['whopper', 'burger2'], ['big mac', 'burger'], ['x-', 'burger2'], ['mc', 'burger']];
        const hit = guesses.find(([needle]) => text.includes(needle));
        if (hit) return `images/photos/${hit[1]}.jpg`;
        const r = RESTAURANTS.find((item) => item.slug === restaurant);
        return r ? r.cover : 'images/photos/lunch.jpg';
    }

    /* ---------- Pedidos ---------- */
    function seedOrders() {
        const orders = [];
        const pool = seedClients();
        const menu = DEFAULT_PRODUCTS.map((p) => ({ id: p.id, name: p.name, price: parseMoney(p.price) }));
        const now = Date.now();
        const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
        RESTAURANTS.forEach((r, ri) => {
            const items = r.own ? menu : GENERIC_ITEMS[r.slug].map(([name, price]) => ({ id: slugify(name), name, price }));
            const weights = r.own ? [10, 8, 6, 7, 5, 4, 6, 3, 5, 5, 3, 3] : [9, 7, 6, 4, 3];
            for (let day = 0; day < SEED_DAYS; day += 1) {
                const rand = rng(1000 * (ri + 1) + day);
                const date = new Date(startOfToday.getTime() - day * DAY);
                const weekday = date.getDay();
                const growth = 0.62 + 0.38 * ((SEED_DAYS - day) / SEED_DAYS);
                const weekend = weekday === 5 || weekday === 6 ? 1.35 : weekday === 0 ? 1.15 : 1;
                const count = Math.max(1, Math.round(r.volume * growth * weekend * (0.75 + rand() * 0.5)));
                for (let n = 0; n < count; n += 1) {
                    const peak = rand();
                    const hour = peak < 0.42 ? 11 + Math.floor(rand() * 3) : peak < 0.88 ? 18 + Math.floor(rand() * 4) : 9 + Math.floor(rand() * 13);
                    const at = date.getTime() + hour * 36e5 + Math.floor(rand() * 36e5);
                    if (at > now) continue;
                    const lines = [];
                    const lineCount = 1 + Math.floor(rand() * 3);
                    for (let l = 0; l < lineCount; l += 1) {
                        let roll = rand() * weights.reduce((a, b) => a + b, 0);
                        let idx = 0;
                        while (idx < weights.length - 1 && roll > weights[idx]) { roll -= weights[idx]; idx += 1; }
                        const base = items[idx];
                        const existing = lines.find((line) => line.id === base.id);
                        if (existing) existing.quantity += 1;
                        else lines.push({ id: base.id, name: base.name, price: base.price, quantity: 1 + (rand() < 0.25 ? 1 : 0) });
                    }
                    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
                    const ageMin = (now - at) / 6e4;
                    let status = 'entregue';
                    if (day === 0 && ageMin < 20) status = 'novo';
                    else if (day === 0 && ageMin < 45) status = 'preparando';
                    else if (day === 0 && ageMin < 70) status = 'entrega';
                    else if (rand() < 0.06) status = 'cancelado';
                    const person = pool[Math.floor(rand() * pool.length)];
                    orders.push({
                        id: `JDE-${String(2000 + ri * 400 + day * 7 + n).padStart(4, '0')}${r.slug.slice(0, 1).toUpperCase()}`,
                        restaurant: r.slug,
                        restaurantName: r.name,
                        customer: { name: person.name, email: person.email },
                        items: lines,
                        total,
                        status,
                        createdAt: at,
                        seed: true
                    });
                }
            }
        });
        return orders;
    }

    function allOrders() {
        return memo('orders', () => {
            const state = read(K.orderState, {});
            const merged = seedOrders().concat(read(K.orders, [])).map((order) => {
                const patch = state[order.id];
                return patch ? { ...order, status: patch.status, log: patch.log } : order;
            });
            return merged.sort((a, b) => b.createdAt - a.createdAt);
        });
    }
    const ordersFor = (slug) => allOrders().filter((order) => order.restaurant === slug);

    function addOrders(list) {
        write(K.orders, list.concat(read(K.orders, [])));
    }
    function setOrderStatus(id, status, actor, note) {
        const state = read(K.orderState, {});
        const prev = state[id] || {};
        state[id] = { status, log: (prev.log || []).concat({ status, at: Date.now(), actor: actor || 'Sistema', note: note || '' }) };
        write(K.orderState, state);
        logActivity(actor || 'Sistema', `Pedido ${id}: ${STATUS[status].toLowerCase()}${note ? ` (${note})` : ''}`, 'pedido');
    }
    function nextStatus(status) {
        const i = STATUS_FLOW.indexOf(status);
        return i >= 0 && i < STATUS_FLOW.length - 1 ? STATUS_FLOW[i + 1] : null;
    }

    /* ---------- Avaliações ---------- */
    function starWeights(target) {
        let lo = -2, hi = 6;
        const mean = (lam) => {
            const w = [1, 2, 3, 4, 5].map((k) => Math.exp(lam * k));
            return w.reduce((s, x, i) => s + x * (i + 1), 0) / w.reduce((s, x) => s + x, 0);
        };
        for (let i = 0; i < 40; i += 1) {
            const mid = (lo + hi) / 2;
            if (mean(mid) < target) lo = mid; else hi = mid;
        }
        const w = [1, 2, 3, 4, 5].map((k) => Math.exp(((lo + hi) / 2) * k));
        const sum = w.reduce((s, x) => s + x, 0);
        return w.map((x) => x / sum);
    }
    function drawStars(u, weights) {
        let acc = 0;
        for (let i = 0; i < 5; i += 1) { acc += weights[i]; if (u <= acc) return i + 1; }
        return 5;
    }
    function seedReviews() {
        const out = [];
        RESTAURANTS.forEach((r, ri) => {
            const rand = rng(777 + ri * 31);
            const count = r.own ? 54 : 38 + Math.floor(rand() * 40);
            const weights = starWeights(r.target);
            for (let i = 0; i < count; i += 1) {
                const stars = drawStars(rand(), weights);
                const daysAgo = Math.floor(Math.pow(rand(), 1.5) * 58);
                out.push({
                    id: `seed-${r.slug}-${i}`,
                    restaurant: r.slug,
                    author: `${pick(rand, FIRST)} ${pick(rand, LAST).charAt(0)}.`,
                    stars,
                    text: pick(rand, COMMENTS[stars]),
                    createdAt: Date.now() - daysAgo * DAY - Math.floor(rand() * DAY)
                });
            }
        });
        return out;
    }
    function allReviews() {
        return memo('reviews', () => seedReviews().concat(read(K.reviews, [])).sort((a, b) => b.createdAt - a.createdAt));
    }
    const reviewsFor = (slug) => allReviews().filter((review) => review.restaurant === slug);
    function ratingFor(slug) {
        const list = reviewsFor(slug);
        const dist = [0, 0, 0, 0, 0];
        list.forEach((review) => { dist[review.stars - 1] += 1; });
        const count = list.length;
        const avg = count ? list.reduce((sum, review) => sum + review.stars, 0) / count : 0;
        return { avg, count, dist };
    }
    function addReview(review) {
        const saved = read(K.reviews, []);
        const entry = { id: `r-${Date.now()}`, createdAt: Date.now(), real: true, ...review };
        write(K.reviews, [entry].concat(saved));
        logActivity(entry.author, `Avaliou ${restaurantName(entry.restaurant)} com ${entry.stars}★`, 'avaliacao');
        return entry;
    }
    const hasReview = (orderId) => read(K.reviews, []).some((review) => review.orderId === orderId);
    const restaurantName = (slug) => (RESTAURANTS.find((r) => r.slug === slug) || {}).name || slug;

    /* ---------- Usuários e parceiros (admin) ---------- */
    function seedClients() {
        return memo('seedClients', () => {
            const rand = rng(4242);
            const list = [];
            const fixed = [['Ana Silva', 'ana.silva@email.com', 71], ['Bruno Lima', 'bruno@email.com', 55]];
            fixed.forEach(([name, email, ago], i) => list.push({ id: `c-fixed-${i}`, name, email, phone: '(11) 98877-12' + (10 + i), createdAt: Date.now() - ago * DAY, status: 'Ativo' }));
            for (let i = 0; i < 54; i += 1) {
                const name = `${pick(rand, FIRST)} ${pick(rand, LAST)}`;
                const status = rand() < 0.04 ? 'Bloqueado' : rand() < 0.1 ? 'Pendente' : 'Ativo';
                list.push({
                    id: `c-${i}`,
                    name,
                    email: `${slugify(name).replace(/-/g, '.')}${i}@email.com`,
                    phone: `(11) 9${Math.floor(1000 + rand() * 8999)}-${Math.floor(1000 + rand() * 8999)}`,
                    createdAt: Date.now() - Math.floor(Math.pow(rand(), 1.7) * 89) * DAY - Math.floor(rand() * DAY),
                    status
                });
            }
            return list;
        });
    }

    function clients() {
        return memo('clients', () => {
            const list = seedClients();
            const extra = read(K.users, []).filter((u) => u.perfil !== 'Restaurante').map((u, i) => ({ id: `c-new-${i}`, name: u.nome, email: u.email, phone: u.telefone || '', createdAt: u.createdAt, status: 'Ativo', real: true }));
            const state = read(K.userState, {});
            return list.concat(extra).filter((c) => !(state[c.id] && state[c.id].deleted)).map((c) => ({ ...c, ...(state[c.id] || {}) }))
                .map((c) => ({ ...c, orders: allOrders().filter((o) => norm(o.customer.email) === norm(c.email)).length }))
                .sort((a, b) => b.createdAt - a.createdAt);
        });
    }
    function updateClient(id, patch, actor, text) {
        const state = read(K.userState, {});
        state[id] = { ...(state[id] || {}), ...patch };
        write(K.userState, state);
        if (text) logActivity(actor || 'Admin', text, 'cliente');
    }

    function partners() {
        return memo('partners', () => {
            const base = [
                { id: 'p-0', name: 'Sabor da Vila', slug: 'sabordavila', category: 'Lanches', status: 'Aprovado', commission: 10, owner: 'contato@sabordavila.com.br', createdAt: Date.now() - 48 * DAY },
                { id: 'p-1', name: "Mc. Donald's", slug: 'mcdonalds', category: 'Lanches', status: 'Aprovado', commission: 14, owner: 'parcerias@mcd.example', createdAt: Date.now() - 86 * DAY },
                { id: 'p-2', name: 'Burger King', slug: 'burgerking', category: 'Lanches', status: 'Aprovado', commission: 14, owner: 'parcerias@bk.example', createdAt: Date.now() - 80 * DAY },
                { id: 'p-3', name: 'Starbucks', slug: 'starbucks', category: 'Cafés', status: 'Aprovado', commission: 13, owner: 'parcerias@sbx.example', createdAt: Date.now() - 74 * DAY },
                { id: 'p-4', name: 'Outback', slug: 'outback', category: 'Pratos', status: 'Aprovado', commission: 12, owner: 'parcerias@outback.example', createdAt: Date.now() - 69 * DAY },
                { id: 'p-5', name: "Habib's", slug: 'habibs', category: 'Árabe', status: 'Aprovado', commission: 12, owner: 'parcerias@habibs.example', createdAt: Date.now() - 62 * DAY },
                { id: 'p-6', name: 'Café Novo', slug: '', category: 'Bebidas', status: 'Pendente', commission: 12, owner: 'oi@cafenovo.example', createdAt: Date.now() - 3 * DAY },
                { id: 'p-7', name: 'Pizzaria Bella Massa', slug: '', category: 'Pizzas', status: 'Pendente', commission: 12, owner: 'bella@massa.example', createdAt: Date.now() - 1 * DAY },
                { id: 'p-8', name: 'Doceria Açúcar & Afeto', slug: '', category: 'Sobremesas', status: 'Suspenso', commission: 12, owner: 'ola@acucar.example', createdAt: Date.now() - 33 * DAY }
            ];
            const extra = read(K.users, []).filter((u) => u.perfil === 'Restaurante').map((u, i) => ({ id: `p-new-${i}`, name: u.nome, slug: '', category: 'Novo', status: 'Pendente', commission: 12, owner: u.email, createdAt: u.createdAt, real: true }));
            const state = read(K.restState, {});
            return base.concat(extra).filter((p) => !(state[p.id] && state[p.id].deleted)).map((p) => ({ ...p, ...(state[p.id] || {}) }))
                .map((p) => {
                    const rating = p.slug ? ratingFor(p.slug) : { avg: 0, count: 0 };
                    const orders = p.slug ? ordersFor(p.slug).filter((o) => o.status !== 'cancelado') : [];
                    return { ...p, rating: rating.avg, reviews: rating.count, orders: orders.length, revenue: orders.reduce((s, o) => s + o.total, 0) };
                });
        });
    }
    function updatePartner(id, patch, actor, text) {
        const state = read(K.restState, {});
        state[id] = { ...(state[id] || {}), ...patch };
        write(K.restState, state);
        if (text) logActivity(actor || 'Admin', text, 'restaurante');
    }
    function registerUser(user) {
        write(K.users, read(K.users, []).concat({ ...user, createdAt: Date.now() }));
    }

    /* ---------- Visitas e atividade ---------- */
    const dayStamp = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
    function trackVisit() {
        try {
            if (sessionStorage.getItem('jde.counted')) return;
            sessionStorage.setItem('jde.counted', '1');
        } catch (error) { /* segue */ }
        const visits = read(K.visits, {});
        const key = String(dayStamp(Date.now()));
        visits[key] = (visits[key] || 0) + 1;
        try { localStorage.setItem(K.visits, JSON.stringify(visits)); } catch (error) { /* segue */ }
    }
    function visitsByDay(days) {
        return memo(`visits${days}`, () => {
            const local = read(K.visits, {});
            const today = dayStamp(Date.now());
            const out = [];
            for (let i = days - 1; i >= 0; i -= 1) {
                const day = today - i * DAY;
                const rand = rng(90000 + Math.round(day / DAY));
                const date = new Date(day);
                const weekend = date.getDay() === 5 || date.getDay() === 6 ? 1.25 : 1;
                const growth = 0.7 + 0.3 * ((SEED_DAYS - i) / SEED_DAYS);
                const views = Math.round((240 * growth * weekend) * (0.82 + rand() * 0.36)) + (local[String(day)] || 0);
                out.push({ day, views, visitors: Math.round(views * (0.58 + rand() * 0.08)) });
            }
            return out;
        });
    }
    function logActivity(actor, text, kind) {
        const list = read(K.activity, []);
        list.unshift({ at: Date.now(), actor, text, kind: kind || 'sistema' });
        try { localStorage.setItem(K.activity, JSON.stringify(list.slice(0, 60))); } catch (error) { /* segue */ }
    }
    function activity() {
        const saved = read(K.activity, []);
        if (saved.length >= 6) return saved;
        const seeded = [
            { at: Date.now() - 18 * 6e4, actor: 'Sistema', text: 'Novo restaurante aguardando aprovação: Pizzaria Bella Massa', kind: 'restaurante' },
            { at: Date.now() - 52 * 6e4, actor: 'Sistema', text: '12 novos cadastros de clientes hoje', kind: 'cliente' },
            { at: Date.now() - 3 * 36e5, actor: 'Sistema', text: 'Café Novo enviou documentos para análise', kind: 'restaurante' }
        ];
        return saved.concat(seeded).slice(0, 12);
    }

    /* ---------- Utilitários de estatística ---------- */
    function salesByDay(orders, days) {
        const today = dayStamp(Date.now());
        const out = [];
        for (let i = days - 1; i >= 0; i -= 1) out.push({ day: today - i * DAY, total: 0, count: 0 });
        const index = new Map(out.map((item, i) => [item.day, i]));
        orders.forEach((order) => {
            if (order.status === 'cancelado') return;
            const i = index.get(dayStamp(order.createdAt));
            if (i !== undefined) { out[i].total += order.total; out[i].count += 1; }
        });
        return out;
    }
    function topItems(orders, limit) {
        const map = new Map();
        orders.forEach((order) => {
            if (order.status === 'cancelado') return;
            order.items.forEach((item) => {
                const entry = map.get(item.name) || { name: item.name, quantity: 0, revenue: 0 };
                entry.quantity += item.quantity;
                entry.revenue += item.price * item.quantity;
                map.set(item.name, entry);
            });
        });
        return [...map.values()].sort((a, b) => b.quantity - a.quantity).slice(0, limit || 5);
    }
    function ordersByHour(orders) {
        const hours = Array(24).fill(0);
        orders.forEach((order) => { if (order.status !== 'cancelado') hours[new Date(order.createdAt).getHours()] += 1; });
        return hours;
    }
    function relative(ms) {
        const diff = Math.max(0, Date.now() - ms);
        const min = Math.floor(diff / 6e4);
        if (min < 1) return 'agora';
        if (min < 60) return `há ${min} min`;
        const h = Math.floor(min / 60);
        if (h < 24) return `há ${h} h`;
        const d = Math.floor(h / 24);
        return d === 1 ? 'ontem' : `há ${d} dias`;
    }
    const money = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const stars = (avg) => '★'.repeat(Math.round(avg)) + '☆'.repeat(5 - Math.round(avg));

    window.JDEStore = {
        STATUS, STATUS_FLOW, RESTAURANTS, DEFAULT_PRODUCTS, DAY,
        subscribe, products, saveProducts, productImage,
        allOrders, ordersFor, addOrders, setOrderStatus, nextStatus,
        allReviews, reviewsFor, ratingFor, addReview, hasReview,
        clients, updateClient, partners, updatePartner, registerUser,
        trackVisit, visitsByDay, activity, logActivity,
        salesByDay, topItems, ordersByHour,
        util: { norm, slugify, parseMoney, relative, money, stars, dayStamp }
    };
}());
