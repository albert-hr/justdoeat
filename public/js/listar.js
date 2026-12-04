const storageKey = "justdoeat-products-v2";

const defaultProducts = window.JDEStore.DEFAULT_PRODUCTS.map((product) => ({ ...product }));

const state = {
    products: loadProducts(),
    selectedId: null,
    showOnlyActive: false,
    categoryFilter: new URLSearchParams(window.location.search).get("categoria") || "",
    uploadedImage: ""
};

const elements = {
    search: document.getElementById("product-search"),
    add: document.getElementById("add-product"),
    filter: document.getElementById("filter-products"),
    list: document.getElementById("products-list"),
    form: document.getElementById("product-form"),
    modal: document.getElementById("product-modal"),
    formTitle: document.getElementById("form-title"),
    productId: document.getElementById("product-id"),
    name: document.getElementById("product-name"),
    description: document.getElementById("product-description"),
    price: document.getElementById("product-price"),
    category: document.getElementById("product-category"),
    additional: document.getElementById("product-additional"),
    image: document.getElementById("product-image"),
    upload: document.getElementById("upload-image"),
    toggle: document.getElementById("status-toggle"),
    statusText: document.getElementById("status-text"),
    active: document.getElementById("product-active"),
    cancel: document.getElementById("cancel-product"),
    delete: document.getElementById("delete-product"),
    navFilters: document.querySelectorAll("[data-category-filter]")
};

function openModal() {
    elements.modal.classList.remove("hidden");
    elements.name.focus();
}

function closeModal() {
    elements.modal.classList.add("hidden");
    elements.add.focus();
}

function updateStatusText() {
    const isActive = elements.active.value === "true";
    elements.statusText.textContent = `Status: ${isActive ? "Ativo" : "Inativo"}`;
    elements.toggle.setAttribute("aria-pressed", String(isActive));
}

function loadProducts() {
    const savedProducts = localStorage.getItem(storageKey);
    if (!savedProducts) return defaultProducts;
    return JSON.parse(savedProducts);
}

function saveProducts() {
    window.JDEStore.saveProducts(state.products);
}

function normalizeText(value) {
    return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function formatPrice(value) {
    const numbers = value.replace(/\D/g, "");

    if (!numbers) {
        return "";
    }

    const amount = Number(numbers) / 100;
    return amount.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function createId() {
    return `produto-${Date.now()}`;
}

function getFilteredProducts() {
    const search = normalizeText(elements.search.value.trim());

    return state.products.filter((product) => {
        const matchesSearch = !search || normalizeText(`${product.name} ${product.description} ${product.category}`).includes(search);
        const matchesStatus = !state.showOnlyActive || product.active;
        const matchesCategory = !state.categoryFilter || normalizeText(product.category) === normalizeText(state.categoryFilter);

        return matchesSearch && matchesStatus && matchesCategory;
    });
}

function soldCounts() {
    const counts = new Map();
    window.JDEStore.ordersFor("sabordavila").forEach((order) => {
        if (order.status === "cancelado" || Date.now() - order.createdAt > 30 * window.JDEStore.DAY) return;
        order.items.forEach((item) => counts.set(item.name, (counts.get(item.name) || 0) + item.quantity));
    });
    return counts;
}

function renderKpis(sold) {
    const host = document.getElementById("menu-kpis");
    if (!host) return;
    const active = state.products.filter((product) => product.active).length;
    const top = [...sold.entries()].sort((a, b) => b[1] - a[1])[0];
    const categories = new Set(state.products.map((product) => product.category)).size;
    host.innerHTML = `
        <div class="kpi dark"><span class="kpi-label">Itens ativos</span><span class="kpi-value">${active}<small style="font-size:1rem;opacity:.6"> / ${state.products.length}</small></span><span class="kpi-note">visíveis na loja</span></div>
        <div class="kpi"><span class="kpi-label">Categorias</span><span class="kpi-value">${categories}</span><span class="kpi-note">no cardápio</span></div>
        <div class="kpi"><span class="kpi-label">Mais vendido</span><span class="kpi-value" style="font-size:1.35rem">${top ? escapeHtml(top[0]) : "—"}</span><span class="kpi-note">${top ? `${top[1]} vendidos em 30 dias` : "sem vendas ainda"}</span></div>
        <div class="kpi"><span class="kpi-label">Sem foto própria</span><span class="kpi-value">${state.products.filter((product) => !product.image).length}</span><span class="kpi-note">itens sem imagem</span></div>`;
}

function renderCategoryTabs() {
    const host = document.getElementById("category-tabs");
    if (!host) return;
    const categories = [...new Set(state.products.map((product) => product.category))];
    host.innerHTML = ['<button type="button" class="tab" data-cat="" aria-pressed="' + (!state.categoryFilter) + '">Todas</button>']
        .concat(categories.map((category) => `<button type="button" class="tab" data-cat="${escapeHtml(category)}" aria-pressed="${normalizeText(state.categoryFilter) === normalizeText(category)}">${escapeHtml(category)}<span class="n">${state.products.filter((product) => product.category === category).length}</span></button>`)).join("");
    host.querySelectorAll("[data-cat]").forEach((button) => button.addEventListener("click", () => {
        state.categoryFilter = button.dataset.cat;
        renderProducts();
    }));
}

function renderProducts() {
    const products = getFilteredProducts();
    const sold = soldCounts();
    renderKpis(sold);
    renderCategoryTabs();

    if (!products.length) {
        elements.list.innerHTML = '<div class="empty-state"><strong>Nenhum produto encontrado</strong>Ajuste a busca ou cadastre um novo item.</div>';
        return;
    }

    elements.list.innerHTML = products.map((product) => `
        <button class="product-card${product.id === state.selectedId ? " selected" : ""}${product.active ? "" : " is-off"}" type="button" data-product-id="${product.id}">
            <span class="card-photo"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy"><span class="card-badge ${product.active ? "on" : "off"}">${product.active ? "Ativo" : "Pausado"}</span></span>
            <span class="card-body">
                <span class="card-cat">${escapeHtml(product.category)}</span>
                <span class="card-name">${escapeHtml(product.name)}</span>
                <span class="card-desc">${escapeHtml(product.description)}</span>
                <span class="card-foot"><strong>${escapeHtml(product.price)}</strong><em>${sold.get(product.name) ? `${sold.get(product.name)} vendidos` : "sem vendas"}</em></span>
            </span>
        </button>
    `).join("");
}

function clearForm() {
    state.selectedId = null;
    state.uploadedImage = "";
    elements.formTitle.textContent = "Cadastro de produto";
    elements.productId.value = "";
    elements.name.value = "";
    elements.description.value = "";
    elements.price.value = "";
    elements.category.value = "";
    elements.additional.value = "";
    elements.image.value = "";
    elements.upload.textContent = "CARREGAR";
    elements.active.value = "true";
    elements.delete.disabled = true;
    elements.toggle.classList.remove("inactive");
    updateStatusText();
    renderProducts();
    openModal();
}

function fillForm(product) {
    state.selectedId = product.id;
    state.uploadedImage = product.image;
    elements.formTitle.textContent = "Edição de produto";
    elements.productId.value = product.id;
    elements.name.value = product.name;
    elements.description.value = product.description;
    elements.price.value = product.price;
    elements.category.value = product.category;
    elements.additional.value = product.additional || "";
    elements.upload.textContent = "CARREGAR";
    elements.delete.disabled = false;
    elements.active.value = String(product.active);
    elements.toggle.classList.toggle("inactive", !product.active);
    updateStatusText();
    renderProducts();
    openModal();
}

function handleSubmit(event) {
    event.preventDefault();

    const product = {
        id: elements.productId.value || createId(),
        name: elements.name.value.trim(),
        description: elements.description.value.trim(),
        price: elements.price.value.trim(),
        category: elements.category.value.trim(),
        additional: elements.additional.value.trim(),
        image: state.uploadedImage || "images/photos/lunch.jpg",
        active: elements.active.value === "true"
    };

    if (!product.name || !product.description || !product.price || !product.category) {
        alert("Preencha nome, descrição, preço e categoria.");
        return;
    }

    const currentIndex = state.products.findIndex((item) => item.id === product.id);

    if (currentIndex >= 0) {
        state.products[currentIndex] = product;
    } else {
        state.products.push(product);
    }

    saveProducts();
    fillForm(product);
    window.JustDoEatUI.showToast(currentIndex >= 0 ? "Produto atualizado com sucesso." : "Produto adicionado com sucesso.", "success");
    closeModal();
}

function deleteSelectedProduct() {
    const product = state.products.find((item) => item.id === state.selectedId);

    if (!product) {
        alert("Selecione um produto para remover.");
        return;
    }

    const shouldDelete = confirm(`Remover o produto "${product.name}"?`);
    if (!shouldDelete) {
        return;
    }

    state.products = state.products.filter((item) => item.id !== product.id);
    saveProducts();
    clearForm();
    closeModal();
    window.JustDoEatUI.showToast("Produto removido com sucesso.", "success");
}

function handleImageUpload(event) {
    const file = event.target.files[0];

    if (!file) {
        return;
    }

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
        window.JustDoEatUI.showToast("Use uma imagem PNG, JPG ou WEBP.", "error");
        elements.image.value = "";
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        window.JustDoEatUI.showToast("A imagem deve ter no máximo 2 MB.", "error");
        elements.image.value = "";
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        state.uploadedImage = reader.result;
        elements.upload.textContent = "IMAGEM OK";
        window.JustDoEatUI.showToast("Imagem carregada.", "success");
    };
    reader.readAsDataURL(file);
}

function toggleStatus() {
    const isActive = elements.active.value !== "true";
    elements.active.value = String(isActive);
    elements.toggle.classList.toggle("inactive", !isActive);
    updateStatusText();
    window.JustDoEatUI.showToast(`Produto marcado como ${isActive ? "ativo" : "inativo"}.`, "info");
}

function toggleActiveFilter() {
    state.showOnlyActive = !state.showOnlyActive;
    elements.filter.classList.toggle("active", state.showOnlyActive);
    elements.filter.textContent = state.showOnlyActive ? "Só ativos" : "Filtrar";
    renderProducts();
}

function bindEvents() {
    elements.search.addEventListener("input", renderProducts);
    elements.add.addEventListener("click", clearForm);
    elements.filter.addEventListener("click", toggleActiveFilter);
    elements.cancel.addEventListener("click", closeModal);
    elements.delete.addEventListener("click", deleteSelectedProduct);
    elements.form.addEventListener("submit", handleSubmit);
    elements.price.addEventListener("input", () => {
        elements.price.value = formatPrice(elements.price.value);
    });
    elements.upload.addEventListener("click", () => elements.image.click());
    elements.image.addEventListener("change", handleImageUpload);
    elements.toggle.addEventListener("click", toggleStatus);
    elements.modal.addEventListener("click", (event) => {
        if (event.target === elements.modal) closeModal();
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !elements.modal.classList.contains("hidden")) closeModal();
    });

    elements.list.addEventListener("click", (event) => {
        const card = event.target.closest("[data-product-id]");
        if (!card) return;

        const product = state.products.find((item) => item.id === card.dataset.productId);
        if (product) {
            fillForm(product);
        }
    });

    elements.navFilters.forEach((link) => {
        link.addEventListener("click", (event) => {
            const category = link.dataset.categoryFilter;
            if (!category) return;

            event.preventDefault();
            state.categoryFilter = state.categoryFilter === category ? "" : category;
            renderProducts();
        });
    });
}

bindEvents();
renderProducts();
updateStatusText();

window.PanelUI.renderNav(document.getElementById("panel-side"), "restaurante", { mark: "S", name: "Sabor da Vila", role: "Painel do restaurante" });
window.JDEStore.subscribe(() => {
    state.products = loadProducts();
    renderProducts();
});
