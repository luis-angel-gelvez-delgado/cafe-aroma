package com.cafearoma.pedidos.dto;

import com.cafearoma.pedidos.model.CustomerOrder;
import com.cafearoma.pedidos.model.OrderStatus;
import com.cafearoma.pedidos.model.PaymentStatus;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * Pedido tal como lo ven la API y la pantalla.
 * nextStatus y las banderas de acciones (canPay, cancellable, canTake, canMarkReady, canDeliver)
 * salen del modelo, así la interfaz no repite las reglas: solo muestra los botones permitidos.
 */
public final class OrderResponse {

    private final Long id;
    private final String orderNumber;
    private final String customerName;
    private final OrderStatus status;
    private final String statusLabel;
    private final PaymentStatus paymentStatus;
    private final String paymentStatusLabel;
    private final boolean paid;
    private final BigDecimal total;
    private final LocalDateTime createdAt;
    private final List<OrderItemResponse> items;
    private final OrderStatus nextStatus;
    private final String nextStatusLabel;
    private final boolean cancellable;
    private final boolean canPay;
    private final boolean canTake;
    private final boolean canMarkReady;
    private final boolean canDeliver;

    public OrderResponse(Long id, String orderNumber, String customerName, OrderStatus status, String statusLabel,
                         PaymentStatus paymentStatus, String paymentStatusLabel, boolean paid, BigDecimal total,
                         LocalDateTime createdAt, List<OrderItemResponse> items, OrderStatus nextStatus,
                         String nextStatusLabel, boolean cancellable, boolean canPay, boolean canTake,
                         boolean canMarkReady, boolean canDeliver) {
        this.id = id;
        this.orderNumber = orderNumber;
        this.customerName = customerName;
        this.status = status;
        this.statusLabel = statusLabel;
        this.paymentStatus = paymentStatus;
        this.paymentStatusLabel = paymentStatusLabel;
        this.paid = paid;
        this.total = total;
        this.createdAt = createdAt;
        this.items = items;
        this.nextStatus = nextStatus;
        this.nextStatusLabel = nextStatusLabel;
        this.cancellable = cancellable;
        this.canPay = canPay;
        this.canTake = canTake;
        this.canMarkReady = canMarkReady;
        this.canDeliver = canDeliver;
    }

    public static OrderResponse from(CustomerOrder order) {
        OrderStatus status = order.getStatus();
        OrderStatus next = status.nextStep();
        return new OrderResponse(
                order.getId(),
                "#" + String.format("%04d", order.getId()),
                order.getCustomerName(),
                status,
                status.getLabel(),
                order.getPaymentStatus(),
                order.getPaymentStatus().getLabel(),
                order.isPaid(),
                order.getTotal(),
                order.getCreatedAt(),
                order.getItems().stream().map(OrderItemResponse::from).collect(Collectors.toList()),
                next,
                next == null ? null : next.getLabel(),
                order.canBeCancelled(),
                order.canBePaid(),
                order.canBeTaken(),
                order.canBeMarkedReady(),
                order.canBeDelivered());
    }

    public Long getId() {
        return id;
    }

    public String getOrderNumber() {
        return orderNumber;
    }

    public String getCustomerName() {
        return customerName;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public String getStatusLabel() {
        return statusLabel;
    }

    public PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public String getPaymentStatusLabel() {
        return paymentStatusLabel;
    }

    public boolean isPaid() {
        return paid;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    /**
     * Minutos que lleva el pedido desde que se registró, calculados con el reloj del servidor
     * (no con el del PC de cocina, que puede estar desfasado). Sale en el JSON como "minutesWaiting".
     */
    public long getMinutesWaiting() {
        return minutesBetween(createdAt, LocalDateTime.now());
    }

    static long minutesBetween(LocalDateTime from, LocalDateTime to) {
        if (from == null || to == null || to.isBefore(from)) {
            return 0;
        }
        return Duration.between(from, to).toMinutes();
    }

    public List<OrderItemResponse> getItems() {
        return items;
    }

    public OrderStatus getNextStatus() {
        return nextStatus;
    }

    public String getNextStatusLabel() {
        return nextStatusLabel;
    }

    public boolean isCancellable() {
        return cancellable;
    }

    public boolean isCanPay() {
        return canPay;
    }

    public boolean isCanTake() {
        return canTake;
    }

    public boolean isCanMarkReady() {
        return canMarkReady;
    }

    public boolean isCanDeliver() {
        return canDeliver;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof OrderResponse)) return false;
        OrderResponse that = (OrderResponse) o;
        return paid == that.paid && cancellable == that.cancellable && canPay == that.canPay
                && canTake == that.canTake && canMarkReady == that.canMarkReady && canDeliver == that.canDeliver
                && Objects.equals(id, that.id)
                && Objects.equals(orderNumber, that.orderNumber) && Objects.equals(customerName, that.customerName)
                && status == that.status && Objects.equals(statusLabel, that.statusLabel)
                && paymentStatus == that.paymentStatus && Objects.equals(paymentStatusLabel, that.paymentStatusLabel)
                && Objects.equals(total, that.total) && Objects.equals(createdAt, that.createdAt)
                && Objects.equals(items, that.items) && nextStatus == that.nextStatus
                && Objects.equals(nextStatusLabel, that.nextStatusLabel);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, orderNumber, customerName, status, statusLabel, paymentStatus, paymentStatusLabel,
                paid, total, createdAt, items, nextStatus, nextStatusLabel, cancellable, canPay, canTake, canMarkReady,
                canDeliver);
    }
}
