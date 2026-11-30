package com.senai.backend_java.controllers;

import java.security.Principal;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.senai.backend_java.config.ApiException;
import com.senai.backend_java.dto.AlterarSenhaRequest;
import com.senai.backend_java.dto.AtualizarPerfilRequest;
import com.senai.backend_java.dto.CadastroRequest;
import com.senai.backend_java.dto.LoginRequest;
import com.senai.backend_java.dto.LoginResponse;
import com.senai.backend_java.dto.RedefinirSenhaRequest;
import com.senai.backend_java.dto.SolicitarRecuperacaoRequest;
import com.senai.backend_java.dto.UsuarioResponse;
import com.senai.backend_java.models.Usuario;
import com.senai.backend_java.repositories.UsuarioRepository;
import com.senai.backend_java.services.AuthService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class AuthController {
  private final AuthService service;
  private final UsuarioRepository repository;

  public AuthController(AuthService service, UsuarioRepository repository) {
    this.service = service;
    this.repository = repository;
  }

  @PostMapping("/auth/cadastro")
  @ResponseStatus(HttpStatus.CREATED)
  public UsuarioResponse cadastrar(@Valid @RequestBody CadastroRequest dados) {
    return service.cadastrar(dados);
  }

  @PostMapping("/auth/login")
  public LoginResponse login(@Valid @RequestBody LoginRequest dados) {
    return service.entrar(dados);
  }

  @PostMapping("/auth/esqueci-senha")
  public Map<String, Object> esqueciSenha(@Valid @RequestBody SolicitarRecuperacaoRequest dados) {
    return service.solicitarRecuperacao(dados.email());
  }

  @PostMapping("/auth/redefinir-senha")
  public Map<String, String> redefinirSenha(@Valid @RequestBody RedefinirSenhaRequest dados) {
    return service.redefinirSenha(dados);
  }

  @GetMapping("/auth/me")
  public UsuarioResponse me(Authentication authentication) {
    if (authentication != null && authentication.getDetails() instanceof Usuario u) {
      return UsuarioResponse.de(u);
    }
    String email = authentication != null ? authentication.getName() : "";
    Usuario user = repository.findByEmailIgnoreCase(email)
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sessão inválida. Entre novamente."));
    return UsuarioResponse.de(user);
  }

  @PutMapping("/auth/me")
  public LoginResponse atualizarMe(Principal principal, @Valid @RequestBody AtualizarPerfilRequest dados) {
    return service.atualizarPerfil(principal.getName(), dados);
  }

  @PutMapping("/auth/senha")
  public Map<String, String> alterarSenha(Principal principal, @Valid @RequestBody AlterarSenhaRequest dados) {
    return service.alterarSenha(principal.getName(), dados);
  }

  @GetMapping("/public")
  public Map<String, String> publico() {
    return Map.of("mensagem", "Rota pública");
  }
}
