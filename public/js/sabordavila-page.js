/* Loja do Sabor da Vila: o cardápio vem do gerenciador do restaurante, ao vivo. */
(function () {
    const S = window.JDEStore;
    const root = document.getElementById('menu-root');
    if (!S || !root) return;
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function render() {
        const active = S.products().filter((p) => p.active !== false);
        if (!active.length) {
            root.innerHTML = '<p class="empty-message">O restaurante ainda não publicou itens no cardápio.</p>';
            return;
        }
        const groups = new Map();
        active.forEach((p) => groups.set(p.category || 'Outros', (groups.get(p.category || 'Outros') || []).concat(p)));
        root.innerHTML = [...groups.entries()].map(([category, items]) => `
            <h3 class="category-title">${esc(category)}</h3>
            <div class="product-list">${items.map((p) => `
                <div class="product-item">
                    <div class="product-image-box"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"></div>
                    <div class="product-details">
                        <div><h4>${esc(p.name)}</h4><p>${esc(p.description)}</p></div>
                        <div class="product-price">${esc(p.price)}</div>
                        <button type="button" class="btn-cart add-cart-button" data-add-cart data-id="${esc(p.id)}">Adicionar ao carrinho</button>
                    </div>
                </div>`).join('')}
            </div>`).join('');
    }

    root.addEventListener('click', (event) => {
        const button = event.target.closest('[data-add-cart]');
        if (!button) return;
        const product = S.products().find((p) => p.id === button.dataset.id);
        if (!product) return;
        window.JustDoEat.addCartItem({
            id: `sabordavila-${product.id}`,
            restaurant: 'Sabor da Vila',
            restaurantSlug: 'sabordavila',
            name: product.name,
            price: window.JustDoEat.parseCurrency(product.price),
            image: product.image
        });
    });

    render();
    S.subscribe(render);
}());
