package com.senai.backend_java.controllers;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.senai.backend_java.dto.UploadDTO.EnvioValidadasRequest;
import com.senai.backend_java.services.UploadService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/uploads")
public class UploadController {
  private final UploadService service;

  public UploadController(UploadService service) {
    this.service = service;
  }

  @PostMapping("/validadas")
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, Object> enviarValidadas(
      @Valid @RequestBody EnvioValidadasRequest pedido,
      Authentication authentication) {
    return service.receberValidadas(pedido, authentication);
  }

  @GetMapping("/saude")
  public Map<String, Object> saude() {
    return service.statusIntegracao();
  }

  @GetMapping("/lotes")
  public List<Map<String, Object>> listarLotes(Authentication authentication) {
    return service.listarLotes(authentication);
  }

  @GetMapping("/ultimo")
  public ResponseEntity<Map<String, Object>> buscarUltimo(Authentication authentication) {
    Map<String, Object> lote = service.buscarEstatisticaLote(null, authentication);
    if (lote == null) {
      return ResponseEntity.noContent().build();
    }
    return ResponseEntity.ok(lote);
  }

  @GetMapping("/{id}")
  public Map<String, Object> buscarPorId(@PathVariable Long id, Authentication authentication) {
    return service.buscarEstatisticaLote(id, authentication);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void remover(@PathVariable Long id, Authentication authentication) {
    service.removerLote(id, authentication);
  }
}
