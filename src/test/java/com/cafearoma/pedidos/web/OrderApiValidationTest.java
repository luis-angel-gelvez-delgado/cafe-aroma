package com.cafearoma.pedidos.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Validación de entrada con @Valid: los datos mal formados se rechazan en el controlador,
 * antes de llegar al servicio, con un 400 y el mismo formato de error de la API.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@WithMockUser(roles = "CAJA")
class OrderApiValidationTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void pedidoSinNombreDeClienteResponde400() throws Exception {
        crearPedido("{\"customerName\":\"   \",\"items\":[{\"productId\":8}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(
                        "El nombre del cliente es obligatorio: se usa para llamar el pedido."));
    }

    @Test
    void pedidoSinProductosResponde400() throws Exception {
        crearPedido("{\"customerName\":\"Ana\",\"items\":[]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El pedido debe tener al menos un producto."));
    }

    @Test
    void itemSinProductoResponde400() throws Exception {
        crearPedido("{\"customerName\":\"Ana\",\"items\":[{\"size\":\"MEDIANO\"}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Cada ítem debe indicar un producto del menú."));
    }

    @Test
    void nombreDemasiadoLargoResponde400() throws Exception {
        StringBuilder nombre = new StringBuilder();
        for (int i = 0; i < 61; i++) {
            nombre.append('a');
        }
        crearPedido("{\"customerName\":\"" + nombre + "\",\"items\":[{\"productId\":8}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El nombre del cliente admite máximo 60 caracteres."));
    }

    @Test
    void pagoSinEstadoResponde400() throws Exception {
        mvc.perform(patch("/api/orders/1/payment").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Debes indicar el estado del pago: PAGADO."));
    }

    @Test
    void pedidoValidoSeCrea() throws Exception {
        crearPedido("{\"customerName\":\"Ana\",\"items\":[{\"productId\":8}]}")
                .andExpect(status().isCreated());
    }

    private ResultActions crearPedido(String json) throws Exception {
        return mvc.perform(post("/api/orders").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
