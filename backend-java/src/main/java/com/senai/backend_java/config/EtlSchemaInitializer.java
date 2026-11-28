package com.senai.backend_java.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Garante que as tabelas compartilhadas com o serviço Python de ETL (upload_lote e estatistica_lote)
 * existam mesmo antes da primeira execução do ETL, evitando erro ao consultar o histórico ou o dashboard.
 */
@Component
public class EtlSchemaInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(EtlSchemaInitializer.class);

    private final JdbcTemplate jdbc;

    public EtlSchemaInitializer(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS upload_lote (
                    id                BIGSERIAL PRIMARY KEY,
                    arquivo_nome      VARCHAR(255) NOT NULL,
                    enviado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    status            VARCHAR(30)  NOT NULL DEFAULT 'PROCESSANDO',
                    total_linhas      INTEGER      NOT NULL DEFAULT 0,
                    linhas_validas    INTEGER      NOT NULL DEFAULT 0,
                    linhas_invalidas  INTEGER      NOT NULL DEFAULT 0,
                    linhas_com_aviso  INTEGER      NOT NULL DEFAULT 0,
                    mensagem          VARCHAR(500)
                )
            """);

            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS estatistica_lote (
                    id        BIGSERIAL PRIMARY KEY,
                    lote_id   BIGINT    NOT NULL UNIQUE REFERENCES upload_lote(id) ON DELETE CASCADE,
                    gerado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    resultado TEXT      NOT NULL
                )
            """);

            jdbc.execute("CREATE INDEX IF NOT EXISTS idx_upload_lote_enviado_em ON upload_lote(enviado_em DESC)");
        } catch (Exception e) {
            log.warn("Não foi possível verificar/criar tabelas auxiliares do ETL: {}", e.getMessage());
        }
    }
}
