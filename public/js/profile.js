document.addEventListener('DOMContentLoaded', async () => {
    const S = window.JDEStore;
    const UI = window.PanelUI;
    const $ = (selector) => document.querySelector(selector);
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const money = (value) => window.JustDoEat.formatCurrency(value);
    let me = { nome: 'Cliente', email: '' };
    let visible = 6;

    try {
        const response = await fetch('/api/me', { cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' } });
        if (response.ok) {
            const { user } = await response.json();
            me = user;
            const nome = user?.nome || 'Cliente';
            $('[data-profile-name]').textContent = nome.split(' ')[0];
            $('[data-profile-initial]').textContent = nome.trim().charAt(0).toUpperCase() || 'C';
            $('[data-profile-email]').textContent = user?.email || '';
            $('[data-profile-phone]').textContent = user?.telefone || '';
        }
    } catch (error) {
        // mantém os valores padrão
    }

    const mine = () => S.allOrders().filter((order) => S.util.norm(order.customer.email) === S.util.norm(me.email));

    function steps(order) {
        const idx = S.STATUS_FLOW.indexOf(order.status);
        return `<div class="steps" aria-hidden="true">${S.STATUS_FLOW.map((_, i) => `<i class="${order.status !== 'cancelado' && i <= idx ? 'on' : ''}"></i>`).join('')}</div>`;
    }

    function openReview(order) {
        let stars = 5;
        const sheet = UI.openSheet({
            title: `Avaliar ${order.restaurantName}`,
            lead: `Pedido ${esc(order.id)}. Sua nota aparece na hora no painel do restaurante.`,
            body: `<div class="rate-input" role="radiogroup" aria-label="Nota">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="rate-star on" data-star="${n}" role="radio" aria-checked="${n === 5}" aria-label="${n} estrela${n > 1 ? 's' : ''}">★</button>`).join('')}</div>
                   <div class="form-group"><label for="r-text">Comentário (opcional)</label><textarea id="r-text" rows="3" maxlength="240" placeholder="Como foi o pedido?"></textarea></div>`,
            actions: [
                { label: 'Agora não' },
                {
                    label: 'Enviar avaliação', kind: 'btn-primary', run: (el) => {
                        S.addReview({
                            restaurant: order.restaurant, orderId: order.id,
                            author: `${(me.nome || 'Cliente').split(' ')[0]} ${((me.nome || '').split(' ').slice(-1)[0] || '').charAt(0)}.`.trim(),
                            stars, text: el.querySelector('#r-text').value.trim()
                        });
                        UI.toast(`Obrigado! Você deu ${stars} estrela${stars > 1 ? 's' : ''} para ${order.restaurantName}.`);
                    }
                }
            ]
        });
        const buttons = sheet.querySelectorAll('[data-star]');
        const paint = (n) => buttons.forEach((b) => { b.classList.toggle('on', Number(b.dataset.star) <= n); b.setAttribute('aria-checked', String(Number(b.dataset.star) === n)); });
        buttons.forEach((b) => {
            b.addEventListener('click', () => { stars = Number(b.dataset.star); paint(stars); });
            b.addEventListener('mouseenter', () => paint(Number(b.dataset.star)));
            b.addEventListener('mouseleave', () => paint(stars));
        });
    }

    function render() {
        const orders = mine();
        const done = orders.filter((order) => order.status !== 'cancelado');
        $('[data-stat-orders]').textContent = orders.length;
        $('[data-stat-total]').textContent = money(done.reduce((sum, order) => sum + order.total, 0));

        const list = $('[data-profile-orders]');
        const empty = $('[data-profile-empty]');
        empty.hidden = orders.length > 0;
        if (!orders.length) { list.innerHTML = ''; return; }

        const shown = orders.slice(0, visible);
        list.innerHTML = shown.map((order) => {
            const reviewed = S.hasReview(order.id) || order.seed;
            const canReview = order.status === 'entregue' && !reviewed;
            return `<article class="order-card">
                <header>
                    <div><h3>${esc(order.restaurantName)}</h3><time>${esc(order.id)} · ${UI.formatDate(order.createdAt)}</time></div>
                    ${UI.statusChip(order.status)}
                </header>
                ${steps(order)}
                <ul class="order-items-thumbs">${order.items.map((item) => `<li><img class="thumb sm" src="${esc(S.productImage(item.name, order.restaurant))}" alt="" loading="lazy"><span>${esc(item.quantity)}x ${esc(item.name)}</span></li>`).join('')}</ul>
                <footer><span>Total</span><strong>${money(order.total)}</strong></footer>
                ${canReview ? `<button type="button" class="btn btn-primary order-rate" data-review="${esc(order.id)}">Avaliar pedido</button>` : ''}
            </article>`;
        }).join('') + (orders.length > visible ? `<button type="button" class="btn btn-ghost" data-more>Mostrar mais pedidos (${orders.length - visible})</button>` : '');

        list.querySelectorAll('[data-review]').forEach((button) => button.addEventListener('click', () => openReview(orders.find((order) => order.id === button.dataset.review))));
        list.querySelector('[data-more]')?.addEventListener('click', () => { visible += 6; render(); });
    }

    render();
    S.subscribe(render);
});
