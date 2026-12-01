package com.cafearoma.pedidos.dto;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Tiempo de espera que se muestra en los tableros de cocina y caja. */
class OrderResponseTest {

    private static final LocalDateTime CREADO = LocalDateTime.of(2026, 12, 1, 9, 0, 0);

    @Test
    void cuentaMinutosCompletos() {
        assertEquals(0, OrderResponse.minutesBetween(CREADO, CREADO.plusSeconds(59)));
        assertEquals(7, OrderResponse.minutesBetween(CREADO, CREADO.plusMinutes(7).plusSeconds(30)));
        assertEquals(75, OrderResponse.minutesBetween(CREADO, CREADO.plusHours(1).plusMinutes(15)));
    }

    @Test
    void nuncaDaNegativoNiFallaSinFecha() {
        assertEquals(0, OrderResponse.minutesBetween(CREADO, CREADO.minusMinutes(3)));
        assertEquals(0, OrderResponse.minutesBetween(null, CREADO));
    }
}
