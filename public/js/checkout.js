const CHECKOUT_ADDRESS_KEY = 'justdoeat.checkout.address';
const CHECKOUT_PAYMENT_KEY = 'justdoeat.checkout.payment';

function redirectIfCartEmpty() {
    if (!window.JustDoEat.readCart().length) {
        window.JustDoEatUI.showToast('Seu carrinho esta vazio.', 'error');
        window.setTimeout(() => {
            window.location.href = 'carrinhodecompras.html';
        }, 700);
        return true;
    }
    return false;
}

async function publishToPlatform(id, cart, payment) {
    const store = window.JDEStore;
    if (!store) return;
    let customer = { name: 'Cliente', email: 'visitante@email.com' };
    try {
        const response = await fetch('/api/me', { cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' } });
        if (response.ok) {
            const { user } = await response.json();
            customer = { name: user.nome, email: user.email };
        }
    } catch (error) {
        // segue com o cliente padrão
    }

    const knownSlugs = store.RESTAURANTS.map((r) => r.slug);
    const groups = new Map();
    cart.forEach((item) => {
        const slug = item.restaurantSlug || store.util.slugify(item.restaurant || '').replace(/-/g, '');
        const key = knownSlugs.includes(slug) ? slug : 'sabordavila';
        groups.set(key, (groups.get(key) || []).concat({ id: item.id, name: item.name, price: item.price, quantity: item.quantity }));
    });

    const created = [...groups.entries()].map(([slug, items], index) => ({
        id: groups.size > 1 ? `${id}-${index + 1}` : id,
        restaurant: slug,
        restaurantName: store.RESTAURANTS.find((r) => r.slug === slug).name,
        customer,
        items,
        total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
        status: 'novo',
        createdAt: Date.now(),
        payment
    }));
    store.addOrders(created);
}

document.addEventListener('DOMContentLoaded', () => {
    const addressForm = document.querySelector('[data-checkout-address]');
    const paymentForm = document.querySelector('[data-checkout-payment]');
    const successBox = document.querySelector('[data-checkout-success]');

    if (addressForm) {
        redirectIfCartEmpty();
        addressForm.addEventListener('submit', (event) => {
            event.preventDefault();
            if (!addressForm.reportValidity()) return;
            localStorage.setItem(CHECKOUT_ADDRESS_KEY, JSON.stringify(Object.fromEntries(new FormData(addressForm))));
            window.location.href = 'checkout-pagamento.html';
        });
    }

    if (paymentForm) {
        redirectIfCartEmpty();
        paymentForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const payment = new FormData(paymentForm).get('pagamento');
            localStorage.setItem(CHECKOUT_PAYMENT_KEY, JSON.stringify({ payment }));

            const cart = window.JustDoEat.readCart();
            const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
            const orders = window.JustDoEat.readOrders();
            const id = `JDE-${Date.now()}`;
            orders.unshift({
                id,
                createdAt: new Date().toLocaleString('pt-BR'),
                status: 'Pedido confirmado',
                total,
                items: cart
            });
            window.JustDoEat.writeOrders(orders);
            await publishToPlatform(id, cart, payment);
            window.JustDoEat.clearCart();
            window.location.href = 'checkout-sucesso.html';
        });
    }

    if (successBox) {
        const order = window.JustDoEat.readOrders()[0];
        if (order) {
            successBox.querySelector('[data-order-id]').textContent = order.id;
            successBox.querySelector('[data-order-total]').textContent = window.JustDoEat.formatCurrency(order.total);
        }
    }
});
