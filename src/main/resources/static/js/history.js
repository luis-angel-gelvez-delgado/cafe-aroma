// Historial: "Ver detalle" abre una ventana con el contenido del pedido (GET /api/orders/{id}).
(() => {
    const { el, orderDetail, openModal } = window.CafeAroma;

    async function showDetail(id) {
        try {
            const response = await fetch('/api/orders/' + id, { headers: { Accept: 'application/json' } });
            if (response.status === 401) {
                window.location.href = '/login';
                return;
            }
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                openModal({ title: 'Pedido', content: el('p', 'alert error', data.message || 'No se pudo cargar el pedido.') });
                return;
            }
            openModal({ title: 'Pedido ' + data.orderNumber + ' · ' + data.customerName, content: orderDetail(data) });
        } catch (e) {
            openModal({ title: 'Pedido', content: el('p', 'alert error', 'No hay conexión con el servidor.') });
        }
    }

    document.querySelectorAll('.detail-btn').forEach(button => {
        button.addEventListener('click', () => showDetail(button.dataset.id));
    });

    // Filtros rápidos (Todos / Entregados / Cancelados) y búsqueda por cliente o número, sin recargar.
    const rows = Array.from(document.querySelectorAll('tbody tr[data-status]'));
    const chips = Array.from(document.querySelectorAll('.filter-chips .chip'));
    const search = document.getElementById('history-search');
    const count = document.getElementById('history-count');
    const empty = document.getElementById('history-empty');
    let filter = 'ALL';

    function applyFilters() {
        const text = search ? search.value.trim().toLowerCase() : '';
        let visible = 0;
        rows.forEach(row => {
            const show = (filter === 'ALL' || row.dataset.status === filter)
                && (!text || row.dataset.search.indexOf(text) !== -1);
            row.hidden = !show;
            if (show) visible++;
        });
        if (count) count.textContent = 'Mostrando ' + visible + ' de ' + rows.length;
        if (empty) empty.hidden = visible > 0 || rows.length === 0;
    }

    chips.forEach(chip => chip.addEventListener('click', () => {
        filter = chip.dataset.filter;
        chips.forEach(c => {
            c.classList.toggle('active', c === chip);
            c.setAttribute('aria-pressed', String(c === chip));
        });
        applyFilters();
    }));
    if (search) search.addEventListener('input', applyFilters);
    if (rows.length) applyFilters();
})();
