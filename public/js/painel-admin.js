/* Painel do administrador: visão geral, pedidos, clientes e restaurantes. */
(function () {
    const S = window.JDEStore;
    const U = S.util;
    const UI = window.PanelUI;
    const DAY = S.DAY;
    const ACTOR = 'Administrador';
    const page = document.body.dataset.panel;
    const root = document.getElementById('panel-root');
    const live = (o) => o.status !== 'cancelado';
    const sum = (list) => list.reduce((s, o) => s + o.total, 0);
    const dayLabel = (ms) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    const dateOnly = (ms) => new Date(ms).toLocaleDateString('pt-BR');
    const PER_PAGE = 10;
    const ui = { orders: { q: '', status: '', rest: '', page: 1 }, clients: { q: '', status: '', page: 1 }, partners: { q: '', status: '', page: 1 } };

    function head(eyebrow, title, extra) {
        return `<div class="panel-head"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1></div><div class="head-tools"><span class="live-pill">ao vivo</span>${extra || ''}</div></div>`;
    }
    function pagerHtml(total, current) {
        const pages = Math.max(1, Math.ceil(total / PER_PAGE));
        const from = total ? (current - 1) * PER_PAGE + 1 : 0;
        return `<div class="table-foot"><span>${from}–${Math.min(total, current * PER_PAGE)} de ${total}</span><div class="pager"><button type="button" data-page="${current - 1}" ${current <= 1 ? 'disabled' : ''}>Anterior</button><button type="button" data-page="${current + 1}" ${current >= pages ? 'disabled' : ''}>Próxima</button></div></div>`;
    }
    function bindToolbar(key, render) {
        const st = ui[key];
        const q = root.querySelector('[data-q]');
        q.addEventListener('input', () => {
            st.q = q.value; st.page = 1;
            const pos = q.selectionStart;
            render();
            const again = root.querySelector('[data-q]');
            again.focus(); again.setSelectionRange(pos, pos);
        });
        root.querySelectorAll('[data-sel]').forEach((sel) => sel.addEventListener('change', () => { st[sel.dataset.sel] = sel.value; st.page = 1; render(); }));
        root.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => { st.page = Number(b.dataset.page); render(); }));
    }
    const sel = (name, value, options) => `<select class="select" data-sel="${name}" aria-label="Filtrar">${options.map(([v, l]) => `<option value="${v}"${value === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;

    /* ---------- Visão geral ---------- */
    function overview() {
        const orders = S.allOrders();
        const t0 = U.dayStamp(Date.now());
        const clients = S.clients();
        const partners = S.partners();
        const last30 = orders.filter((o) => o.createdAt >= t0 - 29 * DAY && live(o));
        const today = orders.filter((o) => o.createdAt >= t0);
        const visits = S.visitsByDay(30);
        const totalViews = visits.reduce((s, v) => s + v.views, 0);
        const totalVisitors = visits.reduce((s, v) => s + v.visitors, 0);
        const newWeek = clients.filter((c) => c.createdAt >= Date.now() - 7 * DAY).length;
        const pending = partners.filter((p) => p.status === 'Pendente');
        const approved = partners.filter((p) => p.status === 'Aprovado').length;

        const weeks = [];
        for (let w = 7; w >= 0; w -= 1) {
            const end = Date.now() - w * 7 * DAY, start = end - 7 * DAY;
            const c = clients.filter((x) => x.createdAt >= start && x.createdAt < end).length;
            const p = partners.filter((x) => x.createdAt >= start && x.createdAt < end).length;
            weeks.push({ label: dayLabel(start), value: c, title: `Semana de ${dayLabel(start)}`, extra: p });
        }
        const statusCount = (k) => orders.filter((o) => o.createdAt >= t0 - 6 * DAY && o.status === k).length;
        const ranking = partners.filter((p) => p.slug).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
        const rankMax = ranking[0] ? ranking[0].revenue : 1;
        const act = S.activity().slice(0, 7);

        root.innerHTML = `${head('Administração', 'Visão geral', '<button type="button" class="btn btn-ghost" data-export>Exportar resumo</button>')}
        <div class="kpi-grid">
            <div class="kpi dark"><span class="kpi-label">Receita (30 dias)</span><span class="kpi-value">${U.money(sum(last30)).replace(',00', '')}</span><span class="kpi-note">${last30.length} pedidos concluídos</span></div>
            <div class="kpi"><span class="kpi-label">Pedidos hoje</span><span class="kpi-value">${today.length}</span><span class="kpi-note">${today.filter((o) => ['novo', 'preparando', 'entrega'].includes(o.status)).length} em andamento</span></div>
            <div class="kpi"><span class="kpi-label">Clientes</span><span class="kpi-value">${clients.length}</span><span class="kpi-note"><span class="delta up">+${newWeek}</span> nesta semana</span></div>
            <div class="kpi"><span class="kpi-label">Restaurantes</span><span class="kpi-value">${approved}</span><span class="kpi-note">${pending.length ? `<span class="delta down">${pending.length} pendente${pending.length > 1 ? 's' : ''}</span>` : 'nenhum pendente'}</span></div>
        </div>
        <div class="grid-2">
            <div class="card"><div class="card-head"><h2>Visibilidade do site</h2><span class="hint">${totalViews.toLocaleString('pt-BR')} visualizações · ${totalVisitors.toLocaleString('pt-BR')} visitantes (30 dias)</span></div><div id="c-visits"></div></div>
            <div class="card"><div class="card-head"><h2>Cadastros por semana</h2><span class="hint">novos clientes</span></div><div id="c-signups"></div></div>
        </div>
        <div class="grid-2 even">
            <div class="card"><div class="card-head"><h2>Funil da semana</h2></div><div class="funnel" id="funnel"></div></div>
            <div class="card"><div class="card-head"><h2>Pedidos por status</h2><span class="hint">7 dias</span></div><div id="c-status"></div></div>
        </div>
        <div class="grid-2">
            <div class="card"><div class="card-head"><h2>Top restaurantes</h2><span class="hint">receita</span></div>
                <ol class="rank">${ranking.map((p, i) => `<li><span class="pos">${i + 1}</span><img class="thumb" src="${UI.esc((S.RESTAURANTS.find((r) => r.slug === p.slug) || {}).cover)}" alt="" loading="lazy"><div><span class="name">${UI.esc(p.name)}</span><div class="meter"><span style="width:${(p.revenue / rankMax) * 100}%"></span></div></div><div class="qty">${U.money(p.revenue).replace(',00', '')}<small>${p.orders} pedidos</small></div></li>`).join('')}</ol></div>
            <div class="card"><div class="card-head"><h2>Atividade recente</h2></div><ul class="feed">${act.map((a) => `<li><span class="dot ${a.kind}">${{ pedido: '🧾', avaliacao: '★', restaurante: '🏪', cliente: '👤' }[a.kind] || '•'}</span><div>${UI.esc(a.text)}<time>${UI.esc(a.actor)} · ${U.relative(a.at)}</time></div></li>`).join('')}</ul></div>
        </div>
        <div class="card"><div class="card-head"><h2>Aguardando aprovação</h2><a href="admin-restaurantes.html">Ver todos</a></div>
                ${pending.length ? `<div class="mini-orders">${pending.map((p) => `<div class="mini-order"><div class="who-line"><strong>${UI.esc(p.name)}</strong><span>${UI.esc(p.category)} · enviado ${U.relative(p.createdAt)}</span></div><button type="button" class="btn btn-primary" data-approve="${p.id}">Aprovar</button><button type="button" class="btn btn-ghost" data-open="${p.id}">Ver</button></div>`).join('')}</div>` : '<div class="empty-state"><strong>Tudo em dia</strong>Nenhum restaurante aguardando análise.</div>'}</div>
`;

        window.JDECharts.line(document.getElementById('c-visits'), {
            labels: visits.map((v) => dayLabel(v.day)), values: visits.map((v) => v.views), format: (n) => `${n}`, name: 'Visualizações:', height: 230, label: 'Visitas ao site',
            second: { values: visits.map((v) => v.visitors), color: '#17130f', name: 'Visitantes' }
        });
        window.JDECharts.bars(document.getElementById('c-signups'), { data: weeks.map((w) => ({ ...w, title: `${w.title} · ${w.extra} restaurante(s)` })), format: (n) => `${n} clientes`, color: '#1e7a46' });
        const week = visits.slice(-7).reduce((s, v) => s + v.visitors, 0);
        const signups = clients.filter((c) => c.createdAt >= Date.now() - 7 * DAY).length;
        const ordersWeek = orders.filter((o) => o.createdAt >= t0 - 6 * DAY && live(o)).length;
        const steps = [['Visitantes', week], ['Cadastros', signups], ['Pedidos', ordersWeek]];
        document.getElementById('funnel').innerHTML = steps.map(([l, v], i) => `<div class="funnel-row"><span>${l}</span><div class="meter"><span style="width:${Math.max(3, (v / Math.max(steps[0][1], v)) * 100)}%;${i === 2 ? 'background:var(--ok)' : i === 1 ? 'background:var(--gold)' : ''}"></span></div><b>${v.toLocaleString('pt-BR')}</b></div>`).join('') +
            `<p class="hint" style="margin:6px 0 0;font-size:.8rem;color:var(--ink-mute)">${(signups / Math.max(week, 1) * 100).toFixed(1).replace('.', ',')}% dos visitantes se cadastram.</p>`;
        const slices = [['entregue', '#1e7a46'], ['entrega', '#6a35b3'], ['preparando', '#2c4bb8'], ['novo', '#e9a91f'], ['cancelado', '#dc2a1f']].map(([k, c]) => ({ label: S.STATUS[k], value: statusCount(k), color: c }));
        window.JDECharts.donut(document.getElementById('c-status'), { slices, center: String(slices.reduce((s, x) => s + x.value, 0)), sub: 'pedidos' });

        root.querySelectorAll('[data-approve]').forEach((b) => b.addEventListener('click', () => approvePartner(b.dataset.approve)));
        root.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => partnerDrawer(b.dataset.open)));
        root.querySelector('[data-export]').addEventListener('click', () => {
            UI.csv('resumo-justdoeat.csv', [['Indicador', 'Valor'], ['Receita 30 dias', sum(last30).toFixed(2).replace('.', ',')], ['Pedidos 30 dias', last30.length], ['Clientes', clients.length], ['Restaurantes aprovados', approved], ['Visualizações 30 dias', totalViews], ['Visitantes 30 dias', totalVisitors]]);
            UI.toast('Resumo exportado em CSV.');
        });
    }

    /* ---------- Pedidos ---------- */
    function ordersPage() {
        const st = ui.orders;
        const all = S.allOrders();
        const q = U.norm(st.q);
        const rows = all.filter((o) => (!st.status || o.status === st.status) && (!st.rest || o.restaurant === st.rest) && (!q || U.norm(`${o.id} ${o.customer.name} ${o.restaurantName}`).includes(q)));
        const visible = rows.slice((st.page - 1) * PER_PAGE, st.page * PER_PAGE);
        const t0 = U.dayStamp(Date.now());
        const todayOrders = all.filter((o) => o.createdAt >= t0);

        root.innerHTML = `${head('Administração', 'Pedidos')}
        <div class="kpi-grid">
            <div class="kpi"><span class="kpi-label">Hoje</span><span class="kpi-value">${todayOrders.length}</span><span class="kpi-note">${U.money(sum(todayOrders.filter(live)))}</span></div>
            <div class="kpi"><span class="kpi-label">Em andamento</span><span class="kpi-value">${todayOrders.filter((o) => ['novo', 'preparando', 'entrega'].includes(o.status)).length}</span><span class="kpi-note">agora na plataforma</span></div>
            <div class="kpi"><span class="kpi-label">Entregues hoje</span><span class="kpi-value">${todayOrders.filter((o) => o.status === 'entregue').length}</span><span class="kpi-note">concluídos</span></div>
            <div class="kpi"><span class="kpi-label">Cancelados hoje</span><span class="kpi-value">${todayOrders.filter((o) => o.status === 'cancelado').length}</span><span class="kpi-note">requerem atenção</span></div>
        </div>
        <div class="toolbar"><input class="field-search" type="search" data-q placeholder="Buscar por pedido, cliente ou restaurante" value="${UI.esc(st.q)}" aria-label="Buscar pedidos">
            ${sel('status', st.status, [['', 'Todos os status'], ...S.STATUS_FLOW.concat('cancelado').map((k) => [k, S.STATUS[k]])])}
            ${sel('rest', st.rest, [['', 'Todos os restaurantes'], ...S.RESTAURANTS.map((r) => [r.slug, r.name])])}</div>
        <div class="dt-wrap"><table class="dt"><thead><tr><th>Pedido</th><th>Cliente</th><th>Restaurante</th><th>Total</th><th>Status</th><th>Quando</th><th class="actions"><span class="sr-only">Ações</span></th></tr></thead><tbody>
            ${visible.length ? visible.map((o) => `<tr data-id="${UI.esc(o.id)}"><td><strong>${UI.esc(o.id)}</strong><span class="sub">${o.items.reduce((s, i) => s + i.quantity, 0)} itens</span></td><td>${UI.esc(o.customer.name)}</td><td>${UI.esc(o.restaurantName)}</td><td class="num">${U.money(o.total)}</td><td>${UI.statusChip(o.status)}</td><td>${U.relative(o.createdAt)}<span class="sub">${UI.formatDate(o.createdAt)}</span></td><td class="actions">${UI.menuButton('Ações do pedido ' + o.id)}</td></tr>`).join('') : '<tr><td colspan="7"><div class="empty-state" style="border:0"><strong>Nenhum pedido encontrado</strong>Ajuste a busca ou os filtros.</div></td></tr>'}
        </tbody></table>${pagerHtml(rows.length, st.page)}</div>`;

        bindToolbar('orders', ordersPage);
        root.querySelectorAll('tbody tr[data-id] .menu-btn').forEach((btn) => btn.addEventListener('click', (event) => {
            event.stopPropagation();
            const order = all.find((o) => o.id === btn.closest('tr').dataset.id);
            UI.actionMenu(btn, orderActions(order));
        }));
        root.querySelectorAll('tbody tr[data-id]').forEach((tr) => tr.addEventListener('dblclick', () => orderDrawer(all.find((o) => o.id === tr.dataset.id))));
    }

    function orderActions(o) {
        const items = [{ label: 'Ver detalhes', icon: 'eye', run: () => orderDrawer(o) }, '-', { title: 'Alterar status' }];
        [['novo', 'Novo', 'orders'], ['preparando', 'Em preparo', 'pot'], ['entrega', 'Saiu para entrega', 'truck'], ['entregue', 'Entregue', 'check']].forEach(([k, label, ic]) => {
            if (o.status !== k && o.status !== 'cancelado') items.push({ label: `Marcar como ${label.toLowerCase()}`, icon: ic, run: () => { S.setOrderStatus(o.id, k, ACTOR, 'alterado pelo admin'); UI.toast(`Pedido ${o.id} agora está "${S.STATUS[k]}". Cliente e restaurante já veem a mudança.`); } });
        });
        items.push('-', { label: 'Enviar mensagem ao cliente', icon: 'mail', run: () => messageCustomer(o) });
        if (o.status === 'entregue') items.push({ label: 'Reembolsar pedido', icon: 'refund', danger: true, run: () => refund(o) });
        if (!['cancelado', 'entregue'].includes(o.status)) items.push({ label: 'Cancelar pedido', icon: 'x', danger: true, run: () => cancel(o) });
        return items;
    }
    const reasonSelect = (opts) => `<div class="form-group"><label for="reason">Motivo</label><select id="reason">${opts.map((r) => `<option>${r}</option>`).join('')}</select></div>`;
    function cancel(o) {
        UI.confirmBox({
            title: `Cancelar pedido ${o.id}?`, lead: `${UI.esc(o.customer.name)} e ${UI.esc(o.restaurantName)} serão avisados.`, extra: reasonSelect(['Restaurante sem estoque', 'Cliente solicitou', 'Endereço fora da área', 'Suspeita de fraude', 'Outro']),
            confirmLabel: 'Cancelar pedido', danger: true,
            onConfirm: (el) => { const reason = el.querySelector('#reason').value; S.setOrderStatus(o.id, 'cancelado', ACTOR, reason); UI.toast(`Pedido ${o.id} cancelado: ${reason.toLowerCase()}.`, 'info'); }
        });
    }
    function refund(o) {
        UI.confirmBox({
            title: `Reembolsar ${U.money(o.total)}?`, lead: `O valor volta para ${UI.esc(o.customer.name)} e o pedido passa a constar como cancelado.`, extra: reasonSelect(['Pedido incorreto', 'Produto com problema', 'Atraso excessivo', 'Outro']),
            confirmLabel: 'Reembolsar', danger: true,
            onConfirm: (el) => { const reason = el.querySelector('#reason').value; S.setOrderStatus(o.id, 'cancelado', ACTOR, `reembolso: ${reason}`); UI.toast(`Reembolso de ${U.money(o.total)} registrado para ${o.customer.name}.`); }
        });
    }
    function messageCustomer(o) {
        UI.openSheet({
            title: 'Mensagem ao cliente', lead: `Para ${UI.esc(o.customer.name)} (${UI.esc(o.customer.email)}) sobre o pedido ${UI.esc(o.id)}.`,
            body: '<div class="form-group"><label for="msg">Mensagem</label><textarea id="msg" rows="4">Olá! Estamos acompanhando seu pedido e ele segue em andamento.</textarea></div>',
            actions: [{ label: 'Cancelar' }, { label: 'Enviar', kind: 'btn-primary', run: () => { S.logActivity(ACTOR, `Mensagem enviada a ${o.customer.name} (${o.id})`, 'pedido'); UI.toast(`Mensagem enviada para ${o.customer.email}.`); } }]
        });
    }
    function orderDrawer(o) {
        const log = (o.log || []);
        UI.openSheet({
            side: true, title: `Pedido ${o.id}`, lead: `${UI.statusChip(o.status)} · ${UI.formatDate(o.createdAt)}`,
            body: `<dl class="kv"><div><dt>Cliente</dt><dd>${UI.esc(o.customer.name)}</dd></div><div><dt>E-mail</dt><dd>${UI.esc(o.customer.email)}</dd></div><div><dt>Restaurante</dt><dd>${UI.esc(o.restaurantName)}</dd></div><div><dt>Total</dt><dd>${U.money(o.total)}</dd></div></dl>
            <ul class="ord-items" style="display:grid;gap:8px">${o.items.map((i) => `<li style="justify-content:space-between"><span style="display:flex;align-items:center;gap:10px"><img class="thumb sm" src="${UI.esc(S.productImage(i.name, o.restaurant))}" alt=""><span><b>${i.quantity}x</b> ${UI.esc(i.name)}</span></span><span>${U.money(i.price * i.quantity)}</span></li>`).join('')}</ul>
            <h3 style="margin:22px 0 0;font-size:1rem">Histórico</h3><ul class="timeline"><li>Pedido criado<time>${UI.formatDate(o.createdAt)}</time></li>${log.map((l) => `<li>${S.STATUS[l.status]}${l.note ? ` — ${UI.esc(l.note)}` : ''}<time>${UI.formatDate(l.at)} · ${UI.esc(l.actor)}</time></li>`).join('')}</ul>`,
            actions: [{ label: 'Fechar' }]
        });
    }

    /* ---------- Clientes ---------- */
    function clientsPage() {
        const st = ui.clients;
        const all = S.clients();
        const q = U.norm(st.q);
        const rows = all.filter((c) => (!st.status || c.status === st.status) && (!q || U.norm(`${c.name} ${c.email}`).includes(q)));
        const visible = rows.slice((st.page - 1) * PER_PAGE, st.page * PER_PAGE);
        root.innerHTML = `${head('Administração', 'Clientes')}
        <div class="kpi-grid">
            <div class="kpi"><span class="kpi-label">Total</span><span class="kpi-value">${all.length}</span><span class="kpi-note">contas de clientes</span></div>
            <div class="kpi"><span class="kpi-label">Novos (7 dias)</span><span class="kpi-value">${all.filter((c) => c.createdAt >= Date.now() - 7 * DAY).length}</span><span class="kpi-note">cadastros recentes</span></div>
            <div class="kpi"><span class="kpi-label">Ativos</span><span class="kpi-value">${all.filter((c) => c.status === 'Ativo').length}</span><span class="kpi-note">${all.filter((c) => c.status === 'Pendente').length} pendentes</span></div>
            <div class="kpi"><span class="kpi-label">Bloqueados</span><span class="kpi-value">${all.filter((c) => c.status === 'Bloqueado').length}</span><span class="kpi-note">acesso suspenso</span></div>
        </div>
        <div class="toolbar"><input class="field-search" type="search" data-q placeholder="Buscar por nome ou e-mail" value="${UI.esc(st.q)}" aria-label="Buscar clientes">
            ${sel('status', st.status, [['', 'Todos os status'], ['Ativo', 'Ativos'], ['Pendente', 'Pendentes'], ['Bloqueado', 'Bloqueados']])}</div>
        <div class="dt-wrap"><table class="dt"><thead><tr><th>Cliente</th><th>Telefone</th><th>Cadastro</th><th>Pedidos</th><th>Status</th><th class="actions"><span class="sr-only">Ações</span></th></tr></thead><tbody>
        ${visible.length ? visible.map((c) => `<tr data-id="${c.id}"><td><div class="cell-person"><span class="avatar">${UI.initials(c.name)}</span><div><strong>${UI.esc(c.name)}</strong><span class="sub">${UI.esc(c.email)}</span></div></div></td><td>${UI.esc(c.phone || '—')}</td><td>${dateOnly(c.createdAt)}</td><td class="num">${c.orders}</td><td>${UI.statusChip(c.status)}</td><td class="actions">${UI.menuButton('Ações de ' + c.name)}</td></tr>`).join('') : '<tr><td colspan="6"><div class="empty-state" style="border:0"><strong>Nenhum cliente encontrado</strong></div></td></tr>'}
        </tbody></table>${pagerHtml(rows.length, st.page)}</div>`;
        bindToolbar('clients', clientsPage);
        root.querySelectorAll('tbody tr[data-id] .menu-btn').forEach((btn) => btn.addEventListener('click', (event) => {
            event.stopPropagation();
            UI.actionMenu(btn, clientActions(all.find((c) => c.id === btn.closest('tr').dataset.id)));
        }));
    }

    function clientActions(c) {
        const blocked = c.status === 'Bloqueado';
        return [
            { label: 'Ver perfil', icon: 'eye', run: () => clientDrawer(c) },
            { label: 'Editar dados', icon: 'edit', run: () => editClient(c) },
            '-',
            c.status === 'Pendente' ? { label: 'Aprovar cadastro', icon: 'check', run: () => { S.updateClient(c.id, { status: 'Ativo' }, ACTOR, `Cadastro de ${c.name} aprovado`); UI.toast(`${c.name} agora está ativo.`); } } : null,
            { label: 'Redefinir senha', icon: 'mail', run: () => { S.logActivity(ACTOR, `Redefinição de senha enviada a ${c.name}`, 'cliente'); UI.toast(`Link de redefinição enviado para ${c.email}.`); } },
            { label: blocked ? 'Desbloquear' : 'Bloquear acesso', icon: blocked ? 'unlock' : 'lock', run: () => blocked ? unblockClient(c) : blockClient(c) },
            '-',
            { label: 'Excluir conta', icon: 'trash', danger: true, run: () => deleteClient(c) }
        ].filter(Boolean);
    }
    function blockClient(c) {
        UI.confirmBox({
            title: `Bloquear ${c.name}?`, lead: 'A pessoa não consegue entrar nem fazer pedidos até você desbloquear.', extra: reasonSelect(['Suspeita de fraude', 'Violação dos termos', 'Solicitação do próprio cliente', 'Outro']),
            confirmLabel: 'Bloquear', danger: true,
            onConfirm: (el) => { const reason = el.querySelector('#reason').value; S.updateClient(c.id, { status: 'Bloqueado', blockReason: reason }, ACTOR, `${c.name} bloqueado (${reason.toLowerCase()})`); UI.toast(`${c.name} bloqueado: ${reason.toLowerCase()}.`, 'info'); }
        });
    }
    function unblockClient(c) {
        S.updateClient(c.id, { status: 'Ativo', blockReason: '' }, ACTOR, `${c.name} desbloqueado`);
        UI.toast(`${c.name} desbloqueado e com acesso liberado.`);
    }
    function deleteClient(c) {
        UI.confirmBox({
            title: `Excluir a conta de ${c.name}?`, lead: 'Os dados pessoais são removidos. Os pedidos continuam no histórico, sem identificação.', confirmLabel: 'Excluir conta', danger: true,
            onConfirm: () => { S.updateClient(c.id, { deleted: true }, ACTOR, `Conta de ${c.name} excluída`); UI.toast(`Conta de ${c.name} excluída.`, 'info'); }
        });
    }
    function editClient(c) {
        UI.openSheet({
            title: 'Editar cliente', lead: 'As alterações valem imediatamente.',
            body: `<div class="form-group"><label for="e-name">Nome</label><input id="e-name" value="${UI.esc(c.name)}"></div><div class="form-group"><label for="e-mail">E-mail</label><input id="e-mail" type="email" value="${UI.esc(c.email)}"></div><div class="form-group"><label for="e-phone">Telefone</label><input id="e-phone" value="${UI.esc(c.phone || '')}"></div>`,
            actions: [{ label: 'Cancelar' }, {
                label: 'Salvar', kind: 'btn-primary', run: (el) => {
                    const name = el.querySelector('#e-name').value.trim(), email = el.querySelector('#e-mail').value.trim();
                    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { UI.toast('Informe nome e um e-mail válido.', 'error'); return false; }
                    S.updateClient(c.id, { name, email, phone: el.querySelector('#e-phone').value.trim() }, ACTOR, `Dados de ${name} atualizados`);
                    UI.toast('Dados do cliente atualizados.');
                }
            }]
        });
    }
    function clientDrawer(c) {
        const orders = S.allOrders().filter((o) => U.norm(o.customer.email) === U.norm(c.email));
        UI.openSheet({
            side: true, title: c.name, lead: `${UI.statusChip(c.status)} · cliente desde ${dateOnly(c.createdAt)}`,
            body: `<dl class="kv"><div><dt>E-mail</dt><dd>${UI.esc(c.email)}</dd></div><div><dt>Telefone</dt><dd>${UI.esc(c.phone || '—')}</dd></div><div><dt>Pedidos</dt><dd>${orders.length}</dd></div><div><dt>Total gasto</dt><dd>${U.money(sum(orders.filter(live)))}</dd></div>${c.blockReason ? `<div><dt>Motivo do bloqueio</dt><dd>${UI.esc(c.blockReason)}</dd></div>` : ''}</dl>
            <h3 style="margin:18px 0 10px;font-size:1rem">Últimos pedidos</h3>${orders.length ? `<div class="mini-orders">${orders.slice(0, 5).map((o) => `<div class="mini-order"><div class="who-line"><strong>${UI.esc(o.restaurantName)}</strong><span>${o.id} · ${U.relative(o.createdAt)}</span></div>${UI.statusChip(o.status)}<span class="amount">${U.money(o.total)}</span></div>`).join('')}</div>` : '<p class="lead">Ainda sem pedidos.</p>'}`,
            actions: [{ label: 'Editar', kind: 'btn-ghost', run: () => { setTimeout(() => editClient(c), 0); } }, { label: 'Fechar', kind: 'btn-primary' }]
        });
    }

    /* ---------- Restaurantes ---------- */
    function partnersPage() {
        const st = ui.partners;
        const all = S.partners();
        const q = U.norm(st.q);
        const rows = all.filter((p) => (!st.status || p.status === st.status) && (!q || U.norm(`${p.name} ${p.category} ${p.owner}`).includes(q)));
        const visible = rows.slice((st.page - 1) * PER_PAGE, st.page * PER_PAGE);
        const cover = (p) => (S.RESTAURANTS.find((r) => r.slug === p.slug) || {}).cover;
        root.innerHTML = `${head('Administração', 'Restaurantes')}
        <div class="kpi-grid">
            <div class="kpi"><span class="kpi-label">Aprovados</span><span class="kpi-value">${all.filter((p) => p.status === 'Aprovado').length}</span><span class="kpi-note">na plataforma</span></div>
            <div class="kpi"><span class="kpi-label">Pendentes</span><span class="kpi-value">${all.filter((p) => p.status === 'Pendente').length}</span><span class="kpi-note">aguardando análise</span></div>
            <div class="kpi"><span class="kpi-label">Suspensos</span><span class="kpi-value">${all.filter((p) => p.status === 'Suspenso').length}</span><span class="kpi-note">fora do ar</span></div>
            <div class="kpi dark"><span class="kpi-label">Receita dos parceiros</span><span class="kpi-value">${U.money(all.reduce((s, p) => s + p.revenue, 0)).replace(',00', '')}</span><span class="kpi-note">60 dias</span></div>
        </div>
        <div class="toolbar"><input class="field-search" type="search" data-q placeholder="Buscar restaurante, categoria ou responsável" value="${UI.esc(st.q)}" aria-label="Buscar restaurantes">
            ${sel('status', st.status, [['', 'Todos os status'], ['Aprovado', 'Aprovados'], ['Pendente', 'Pendentes'], ['Suspenso', 'Suspensos'], ['Recusado', 'Recusados']])}</div>
        <div class="dt-wrap"><table class="dt"><thead><tr><th>Restaurante</th><th>Avaliação</th><th>Pedidos</th><th>Receita</th><th>Comissão</th><th>Status</th><th class="actions"><span class="sr-only">Ações</span></th></tr></thead><tbody>
        ${visible.length ? visible.map((p) => `<tr data-id="${p.id}"><td><div class="cell-person">${cover(p) ? `<img class="thumb sm" src="${cover(p)}" alt="" loading="lazy">` : `<span class="avatar">${UI.initials(p.name)}</span>`}<div><strong>${UI.esc(p.name)}</strong><span class="sub">${UI.esc(p.category)} · ${UI.esc(p.owner)}</span></div></div></td><td>${p.reviews ? `${UI.starsHtml(p.rating)}<span class="sub">${p.rating.toFixed(1).replace('.', ',')} · ${p.reviews} avaliações</span>` : '<span class="sub">sem avaliações</span>'}</td><td class="num">${p.orders || '—'}</td><td class="num">${p.revenue ? U.money(p.revenue).replace(',00', '') : '—'}</td><td class="num">${p.commission}%</td><td>${UI.statusChip(p.status)}</td><td class="actions">${UI.menuButton('Ações de ' + p.name)}</td></tr>`).join('') : '<tr><td colspan="7"><div class="empty-state" style="border:0"><strong>Nenhum restaurante encontrado</strong></div></td></tr>'}
        </tbody></table>${pagerHtml(rows.length, st.page)}</div>`;
        bindToolbar('partners', partnersPage);
        root.querySelectorAll('tbody tr[data-id] .menu-btn').forEach((btn) => btn.addEventListener('click', (event) => {
            event.stopPropagation();
            UI.actionMenu(btn, partnerActions(all.find((p) => p.id === btn.closest('tr').dataset.id)));
        }));
    }

    function approvePartner(id) {
        const p = S.partners().find((x) => x.id === id);
        S.updatePartner(id, { status: 'Aprovado' }, ACTOR, `${p.name} aprovado`);
        UI.toast(`${p.name} aprovado. Já pode publicar o cardápio.`);
    }
    function partnerActions(p) {
        const items = [{ label: 'Ver detalhes', icon: 'eye', run: () => partnerDrawer(p.id) }, { label: 'Editar parceria', icon: 'edit', run: () => editPartner(p) }];
        if (p.slug) items.push({ label: 'Abrir loja', icon: 'store', run: () => { window.location.href = (S.RESTAURANTS.find((r) => r.slug === p.slug) || {}).page; } });
        items.push('-');
        if (p.status === 'Pendente') {
            items.push({ label: 'Aprovar', icon: 'check', run: () => approvePartner(p.id) });
            items.push({ label: 'Recusar cadastro', icon: 'x', danger: true, run: () => setPartnerStatus(p, 'Recusado', 'Cadastro recusado', ['Documentação incompleta', 'Região não atendida', 'Categoria não aceita', 'Outro']) });
        }
        if (p.status === 'Aprovado') items.push({ label: 'Suspender', icon: 'pause', danger: true, run: () => setPartnerStatus(p, 'Suspenso', 'Suspender restaurante', ['Reclamações recorrentes', 'Pendência financeira', 'Documentação vencida', 'Outro']) });
        if (['Suspenso', 'Recusado'].includes(p.status)) items.push({ label: 'Reativar', icon: 'play', run: () => { S.updatePartner(p.id, { status: 'Aprovado' }, ACTOR, `${p.name} reativado`); UI.toast(`${p.name} reativado e visível para os clientes.`); } });
        items.push('-', { label: 'Remover parceiro', icon: 'trash', danger: true, run: () => UI.confirmBox({ title: `Remover ${p.name}?`, lead: 'O restaurante sai da plataforma e o histórico de pedidos permanece.', confirmLabel: 'Remover', danger: true, onConfirm: () => { S.updatePartner(p.id, { deleted: true }, ACTOR, `${p.name} removido`); UI.toast(`${p.name} removido.`, 'info'); } }) });
        return items;
    }
    function setPartnerStatus(p, status, title, reasons) {
        UI.confirmBox({
            title: `${title}: ${p.name}?`, lead: 'O responsável recebe um aviso com o motivo.', extra: reasonSelect(reasons), confirmLabel: status === 'Recusado' ? 'Recusar' : 'Suspender', danger: true,
            onConfirm: (el) => { const reason = el.querySelector('#reason').value; S.updatePartner(p.id, { status, reason }, ACTOR, `${p.name}: ${status.toLowerCase()} (${reason.toLowerCase()})`); UI.toast(`${p.name} ${status === 'Recusado' ? 'recusado' : 'suspenso'}: ${reason.toLowerCase()}.`, 'info'); }
        });
    }
    function editPartner(p) {
        UI.openSheet({
            title: `Editar ${p.name}`, lead: 'Defina a comissão da plataforma e a categoria exibida.',
            body: `<div class="form-group"><label for="p-cat">Categoria</label><input id="p-cat" value="${UI.esc(p.category)}"></div><div class="form-group"><label for="p-com">Comissão (%)</label><input id="p-com" type="number" min="0" max="40" step="0.5" value="${p.commission}"></div>`,
            actions: [{ label: 'Cancelar' }, {
                label: 'Salvar', kind: 'btn-primary', run: (el) => {
                    const commission = Number(el.querySelector('#p-com').value);
                    if (!(commission >= 0 && commission <= 40)) { UI.toast('A comissão deve ficar entre 0% e 40%.', 'error'); return false; }
                    S.updatePartner(p.id, { category: el.querySelector('#p-cat').value.trim() || p.category, commission }, ACTOR, `Parceria de ${p.name} atualizada (${commission}%)`);
                    UI.toast(`Parceria de ${p.name} atualizada: comissão de ${commission}%.`);
                }
            }]
        });
    }
    function partnerDrawer(id) {
        const p = S.partners().find((x) => x.id === id);
        const revs = p.slug ? S.reviewsFor(p.slug).slice(0, 3) : [];
        UI.openSheet({
            side: true, title: p.name, lead: `${UI.statusChip(p.status)} · parceiro desde ${dateOnly(p.createdAt)}`,
            body: `<dl class="kv"><div><dt>Categoria</dt><dd>${UI.esc(p.category)}</dd></div><div><dt>Responsável</dt><dd>${UI.esc(p.owner)}</dd></div><div><dt>Comissão</dt><dd>${p.commission}%</dd></div><div><dt>Pedidos (60 dias)</dt><dd>${p.orders}</dd></div><div><dt>Receita</dt><dd>${U.money(p.revenue)}</dd></div><div><dt>Avaliação</dt><dd>${p.reviews ? `${p.rating.toFixed(1).replace('.', ',')} (${p.reviews})` : '—'}</dd></div>${p.reason ? `<div><dt>Motivo</dt><dd>${UI.esc(p.reason)}</dd></div>` : ''}</dl>
            ${revs.length ? `<h3 style="margin:18px 0 10px;font-size:1rem">Avaliações recentes</h3><div class="reviews">${revs.map((r) => `<article class="review"><div class="review-top"><strong>${UI.esc(r.author)}</strong>${UI.starsHtml(r.stars)}<time>${U.relative(r.createdAt)}</time></div><p>${UI.esc(r.text)}</p></article>`).join('')}</div>` : ''}`,
            actions: [{ label: 'Editar parceria', run: () => { setTimeout(() => editPartner(p), 0); } }, { label: 'Fechar', kind: 'btn-primary' }]
        });
    }

    /* ---------- Montagem ---------- */
    const render = { overview, orders: ordersPage, clients: clientsPage, partners: partnersPage }[page];
    function paint() {
        UI.renderNav(document.getElementById('panel-side'), 'admin', { mark: 'A', name: 'Administrador', role: 'Just Do Eat' });
        render();
    }
    paint();
    let timer = null;
    S.subscribe(() => { clearTimeout(timer); timer = setTimeout(() => { if (!document.querySelector('.overlay')) paint(); }, 100); });
}());
