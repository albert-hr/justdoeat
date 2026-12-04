/* Painel do restaurante (Sabor da Vila): visão geral, pedidos e relatórios. */
(function () {
    const S = window.JDEStore;
    const U = S.util;
    const UI = window.PanelUI;
    const SLUG = 'sabordavila';
    const DAY = S.DAY;
    const page = document.body.dataset.panel;
    const root = document.getElementById('panel-root');
    const seen = { reviews: null, orders: null };

    const startOfToday = () => U.dayStamp(Date.now());
    const live = (o) => o.status !== 'cancelado';
    const sum = (list) => list.reduce((s, o) => s + o.total, 0);
    const pct = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);
    const deltaHtml = (value, suffix) => value === null ? '' : `<span class="delta ${value >= 0 ? 'up' : 'down'}">${value >= 0 ? '+' : ''}${value}%</span>${suffix || ''}`;
    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const dayLabel = (ms) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

    function categoryOf(name) {
        const p = S.products().find((x) => U.norm(x.name) === U.norm(name));
        return p ? p.category : 'Outros';
    }

    function thumb(name, cls) {
        return `<img class="thumb ${cls || ''}" src="${UI.esc(S.productImage(name, SLUG))}" alt="" loading="lazy">`;
    }

    function ratingCard(title) {
        const r = S.ratingFor(SLUG);
        const total = r.count || 1;
        return `<div class="card"><div class="card-head"><h2>${title || 'Avaliação dos clientes'}</h2><span class="live-pill">ao vivo</span></div>
            <div class="rating-box"><div class="rating-big">${r.avg.toFixed(1).replace('.', ',')}${UI.starsHtml(r.avg)}<small>${r.count} avaliações</small></div>
            <div class="dist">${[5, 4, 3, 2, 1].map((n) => `<div class="dist-row"><span>${n}★</span><div class="dist-bar"><span style="width:${(r.dist[n - 1] / total) * 100}%"></span></div><b>${r.dist[n - 1]}</b></div>`).join('')}</div></div></div>`;
    }

    function reviewsHtml(limit) {
        const list = S.reviewsFor(SLUG).slice(0, limit);
        const prev = seen.reviews;
        seen.reviews = new Set(S.reviewsFor(SLUG).map((r) => r.id));
        if (!list.length) return '<div class="empty-state"><strong>Sem avaliações ainda</strong>Quando um cliente avaliar um pedido, ele aparece aqui na hora.</div>';
        return `<div class="reviews">${list.map((r) => {
            const fresh = r.real && (!prev ? Date.now() - r.createdAt < 6e4 : !prev.has(r.id));
            return `<article class="review${fresh ? ' is-new' : ''}"><div class="review-top"><strong>${UI.esc(r.author)}</strong>${UI.starsHtml(r.stars)}${fresh ? '<span class="tag-new">Novo</span>' : ''}<time>${U.relative(r.createdAt)}</time></div><p>${UI.esc(r.text) || '<em>Sem comentário.</em>'}</p></article>`;
        }).join('')}</div>`;
    }

    function rankHtml(items, key) {
        if (!items.length) return '<div class="empty-state"><strong>Sem vendas no período</strong></div>';
        const max = items[0].quantity;
        return `<ol class="rank">${items.map((it, i) => `<li><span class="pos">${i + 1}</span>${thumb(it.name)}<div><span class="name">${UI.esc(it.name)}</span><div class="meter"><span style="width:${(it.quantity / max) * 100}%"></span></div></div><div class="qty">${it.quantity}<small>${U.money(it.revenue)}</small></div></li>`).join('')}</ol>`;
    }

    function itemsLine(order) {
        return order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
    }

    /* ---------- Visão geral ---------- */
    function overview() {
        const orders = S.ordersFor(SLUG);
        const t0 = startOfToday();
        const today = orders.filter((o) => o.createdAt >= t0);
        const nowMs = Date.now();
        const yesterdaySame = orders.filter((o) => o.createdAt >= t0 - DAY && o.createdAt < nowMs - DAY);
        const active = today.filter((o) => ['novo', 'preparando', 'entrega'].includes(o.status));
        const sales = sum(today.filter(live));
        const ticket = today.filter(live).length ? sales / today.filter(live).length : 0;
        const r = S.ratingFor(SLUG);
        const days = S.salesByDay(orders, 7);
        const recent = orders.slice(0, 6);

        root.innerHTML = `
        <div class="panel-head"><div><p class="eyebrow">Sabor da Vila</p><h1>Visão geral</h1></div>
            <div class="head-tools"><span class="live-pill">ao vivo</span><a class="btn btn-ghost" href="sabordavila.html">Ver minha loja</a></div></div>
        <div class="kpi-grid">
            <div class="kpi dark"><span class="kpi-label">Pedidos ativos</span><span class="kpi-value">${active.length}</span><span class="kpi-note">${active.filter((o) => o.status === 'novo').length} aguardando aceite</span></div>
            <div class="kpi"><span class="kpi-label">Vendas de hoje</span><span class="kpi-value">${U.money(sales)}</span><span class="kpi-note">${deltaHtml(pct(sales, sum(yesterdaySame.filter(live))), ' vs. ontem')}</span>${window.JDECharts.spark(days.map((d) => d.total))}</div>
            <div class="kpi"><span class="kpi-label">Ticket médio</span><span class="kpi-value">${U.money(ticket)}</span><span class="kpi-note">${today.filter(live).length} pedidos hoje</span></div>
            <div class="kpi"><span class="kpi-label">Avaliação</span><span class="kpi-value">${r.avg.toFixed(1).replace('.', ',')} ${UI.starsHtml(r.avg)}</span><span class="kpi-note">${r.count} avaliações</span></div>
        </div>
        <div class="grid-2">
            <div class="card"><div class="card-head"><h2>Vendas dos últimos 7 dias</h2><a href="relatorios-restaurante.html">Ver relatórios</a></div><div id="c-week"></div></div>
            ${ratingCard()}
        </div>
        <div class="grid-2">
            <div class="card"><div class="card-head"><h2>Mais vendidos</h2><span class="hint">últimos 7 dias</span></div>${rankHtml(S.topItems(orders.filter((o) => o.createdAt >= t0 - 6 * DAY), 5))}</div>
            <div class="card"><div class="card-head"><h2>Pedidos recentes</h2><a href="pedidos-restaurante.html">Gerenciar</a></div>
                <div class="mini-orders">${recent.map((o) => `<div class="mini-order"><div class="who-line"><strong>${UI.esc(o.customer.name)}</strong><span>${UI.esc(itemsLine(o))}</span></div>${UI.statusChip(o.status)}<span class="amount">${U.money(o.total)}</span></div>`).join('')}</div></div>
        </div>
        <div class="card"><div class="card-head"><h2>Avaliações recentes</h2><span class="hint">atualizam em tempo real</span></div>${reviewsHtml(5)}</div>`;

        window.JDECharts.line(document.getElementById('c-week'), {
            labels: days.map((d) => `${weekdays[new Date(d.day).getDay()]} ${dayLabel(d.day)}`),
            values: days.map((d) => d.total), format: U.money, name: 'Vendas:', label: 'Vendas dos últimos 7 dias', height: 230
        });
    }

    /* ---------- Pedidos ---------- */
    let filter = 'ativos';
    function matchesFilter(o) {
        if (filter === 'ativos') return ['novo', 'preparando', 'entrega'].includes(o.status);
        if (filter === 'todos') return true;
        return o.status === filter;
    }
    function advanceLabel(status) {
        return { novo: 'Aceitar e preparar', preparando: 'Saiu para entrega', entrega: 'Marcar como entregue' }[status];
    }

    function ordersPage() {
        const all = S.ordersFor(SLUG).filter((o) => o.createdAt >= startOfToday() - 2 * DAY);
        const prevIds = seen.orders;
        seen.orders = new Set(all.map((o) => o.id));
        const counts = {
            ativos: all.filter((o) => ['novo', 'preparando', 'entrega'].includes(o.status)).length,
            novo: all.filter((o) => o.status === 'novo').length,
            preparando: all.filter((o) => o.status === 'preparando').length,
            entrega: all.filter((o) => o.status === 'entrega').length,
            entregue: all.filter((o) => o.status === 'entregue').length,
            cancelado: all.filter((o) => o.status === 'cancelado').length,
            todos: all.length
        };
        const tabs = [['ativos', 'Em andamento'], ['novo', 'Novos'], ['preparando', 'Em preparo'], ['entrega', 'Em entrega'], ['entregue', 'Entregues'], ['cancelado', 'Cancelados'], ['todos', 'Todos']];
        const list = all.filter(matchesFilter).slice(0, 40);

        root.innerHTML = `
        <div class="panel-head"><div><p class="eyebrow">Sabor da Vila</p><h1>Pedidos</h1></div><div class="head-tools"><span class="live-pill">ao vivo</span></div></div>
        <div class="tabs" role="group" aria-label="Filtrar pedidos">${tabs.map(([k, l]) => `<button type="button" class="tab" data-filter="${k}" aria-pressed="${filter === k}">${l}<span class="n">${counts[k]}</span></button>`).join('')}</div>
        <div class="ord-list">${list.length ? list.map((o) => orderCard(o, prevIds && !prevIds.has(o.id))).join('') : '<div class="empty-state"><strong>Nenhum pedido aqui</strong>Os novos pedidos aparecem nesta tela assim que o cliente finaliza a compra.</div>'}</div>`;

        root.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.filter; ordersPage(); }));
        root.querySelectorAll('[data-advance]').forEach((b) => b.addEventListener('click', () => {
            const order = all.find((o) => o.id === b.dataset.advance);
            const next = S.nextStatus(order.status);
            S.setOrderStatus(order.id, next, 'Sabor da Vila');
            UI.toast(`Pedido ${order.id}: ${S.STATUS[next].toLowerCase()}. O cliente já vê a atualização.`);
        }));
        root.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', () => {
            const order = all.find((o) => o.id === b.dataset.cancel);
            UI.confirmBox({
                title: `Cancelar pedido ${order.id}?`, lead: 'O cliente é avisado e o pedido sai da fila. Essa ação não pode ser desfeita.',
                confirmLabel: 'Cancelar pedido', danger: true,
                onConfirm: () => { S.setOrderStatus(order.id, 'cancelado', 'Sabor da Vila'); UI.toast(`Pedido ${order.id} cancelado.`, 'info'); }
            });
        }));
    }

    function orderCard(o, fresh) {
        const idx = S.STATUS_FLOW.indexOf(o.status);
        const next = advanceLabel(o.status);
        return `<article class="ord${fresh ? ' is-new' : ''}">
            <div class="ord-top"><div><h3>${UI.esc(o.id)}</h3><p>${UI.esc(o.customer.name)} · ${UI.formatDate(o.createdAt)} · ${U.relative(o.createdAt)}</p></div>${UI.statusChip(o.status)}</div>
            <div class="steps" aria-hidden="true">${S.STATUS_FLOW.map((_, i) => `<i class="${o.status !== 'cancelado' && i <= idx ? 'on' : ''}"></i>`).join('')}</div>
            <ul class="ord-items">${o.items.map((i) => `<li>${thumb(i.name, 'sm')}<span><b>${i.quantity}x</b> ${UI.esc(i.name)}</span></li>`).join('')}</ul>
            <div class="ord-foot"><span class="total">${U.money(o.total)}</span><div class="ord-actions">${next ? `<button type="button" class="btn btn-primary" data-advance="${UI.esc(o.id)}">${next}</button><button type="button" class="btn btn-ghost" data-cancel="${UI.esc(o.id)}">Cancelar</button>` : ''}</div></div></article>`;
    }

    /* ---------- Relatórios ---------- */
    let period = 7;
    function reportsPage() {
        const all = S.ordersFor(SLUG);
        const t0 = startOfToday();
        const from = t0 - (period - 1) * DAY;
        const cur = all.filter((o) => o.createdAt >= from);
        const prev = all.filter((o) => o.createdAt >= from - period * DAY && o.createdAt < from);
        const curLive = cur.filter(live);
        const prevLive = prev.filter(live);
        const revenue = sum(curLive);
        const ticket = curLive.length ? revenue / curLive.length : 0;
        const cancelRate = cur.length ? Math.round(((cur.length - curLive.length) / cur.length) * 100) : 0;
        const days = S.salesByDay(all, period);
        const top = S.topItems(cur, 6);
        const cats = new Map();
        curLive.forEach((o) => o.items.forEach((i) => cats.set(categoryOf(i.name), (cats.get(categoryOf(i.name)) || 0) + i.price * i.quantity)));
        const catSlices = [...cats.entries()].sort((a, b) => b[1] - a[1]).map(([label, value], i) => ({ label, value, display: U.money(value), color: window.JDECharts.COLORS[i % 5] }));
        const byWeekday = Array(7).fill(0);
        curLive.forEach((o) => { byWeekday[new Date(o.createdAt).getDay()] += o.total; });
        const r = S.ratingFor(SLUG);
        const revs = S.reviewsFor(SLUG).filter((x) => x.createdAt >= from);
        const periodAvg = revs.length ? revs.reduce((s, x) => s + x.stars, 0) / revs.length : 0;

        root.innerHTML = `
        <div class="panel-head"><div><p class="eyebrow">Sabor da Vila</p><h1>Relatórios</h1></div>
            <div class="head-tools"><div class="tabs" role="group" aria-label="Período">${[7, 30].map((n) => `<button type="button" class="tab" data-period="${n}" aria-pressed="${period === n}">${n} dias</button>`).join('')}</div><button type="button" class="btn btn-ghost" data-export>Exportar CSV</button></div></div>
        <div class="kpi-grid">
            <div class="kpi dark"><span class="kpi-label">Receita</span><span class="kpi-value">${U.money(revenue)}</span><span class="kpi-note">${deltaHtml(pct(revenue, sum(prevLive)), ' vs. período anterior')}</span></div>
            <div class="kpi"><span class="kpi-label">Pedidos</span><span class="kpi-value">${curLive.length}</span><span class="kpi-note">${deltaHtml(pct(curLive.length, prevLive.length), ' vs. anterior')}</span></div>
            <div class="kpi"><span class="kpi-label">Ticket médio</span><span class="kpi-value">${U.money(ticket)}</span><span class="kpi-note">${deltaHtml(pct(ticket, prevLive.length ? sum(prevLive) / prevLive.length : 0), ' vs. anterior')}</span></div>
            <div class="kpi"><span class="kpi-label">Cancelamentos</span><span class="kpi-value">${cancelRate}%</span><span class="kpi-note">${cur.length - curLive.length} de ${cur.length} pedidos</span></div>
        </div>
        <div class="card"><div class="card-head"><h2>Receita por dia</h2><span class="hint">passe o mouse para ver o valor</span></div><div id="c-rev"></div></div>
        <div class="grid-2">
            <div class="card"><div class="card-head"><h2>Produtos mais vendidos</h2><span class="hint">por quantidade</span></div>${rankHtml(top)}</div>
            <div class="card"><div class="card-head"><h2>Receita por categoria</h2></div><div id="c-cat"></div></div>
        </div>
        <div class="grid-2 even">
            <div class="card"><div class="card-head"><h2>Receita por dia da semana</h2></div><div id="c-wd"></div></div>
            <div class="card"><div class="card-head"><h2>Horários de pico</h2><span class="hint">pedidos por hora</span></div><div id="c-hours"></div></div>
        </div>
        <div class="grid-2">
            ${ratingCard('Avaliações no período')}
            <div class="card"><div class="card-head"><h2>Últimos comentários</h2><span class="hint">${revs.length ? `média ${periodAvg.toFixed(1).replace('.', ',')} no período` : ''}</span></div>${reviewsHtml(4)}</div>
        </div>`;

        window.JDECharts.line(document.getElementById('c-rev'), { labels: days.map((d) => dayLabel(d.day)), values: days.map((d) => d.total), format: U.money, name: 'Receita:', label: 'Receita por dia', height: 250 });
        window.JDECharts.donut(document.getElementById('c-cat'), { slices: catSlices.length ? catSlices : [{ label: 'Sem vendas', value: 1, color: '#e8dfd2', display: '' }], center: U.money(revenue).replace(',00', ''), sub: 'no período', label: 'Receita por categoria' });
        window.JDECharts.bars(document.getElementById('c-wd'), { data: weekdays.map((l, i) => ({ label: l, value: byWeekday[i], title: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][i] })), format: U.money });
        window.JDECharts.hours(document.getElementById('c-hours'), S.ordersByHour(cur));

        root.querySelectorAll('[data-period]').forEach((b) => b.addEventListener('click', () => { period = Number(b.dataset.period); reportsPage(); }));
        root.querySelector('[data-export]').addEventListener('click', () => {
            UI.csv(`vendas-sabor-da-vila-${period}d.csv`, [['Pedido', 'Data', 'Cliente', 'Itens', 'Status', 'Total']].concat(cur.map((o) => [o.id, new Date(o.createdAt).toLocaleString('pt-BR'), o.customer.name, itemsLine(o), S.STATUS[o.status], o.total.toFixed(2).replace('.', ',')])));
            UI.toast(`Exportei ${cur.length} pedidos em CSV.`);
        });
    }

    /* ---------- Montagem ---------- */
    const render = { overview, orders: ordersPage, reports: reportsPage }[page];
    function paint() {
        UI.renderNav(document.getElementById('panel-side'), 'restaurante', { mark: 'S', name: 'Sabor da Vila', role: 'Painel do restaurante' });
        render();
    }
    paint();
    let timer = null;
    S.subscribe(() => { clearTimeout(timer); timer = setTimeout(paint, 80); });
    window.setInterval(() => { if (!document.hidden && !document.querySelector('.overlay')) paint(); }, 30000);
}());
