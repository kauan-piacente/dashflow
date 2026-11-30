package com.senai.backend_java.controllers;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.senai.backend_java.config.ApiException;

/**
 * Tratamento GLOBAL de erros: converte exceções em respostas JSON padronizadas,
 * evitando que o front receba stack trace ou detalhes internos.
 */
@RestControllerAdvice
public class ErroHandler {
    private static final Logger log = LoggerFactory.getLogger(ErroHandler.class);

    /** Falha do @Valid em um DTO -> HTTP 400 com o primeiro campo inválido. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> tratarErroDto(MethodArgumentNotValidException e) {
        Map<String, String> corpo = new LinkedHashMap<>();
        corpo.put("mensagem", "Dados inválidos");
        var erro = e.getBindingResult().getFieldError();
        if (erro != null) {
            corpo.put("campo", erro.getField());
            corpo.put("erro", erro.getDefaultMessage());
        }
        return ResponseEntity.badRequest().body(corpo);
    }

    /** Falha de validação em parâmetros/listas (Spring 6 / Boot 4) -> HTTP 400. */
    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<Map<String, String>> tratarValidacaoMetodo(HandlerMethodValidationException e) {
        Map<String, String> corpo = new LinkedHashMap<>();
        corpo.put("mensagem", "Dados inválidos");
        return ResponseEntity.badRequest().body(corpo);
    }

    /** JSON malformado ou enum inválido -> HTTP 400. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> tratarJsonInvalido(HttpMessageNotReadableException e) {
        Map<String, String> corpo = new LinkedHashMap<>();
        corpo.put("mensagem", "Formato da requisição inválido.");
        return ResponseEntity.badRequest().body(corpo);
    }

    /** Tipo inválido em PathVariable/RequestParam (ex.: /uploads/abc) -> HTTP 400. */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> tratarTipoParametro(MethodArgumentTypeMismatchException e) {
        Map<String, String> corpo = new LinkedHashMap<>();
        corpo.put("mensagem", "Parâmetro inválido: " + e.getName());
        return ResponseEntity.badRequest().body(corpo);
    }

    /** Conflito de chave única (ex.: concorrência em cadastro/atualização de e-mail) -> HTTP 409. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> tratarConflitoIntegridade(DataIntegrityViolationException e) {
        Map<String, String> corpo = new LinkedHashMap<>();
        corpo.put("mensagem", "Registro em conflito com dados já existentes.");
        return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
    }

    /** Regra de negócio violada (lançada nos services) -> HTTP 400. */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> tratarRegraNegocio(IllegalArgumentException e) {
        Map<String, String> corpo = new LinkedHashMap<>();
        corpo.put("mensagem", "Regra de validação não atendida");
        corpo.put("erro", e.getMessage());
        return ResponseEntity.badRequest().body(corpo);
    }

    /** Erros de negócio explícitos (ApiException) -> usa o status HTTP configurado. */
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, String>> tratarApiException(ApiException e) {
        Map<String, String> corpo = new LinkedHashMap<>();
        corpo.put("mensagem", e.getMessage());
        return ResponseEntity.status(e.getStatus()).body(corpo);
    }

    /** Fallback seguro para exceções não mapeadas (repassa exceções de segurança ao Spring Security). */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> tratarErroGenerico(Exception e) {
        if (e instanceof AccessDeniedException ade) throw ade;
        if (e instanceof AuthenticationException ae) throw ae;
        log.error("Erro interno não tratado: {}", e.getMessage(), e);
        Map<String, String> corpo = new LinkedHashMap<>();
        corpo.put("mensagem", "Erro interno no servidor.");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(corpo);
    }
}
