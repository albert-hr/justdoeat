/* Nota e avaliações ao vivo nas páginas de restaurante. */
(function () {
    const S = window.JDEStore;
    if (!S) return;
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const slug = document.body.dataset.restaurant;
    if (!slug) return;
    const starsHtml = (n) => `<span class="stars-row">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;

    function paint() {
        const r = S.ratingFor(slug);
        const box = document.querySelector('.menu-rating');
        if (box && r.count) {
            box.innerHTML = `<span class="star">&#9733;</span><span class="rating-score">${r.avg.toFixed(1).replace('.', ',')}</span><span>(${r.count} avaliações)</span>`;
        }

        let section = document.getElementById('avaliacoes');
        if (!section) {
            section = document.createElement('section');
            section.id = 'avaliacoes';
            section.className = 'store-reviews';
            document.querySelector('.menu-container')?.appendChild(section);
        }
        const total = r.count || 1;
        const reviews = S.reviewsFor(slug).slice(0, 4);
        section.innerHTML = `<h3 class="category-title">Avaliações dos clientes</h3>
            <div class="store-reviews-grid">
                <div class="store-score"><strong>${r.avg.toFixed(1).replace('.', ',')}</strong>${starsHtml(Math.round(r.avg))}<span>${r.count} avaliações</span></div>
                <div class="dist">${[5, 4, 3, 2, 1].map((n) => `<div class="dist-row"><span>${n}★</span><div class="dist-bar"><span style="width:${(r.dist[n - 1] / total) * 100}%"></span></div><b>${r.dist[n - 1]}</b></div>`).join('')}</div>
                <div class="reviews">${reviews.map((v) => `<article class="review"><div class="review-top"><strong>${esc(v.author)}</strong>${starsHtml(v.stars)}<time>${S.util.relative(v.createdAt)}</time></div><p>${esc(v.text)}</p></article>`).join('')}</div>
            </div>`;
    }

    paint();
    S.subscribe(paint);
}());
