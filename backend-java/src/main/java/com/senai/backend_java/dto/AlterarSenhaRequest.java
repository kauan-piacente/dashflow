package com.senai.backend_java.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record AlterarSenhaRequest(
    @NotBlank(message = "Informe a senha atual.")
    String senhaAtual,

    @NotBlank(message = "Informe a nova senha.")
    @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$", message = "Use de 8 a 72 caracteres com letras e números")
    String novaSenha
) {}
