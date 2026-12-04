/* Componentes compartilhados dos painéis: navegação, menu de ações, modal, gaveta. */
(function () {
    const I = {
        home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8Z"/>',
        orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/>',
        menu: '<path d="M6 3v8a2 2 0 0 0 2 2v8M10 3v6M6 3v6M16 21V3c-2 1.500-3 4-3 7 0 2 1 3 3 3"/>',
        chart: '<path d="M4 20V4M4 20h16M8 16v-5M13 16V8M18 16v-3"/>',
        settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
        users: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-3.500 3-5.500 6.500-5.500s6 2 6.500 5.500M16 5a3.500 3.500 0 0 1 0 7M18 14.800c2 .7 3.200 2.600 3.500 5.200"/>',
        store: '<path d="M4 9 5.500 4h13L20 9M4 9h16M4 9v11h16V9M9 20v-6h6v6"/>',
        dots: '<circle cx="12" cy="5" r="1.600" fill="currentColor"/><circle cx="12" cy="12" r="1.600" fill="currentColor"/><circle cx="12" cy="19" r="1.600" fill="currentColor"/>',
        eye: '<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
        edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.500 6.500 4 4"/>',
        check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
        unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.500-2"/>',
        mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.500 7 8.500 6 8.500-6"/>',
        trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
        truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.800"/><circle cx="17" cy="18" r="1.800"/>',
        pot: '<path d="M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-5ZM8 8c0-1.500 1-1.500 1-3M12 8c0-1.500 1-1.500 1-3M16 8c0-1.500 1-1.500 1-3"/>',
        pause: '<path d="M9 5v14M15 5v14"/>',
        play: '<path d="m8 5 11 7-11 7V5Z"/>',
        refund: '<path d="M4 12a8 8 0 1 1 3 6.200M4 12V6M4 12h6"/>',
        download: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M5 20h14"/>',
        plus: '<path d="M12 5v14M5 12h14"/>'
    };
    const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const toast = (msg, kind) => window.JustDoEatUI && window.JustDoEatUI.showToast(msg, kind || 'success');

    const NAVS = {
        restaurante: [
            ['dashboardv2.html', 'home', 'Visão geral'],
            ['pedidos-restaurante.html', 'orders', 'Pedidos', 'orders'],
            ['listar.html', 'menu', 'Cardápio'],
            ['relatorios-restaurante.html', 'chart', 'Relatórios'],
            ['config-restaurante.html', 'settings', 'Configurações']
        ],
        admin: [
            ['admin.html', 'home', 'Visão geral'],
            ['admin-pedidos.html', 'orders', 'Pedidos'],
            ['admin-clientes.html', 'users', 'Clientes'],
            ['admin-restaurantes.html', 'store', 'Restaurantes', 'partners']
        ]
    };

    function renderNav(host, kind, who) {
        const page = window.location.pathname.split('/').pop() || '';
        const S = window.JDEStore;
        const badge = (key) => {
            if (key === 'orders' && kind === 'restaurante') {
                const n = S.ordersFor('sabordavila').filter((o) => o.status === 'novo').length;
                return n ? `<span class="count">${n}</span>` : '';
            }
            if (key === 'partners') {
                const n = S.partners().filter((p) => p.status === 'Pendente').length;
                return n ? `<span class="count">${n}</span>` : '';
            }
            return '';
        };
        host.innerHTML = `<div class="who"><span class="who-mark">${esc(who.mark)}</span><div><strong>${esc(who.name)}</strong><span>${esc(who.role)}</span></div></div>` +
            `<ul class="panel-nav">${NAVS[kind].map(([href, ic, label, key]) => `<li><a href="${href}"${href === page ? ' aria-current="page"' : ''}>${icon(ic)}${label}${badge(key)}</a></li>`).join('')}</ul>`;
    }

    /* Menu de ações (⋯) */
    let openPop = null;
    function closePop() {
        if (!openPop) return;
        openPop.el.remove();
        openPop.btn.setAttribute('aria-expanded', 'false');
        openPop = null;
    }
    function actionMenu(btn, items) {
        closePop();
        const el = document.createElement('div');
        el.className = 'pop';
        el.setAttribute('role', 'menu');
        el.innerHTML = items.map((item) => {
            if (item === '-') return '<hr>';
            if (item.title) return `<div class="pop-title">${esc(item.title)}</div>`;
            return `<button type="button" role="menuitem" class="${item.danger ? 'danger' : ''}">${icon(item.icon)}<span>${esc(item.label)}</span></button>`;
        }).join('');
        document.body.appendChild(el);
        const actions = items.filter((item) => item !== '-' && !item.title);
        el.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { closePop(); actions[i].run(); }));
        const r = btn.getBoundingClientRect();
        const h = el.offsetHeight, w = el.offsetWidth;
        const below = window.innerHeight - r.bottom > h + 12;
        el.style.top = `${below ? r.bottom + 6 : Math.max(8, r.top - h - 6)}px`;
        el.style.left = `${Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8)}px`;
        btn.setAttribute('aria-expanded', 'true');
        openPop = { el, btn };
        el.querySelector('button')?.focus();
    }
    document.addEventListener('click', (event) => {
        if (openPop && !openPop.el.contains(event.target) && !openPop.btn.contains(event.target)) closePop();
    });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { closePop(); closeSheet(); } });
    window.addEventListener('scroll', closePop, true);
    window.addEventListener('resize', closePop);

    function menuButton(label) {
        return `<button type="button" class="menu-btn" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(label || 'Ações')}">${icon('dots')}</button>`;
    }

    /* Modal e gaveta */
    let sheet = null;
    let lastFocus = null;
    function closeSheet() {
        if (!sheet) return;
        sheet.remove();
        sheet = null;
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function openSheet({ title, lead, body, actions, side }) {
        closeSheet();
        lastFocus = document.activeElement;
        const el = document.createElement('div');
        el.className = `overlay ${side ? 'right' : 'center'}`;
        el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><button type="button" class="menu-btn sheet-close" aria-label="Fechar">${icon('x')}</button><h2>${esc(title)}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}<div data-sheet-body>${body || ''}</div>${actions ? '<div class="sheet-actions"></div>' : ''}</div>`;
        document.body.appendChild(el);
        sheet = el;
        el.addEventListener('mousedown', (event) => { if (event.target === el) closeSheet(); });
        el.querySelector('.sheet-close').addEventListener('click', closeSheet);
        if (actions) {
            const bar = el.querySelector('.sheet-actions');
            actions.forEach((a) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = `btn ${a.kind || 'btn-ghost'}`;
                b.textContent = a.label;
                b.addEventListener('click', () => { if (a.run && a.run(el) === false) return; closeSheet(); });
                bar.appendChild(b);
            });
        }
        (el.querySelector('input, select, textarea, .sheet-actions .btn-primary, .sheet-actions button') || el.querySelector('.sheet-close')).focus();
        return el;
    }
    function confirmBox({ title, lead, confirmLabel, danger, onConfirm, extra }) {
        openSheet({
            title, lead, body: extra || '',
            actions: [
                { label: 'Cancelar', kind: 'btn-ghost' },
                { label: confirmLabel || 'Confirmar', kind: danger ? 'btn-danger' : 'btn-primary', run: (el) => onConfirm(el) }
            ]
        });
    }

    function initials(name) {
        const parts = String(name || '?').trim().split(/\s+/);
        return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
    }
    function starsHtml(avg) {
        const full = Math.round(avg);
        return `<span class="stars-row" aria-label="${avg.toFixed(1)} de 5">${'★'.repeat(full)}<span class="off">${'★'.repeat(5 - full)}</span></span>`;
    }
    function statusChip(status) {
        const S = window.JDEStore;
        const label = S.STATUS[status] || status;
        return `<span class="status ${S.util.norm(status).replace(/\s+/g, '')}">${esc(label)}</span>`;
    }
    function formatDate(ms) {
        return new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    }
    function csv(filename, rows) {
        const body = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
        const url = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    window.PanelUI = { icon, esc, toast, renderNav, actionMenu, menuButton, openSheet, closeSheet, confirmBox, initials, starsHtml, statusChip, formatDate, csv };
}());
