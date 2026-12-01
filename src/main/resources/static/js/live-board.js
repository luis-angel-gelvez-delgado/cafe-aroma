// Tableros de Pedidos (caja) y Cocina. Consultan la API cada pocos segundos con fetch
// y se vuelven a pintar sin recargar la página. Los botones que aparecen salen de las
// banderas que manda el servidor (canPay, cancellable, canDeliver, canTake, canMarkReady):
// el frontend no decide las reglas, y el backend las vuelve a validar al recibir la acción.
(() => {
    const REFRESH_MS = 7000;
    const root = document.getElementById('live-board');
    const mode = root.dataset.mode; // 'caja' | 'cocina'
    const message = document.getElementById('board-message');
    const lastUpdate = document.getElementById('last-update');
    const source = mode === 'cocina' ? '/api/orders/kitchen' : '/api/orders/active';
    let busy = false;

    // Botones de cada tablero: [bandera, texto, clase, endpoint, cuerpo, confirmación]
    const ACTIONS = mode === 'cocina'
        ? [
            ['canTake', 'Tomar', 'primary', 'take'],
            ['canMarkReady', 'Listo', 'primary', 'ready']
        ]
        : [
            ['canPay', 'Cobrar', 'primary', 'payment', { paymentStatus: 'PAGADO' }],
            ['cancellable', 'Cancelar', 'danger', 'cancel', null, '¿Cancelar este pedido?'],
            ['canDeliver', 'Entregar', 'primary', 'deliver']
        ];

    // Token CSRF que pone Thymeleaf en <head>: Spring Security lo exige en POST/PATCH.
    function csrfHeaders() {
        const token = document.querySelector('meta[name="_csrf"]');
        const header = document.querySelector('meta[name="_csrf_header"]');
        return token && header ? { [header.content]: token.content } : {};
    }

    // Tiempo de espera (lo calcula el servidor): verde < 5 min, amarillo 5–9, rojo 10 o más.
    const WAIT_WARN_MIN = 5;
    const WAIT_LATE_MIN = 10;

    function waitInfo(minutes) {
        const m = Number(minutes) || 0;
        const text = m < 1 ? 'Recién' : (m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min');
        if (m >= WAIT_LATE_MIN) return { level: 'late', text: text, title: 'Demorado: lleva ' + m + ' min' };
        if (m >= WAIT_WARN_MIN) return { level: 'warn', text: text, title: 'Atento: lleva ' + m + ' min' };
        return { level: 'ok', text: text, title: 'A tiempo: lleva ' + m + ' min' };
    }

    const money = value => '$' + Number(value).toLocaleString('es-CO', { maximumFractionDigits: 0 });

    // La API devuelve una unidad por ítem: aquí se agrupan las iguales → "3 × Latte · Grande (...)".
    function groupItems(items) {
        const groups = [];
        items.forEach(item => {
            const key = item.productName + '|' + item.size + '|' + item.modifiers.join(',');
            const found = groups.find(g => g.key === key);
            if (found) found.quantity++;
            else groups.push({ key, item, quantity: 1 });
        });
        return groups;
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    function showMessage(text, type) {
        message.textContent = text;
        message.className = 'alert ' + type;
        message.hidden = false;
    }

    function renderCard(order) {
        const wait = waitInfo(order.minutesWaiting);
        const card = el('article', 'order-card wait-' + wait.level);
        const header = el('header');
        const waitChip = el('span', 'wait-chip', '⏱ ' + wait.text);
        waitChip.title = wait.title;
        waitChip.setAttribute('aria-label', wait.title);
        header.append(el('strong', 'order-number', order.orderNumber), el('span', 'customer', order.customerName), waitChip);
        card.append(header);

        const list = el('ul', 'items');
        groupItems(order.items).forEach(({ item, quantity }) => {
            const li = el('li');
            li.append(el('strong', 'qty', quantity + ' ×'), document.createTextNode(' ' + item.productName));
            if (item.size) li.append(document.createTextNode(' · ' + item.size));
            if (item.modifiers.length) li.append(el('span', 'mods', item.modifiers.join(', ')));
            list.append(li);
        });
        card.append(list);

        if (mode === 'caja') {
            const total = el('p', 'total', 'Total ' + money(order.total) + ' ');
            total.append(el('span', 'badge ' + (order.paid ? 'paid' : 'pending'), order.paymentStatusLabel));
            card.append(total);
            if (order.status === 'RECIBIDO' && order.paid) {
                card.append(el('p', 'hint', 'Pagado: esperando a que cocina lo tome.'));
            }
        }

        const actions = el('div', 'actions');
        ACTIONS.forEach(([flag, label, style, endpoint, body, question]) => {
            if (!order[flag]) return;
            const button = el('button', 'btn ' + style, label);
            button.type = 'button';
            button.addEventListener('click', () => runAction(order, endpoint, body, question, button));
            actions.append(button);
        });
        if (actions.children.length) card.append(actions);
        return card;
    }

    function render(orders) {
        root.querySelectorAll('.column').forEach(column => {
            const inColumn = orders.filter(o => o.status === column.dataset.status);
            column.querySelector('.count').textContent = inColumn.length;
            const cards = column.querySelector('.cards');
            cards.replaceChildren();
            if (inColumn.length === 0) cards.append(el('p', 'empty', 'Sin pedidos'));
            inColumn.forEach(order => cards.append(renderCard(order)));
        });
        lastUpdate.textContent = 'Actualizado ' + new Date().toLocaleTimeString('es-CO');
    }

    async function refresh() {
        if (busy) return;
        try {
            const response = await fetch(source, { headers: { Accept: 'application/json' } });
            if (response.status === 401) {          // la sesión venció
                window.location.href = '/login';
                return;
            }
            if (!response.ok) throw new Error('HTTP ' + response.status);
            render(await response.json());
        } catch (e) {
            lastUpdate.textContent = 'Sin conexión con el servidor; reintentando…';
        }
    }

    // Confirmación con ventana propia (no window.confirm): el botón enfocado por defecto es "Volver",
    // así un Enter accidental no cancela el pedido.
    function confirmAction(order, question, onConfirm) {
        const { el: make, openModal, closeModal } = window.CafeAroma;
        const content = make('div');
        content.append(make('p', null, order.orderNumber + ' · ' + order.customerName + ' · Total ' + money(order.total)));
        content.append(make('p', 'alert error', 'Esta acción no se puede deshacer.'));
        openModal({
            title: question.replace('este pedido', 'el pedido ' + order.orderNumber),
            content: content,
            actions: [
                { label: 'No, volver', style: 'secondary', onClick: () => closeModal() },
                { label: 'Sí, cancelar pedido', style: 'danger', onClick: () => { closeModal(); onConfirm(); } }
            ]
        });
    }

    function runAction(order, endpoint, body, question, button) {
        if (question) {
            confirmAction(order, question, () => doAction(order, endpoint, body, button));
            return;
        }
        doAction(order, endpoint, body, button);
    }

    async function doAction(order, endpoint, body, button) {
        busy = true;
        button.disabled = true;
        try {
            const options = { method: 'PATCH', headers: Object.assign({ Accept: 'application/json' }, csrfHeaders()) };
            if (body) {
                options.headers['Content-Type'] = 'application/json';
                options.body = JSON.stringify(body);
            }
            const response = await fetch('/api/orders/' + order.id + '/' + endpoint, options);
            if (response.status === 401) {
                window.location.href = '/login';
                return;
            }
            const data = await response.json().catch(() => ({}));
            if (response.ok) {
                showMessage('Pedido ' + data.orderNumber + ': ' + data.statusLabel + ' · ' + data.paymentStatusLabel + '.', 'success');
                if (endpoint === 'ready') showUndo(data);
            } else {
                // Por ejemplo, otra persona ya cambió el pedido: el servidor responde 400/409 con el motivo.
                showMessage(data.message || 'No se pudo completar la acción (error ' + response.status + ').', 'error');
            }
        } catch (e) {
            showMessage('No hay conexión con el servidor.', 'error');
        } finally {
            busy = false;
            refresh();
        }
    }

    // "Deshacer" después de marcar Listo: un aviso abajo durante unos segundos por si fue un toque accidental.
    // El cambio ya quedó guardado; Deshacer llama a /undo-ready y el servidor valida que aún no se haya entregado.
    const UNDO_MS = 8000;
    let undoTimer = null;

    function hideUndo() {
        const toast = document.getElementById('undo-toast');
        if (toast) toast.remove();
        clearTimeout(undoTimer);
    }

    function showUndo(order) {
        hideUndo();
        const toast = el('div', 'undo-toast');
        toast.id = 'undo-toast';
        toast.setAttribute('role', 'status');
        toast.append(el('span', null, 'Pedido ' + order.orderNumber + ' · ' + order.customerName + ' marcado listo'));
        const button = el('button', 'btn undo-btn', 'Deshacer');
        button.type = 'button';
        button.addEventListener('click', async () => {
            button.disabled = true;
            busy = true;
            try {
                const response = await fetch('/api/orders/' + order.id + '/undo-ready', {
                    method: 'PATCH',
                    headers: Object.assign({ Accept: 'application/json' }, csrfHeaders())
                });
                const data = await response.json().catch(() => ({}));
                if (response.ok) showMessage('Pedido ' + data.orderNumber + ' volvió a En preparación.', 'success');
                else showMessage(data.message || 'No se pudo deshacer (error ' + response.status + ').', 'error');
            } catch (e) {
                showMessage('No hay conexión con el servidor.', 'error');
            } finally {
                busy = false;
                hideUndo();
                refresh();
            }
        });
        toast.append(button);
        document.body.append(toast);
        undoTimer = setTimeout(hideUndo, UNDO_MS);
    }

    // Botón "↻ Actualizar": fuerza la consulta sin esperar el refresco automático.
    const refreshButton = document.getElementById('refresh-now');
    if (refreshButton) {
        refreshButton.addEventListener('click', async () => {
            refreshButton.disabled = true;
            lastUpdate.textContent = 'Actualizando…';
            await refresh();
            refreshButton.disabled = false;
        });
    }

    refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
