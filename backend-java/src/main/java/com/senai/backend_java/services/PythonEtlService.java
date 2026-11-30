package com.senai.backend_java.services;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.senai.backend_java.config.ApiException;
import com.senai.backend_java.config.AppProperties;

import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Cliente HTTP responsável por encaminhar os lotes validados ao serviço de ETL em Python (FastAPI).
 */
@Component
public class PythonEtlService {
    private static final Logger log = LoggerFactory.getLogger(PythonEtlService.class);
    private static final int MAX_TENTATIVAS = 5;
    private static final int[] BACKOFF_SEGUNDOS = {3, 6, 10, 15};

    private final String etlUrl;
    private final String saudeUrl;
    private final String chave;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(30)).build();
    private final ObjectMapper json;

    public PythonEtlService(AppProperties props, ObjectMapper json) {
        String configurado = props.etl() == null || props.etl().url() == null || props.etl().url().isBlank()
                ? "http://localhost:8000/etl" : props.etl().url().trim();
        String baseUrl = configurado.replaceAll("/+$", "");
        if (baseUrl.endsWith("/etl")) {
            baseUrl = baseUrl.substring(0, baseUrl.length() - 4);
        }
        this.etlUrl = baseUrl + "/etl";
        this.saudeUrl = baseUrl + "/saude";
        this.chave = props.etl() == null || props.etl().key() == null ? "" : props.etl().key().trim();
        this.json = json;
    }

    /** Envia as linhas válidas para a API do Python e retorna a resposta processada. */
    public Map<String, Object> enviar(Long usuarioId, String arquivoNome, int recebidas, int invalidas, int comAviso,
                                      List<Map<String, Object>> linhas) {
        Map<String, Object> pedido = new LinkedHashMap<>();
        pedido.put("usuarioId", usuarioId);
        pedido.put("arquivoNome", arquivoNome);
        pedido.put("recebidas", recebidas);
        pedido.put("invalidas", invalidas);
        pedido.put("comAviso", comAviso);
        pedido.put("linhas", linhas);
        log.info("Enviando {} linhas ao Python: POST {}", linhas.size(), etlUrl);
        try {
            byte[] bodyBytes = json.writeValueAsBytes(pedido);
            String corpoResposta = chamarComRetry(bodyBytes);
            if (corpoResposta == null || corpoResposta.isBlank()) {
                return Map.of("ok", true);
            }
            return json.readValue(corpoResposta, new TypeReference<Map<String, Object>>() {});
        } catch (JacksonException e) {
            log.error("Erro ao serializar/ler JSON do ETL: {}", e.getMessage());
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno ao processar resposta do serviço de análise.");
        }
    }

    /** Verifica se a API FastAPI do serviço de análise Python está acessível (/saude). */
    public boolean estaOnline() {
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(saudeUrl))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> resp = http.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            return resp.statusCode() == 200;
        } catch (Exception e) {
            return false;
        }
    }

    private String chamarComRetry(byte[] bodyBytes) {
        IOException ultimaIo = null;
        int ultimoStatus = 0;

        for (int tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
            HttpRequest.Builder req = HttpRequest.newBuilder(URI.create(etlUrl))
                    .timeout(Duration.ofMinutes(5))
                    .header("Content-Type", "application/json; charset=utf-8")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(bodyBytes));
            if (!chave.isEmpty()) req.header("X-ETL-Key", chave);

            try {
                HttpResponse<String> resp = http.send(req.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                int status = resp.statusCode();
                if (status == 200) {
                    return resp.body();
                }
                String corpoLog = resp.body() == null ? "" : resp.body().replaceAll("\\s+", " ").trim();
                if (corpoLog.length() > 240) corpoLog = corpoLog.substring(0, 240) + "...";
                log.warn("ETL Python respondeu HTTP {} (tentativa {}/{}): {}", status, tentativa, MAX_TENTATIVAS, corpoLog);
                ultimoStatus = status;
                if (status == 502 || status == 503 || status == 504) {
                    if (tentativa < MAX_TENTATIVAS) {
                        aguardarBackoff(tentativa);
                        continue;
                    }
                    break;
                }
                if (status == 422) {
                    throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,
                            "Nenhuma linha válida restou após a limpeza estatística.");
                }
                throw new ApiException(HttpStatus.BAD_GATEWAY,
                        "O serviço de análise retornou um erro inesperado. Tente novamente em instantes.");
            } catch (IOException e) {
                ultimaIo = e;
                log.warn("Falha de conexão com ETL Python (tentativa {}/{}): {}", tentativa, MAX_TENTATIVAS, e.getMessage());
                if (tentativa < MAX_TENTATIVAS) {
                    aguardarBackoff(tentativa);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "A chamada ao serviço de análise foi interrompida.");
            }
        }

        if (ultimoStatus != 0) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "O serviço de análise está iniciando ou temporariamente indisponível. Tente novamente em alguns segundos.");
        }
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "Não foi possível conectar ao serviço de análise no momento. Tente novamente em instantes."
                        + (ultimaIo != null ? "" : ""));
    }

    private void aguardarBackoff(int tentativa) {
        int segundos = BACKOFF_SEGUNDOS[Math.min(tentativa - 1, BACKOFF_SEGUNDOS.length - 1)];
        try {
            Thread.sleep(segundos * 1000L);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "A chamada ao serviço de análise foi interrompida.");
        }
    }
}
