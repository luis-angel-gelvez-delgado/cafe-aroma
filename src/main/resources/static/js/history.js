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
})();
