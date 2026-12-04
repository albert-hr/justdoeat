/* Gráficos em SVG/HTML sem dependências. */
(function () {
    const NS = 'http://www.w3.org/2000/svg';
    const COLORS = ['#17130f', '#dc2a1f', '#e9a91f', '#1e7a46', '#9b8f80', '#c9bfae'];

    function tip(host) {
        let el = host.querySelector('.chart-tip');
        if (!el) {
            el = document.createElement('div');
            el.className = 'chart-tip';
            el.hidden = true;
            host.appendChild(el);
        }
        return el;
    }
    function showTip(host, el, html, x, y) {
        el.innerHTML = html;
        el.hidden = false;
        const w = host.clientWidth;
        el.style.left = `${Math.min(Math.max(x, 60), w - 60)}px`;
        el.style.top = `${y}px`;
    }

    function line(host, opts) {
        const { labels, values, format = String, color = '#dc2a1f', height = 220, second } = opts;
        host.classList.add('chart');
        let lastWidth = 0;
        const handlers = { move: null, leave: null };

        function draw() {
            const W = Math.max(280, Math.round(host.clientWidth || 640));
            lastWidth = host.clientWidth;
            host.querySelector('svg')?.remove();
            const H = height, padL = 6, padR = 6, padT = 14, padB = 26;
            const all = values.concat(second ? second.values : []);
            const max = Math.max(...all, 1) * 1.12;
            const x = (i) => padL + (i * (W - padL - padR)) / Math.max(values.length - 1, 1);
            const y = (v) => padT + (1 - v / max) * (H - padT - padB);
            const svg = document.createElementNS(NS, 'svg');
            svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
            svg.setAttribute('height', H);
            svg.setAttribute('role', 'img');
            svg.setAttribute('aria-label', opts.label || 'Gráfico de linha');
            let grid = '';
            for (let g = 0; g <= 3; g += 1) {
                const gy = padT + (g / 3) * (H - padT - padB);
                grid += `<line x1="${padL}" x2="${W - padR}" y1="${gy}" y2="${gy}" class="chart-grid"/>`;
            }
            const path = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
            const area = `${path(values)} L${x(values.length - 1)},${H - padB} L${x(0)},${H - padB} Z`;
            const step = Math.ceil(labels.length / (W < 420 ? 4 : 7));
            const ticks = labels.map((l, i) => (i % step === 0 || i === labels.length - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}" class="chart-axis">${l}</text>` : '')).join('');
            svg.innerHTML = `${grid}<path d="${area}" fill="${color}" opacity=".1"/>` +
                (second ? `<path d="${path(second.values)}" fill="none" stroke="${second.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>` : '') +
                `<path d="${path(values)}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${ticks}` +
                '<line class="chart-cross" hidden/><circle class="chart-dot" r="5" hidden/>';
            host.insertBefore(svg, host.firstChild);
            const el = tip(host);
            const cross = svg.querySelector('.chart-cross');
            const dot = svg.querySelector('.chart-dot');
            dot.setAttribute('fill', color);
            if (handlers.move) { host.removeEventListener('mousemove', handlers.move); host.removeEventListener('mouseleave', handlers.leave); }
            handlers.move = (event) => {
                const rect = svg.getBoundingClientRect();
                const rel = (event.clientX - rect.left) / rect.width;
                const i = Math.min(values.length - 1, Math.max(0, Math.round(rel * (values.length - 1))));
                cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i));
                cross.setAttribute('y1', padT); cross.setAttribute('y2', H - padB);
                dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(values[i]));
                cross.removeAttribute('hidden'); dot.removeAttribute('hidden');
                const extra = second ? `<br><span style="color:#e9a91f">${second.name}: ${format(second.values[i])}</span>` : '';
                showTip(host, el, `<strong>${labels[i]}</strong><br>${opts.name || ''} ${format(values[i])}${extra}`, x(i), y(values[i]) - 8);
            };
            handlers.leave = () => { el.hidden = true; cross.setAttribute('hidden', ''); dot.setAttribute('hidden', ''); };
            host.addEventListener('mousemove', handlers.move);
            host.addEventListener('mouseleave', handlers.leave);
        }

        draw();
        if (window.ResizeObserver) {
            new ResizeObserver(() => { if (Math.abs(host.clientWidth - lastWidth) > 4) draw(); }).observe(host);
        }
    }

    function bars(host, opts) {
        const { data, format = String, color = '#dc2a1f' } = opts;
        host.classList.add('chart', 'chart-bars-v');
        host.innerHTML = '';
        const max = Math.max(...data.map((d) => d.value), 1);
        const wrap = document.createElement('div');
        wrap.className = 'bars-v';
        wrap.style.setProperty('--cols', data.length);
        wrap.innerHTML = data.map((d, i) => {
            const h = Math.max(2, Math.round((d.value / max) * 100));
            const hot = d.value === max ? ' is-max' : '';
            return `<div class="bar-col${hot}" data-i="${i}" style="--c:${d.color || color}"><div class="bar-track"><span class="bar-fill" style="height:${h}%"></span></div><span class="bar-label">${d.label}</span></div>`;
        }).join('');
        host.appendChild(wrap);
        const el = tip(host);
        wrap.querySelectorAll('.bar-col').forEach((col) => {
            col.addEventListener('mouseenter', () => {
                const d = data[Number(col.dataset.i)];
                const hr = host.getBoundingClientRect();
                const cr = col.getBoundingClientRect();
                showTip(host, el, `<strong>${d.title || d.label}</strong><br>${format(d.value)}`, cr.left - hr.left + cr.width / 2, 0);
            });
        });
        host.addEventListener('mouseleave', () => { el.hidden = true; });
    }

    function donut(host, opts) {
        const { slices, center = '', sub = '' } = opts;
        host.classList.add('chart', 'chart-donut');
        const total = slices.reduce((s, x) => s + x.value, 0) || 1;
        const R = 52, C = 2 * Math.PI * R;
        let offset = 0;
        const rings = slices.map((s, i) => {
            const len = (s.value / total) * C;
            const el = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${s.color || COLORS[i % COLORS.length]}" stroke-width="18" stroke-dasharray="${Math.max(len - 1.5, 0)} ${C - Math.max(len - 1.5, 0)}" stroke-dashoffset="${-offset}" transform="rotate(-90 70 70)"/>`;
            offset += len;
            return el;
        }).join('');
        host.innerHTML = `<svg viewBox="0 0 140 140" role="img" aria-label="${opts.label || 'Distribuição'}"><circle r="${R}" cx="70" cy="70" fill="none" stroke="#f2ebe0" stroke-width="18"/>${rings}<text x="70" y="68" text-anchor="middle" class="donut-center">${center}</text><text x="70" y="86" text-anchor="middle" class="donut-sub">${sub}</text></svg>` +
            `<ul class="legend">${slices.map((s, i) => `<li><i style="background:${s.color || COLORS[i % COLORS.length]}"></i><span>${s.label}</span><strong>${s.display || s.value}</strong></li>`).join('')}</ul>`;
    }

    function spark(values, color) {
        const W = 100, H = 28, max = Math.max(...values, 1), min = Math.min(...values, 0);
        const span = max - min || 1;
        const pts = values.map((v, i) => `${(i * W / Math.max(values.length - 1, 1)).toFixed(1)},${(H - 3 - ((v - min) / span) * (H - 6)).toFixed(1)}`);
        return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="${color || 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
    }

    function hours(host, values) {
        host.classList.add('hours');
        const max = Math.max(...values, 1);
        host.innerHTML = values.map((v, h) => `<div class="hour" title="${String(h).padStart(2, '0')}h: ${v} pedidos" style="--i:${(v / max).toFixed(2)}"><span></span><em>${h % 3 === 0 ? h : ''}</em></div>`).join('');
    }

    window.JDECharts = { line, bars, donut, spark, hours, COLORS };
}());
