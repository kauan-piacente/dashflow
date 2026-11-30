package com.senai.backend_java.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Garante de forma idempotente que todas as tabelas e índices do Dashflow existam no PostgreSQL
 * antes do AdminInicial rodar e antes do primeiro upload no ETL.
 */
@Component
@Order(1)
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
                CREATE TABLE IF NOT EXISTS usuarios (
                    id          BIGSERIAL PRIMARY KEY,
                    nome        VARCHAR(120) NOT NULL,
                    email       VARCHAR(160) NOT NULL UNIQUE,
                    senha_hash  VARCHAR(255) NOT NULL,
                    matricula   VARCHAR(30),
                    turma       VARCHAR(60),
                    telefone    VARCHAR(30),
                    profile     VARCHAR(20)  NOT NULL DEFAULT 'USER',
                    status      VARCHAR(20)  NOT NULL DEFAULT 'PENDENTE',
                    criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """);
            jdbc.execute("ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS telefone VARCHAR(30)");

            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS token_recuperacao_senha (
                    id          BIGSERIAL PRIMARY KEY,
                    usuario_id  BIGINT       NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                    codigo_hash VARCHAR(255) NOT NULL,
                    expira_em   TIMESTAMP    NOT NULL,
                    usado       BOOLEAN      NOT NULL DEFAULT FALSE,
                    tentativas  INTEGER      NOT NULL DEFAULT 0,
                    criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """);
            jdbc.execute("ALTER TABLE token_recuperacao_senha ADD COLUMN IF NOT EXISTS tentativas INTEGER NOT NULL DEFAULT 0");

            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS upload_lote (
                    id                BIGSERIAL PRIMARY KEY,
                    usuario_id        BIGINT       REFERENCES usuarios(id) ON DELETE SET NULL,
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
            jdbc.execute("ALTER TABLE upload_lote ADD COLUMN IF NOT EXISTS usuario_id BIGINT REFERENCES usuarios(id) ON DELETE SET NULL");

            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS consultor (
                    id    BIGSERIAL PRIMARY KEY,
                    nome  VARCHAR(120) NOT NULL UNIQUE
                )
            """);

            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS segmento (
                    id    BIGSERIAL PRIMARY KEY,
                    nome  VARCHAR(40) NOT NULL UNIQUE
                )
            """);

            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS servico (
                    id    BIGSERIAL PRIMARY KEY,
                    nome  VARCHAR(120) NOT NULL UNIQUE
                )
            """);

            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS cliente (
                    id                BIGSERIAL PRIMARY KEY,
                    lote_id           BIGINT         NOT NULL REFERENCES upload_lote(id) ON DELETE CASCADE,
                    codigo_cti        VARCHAR(60)    NOT NULL,
                    nome              VARCHAR(255)   NOT NULL,
                    consultor_id      BIGINT         NOT NULL REFERENCES consultor(id),
                    segmento_id       BIGINT         NOT NULL REFERENCES segmento(id),
                    nivel             VARCHAR(5)     NOT NULL CHECK (nivel IN ('A', 'B', 'C')),
                    faturamento_anual NUMERIC(15, 2) NOT NULL,
                    cidade            VARCHAR(120),
                    uf                VARCHAR(2),
                    UNIQUE (lote_id, codigo_cti)
                )
            """);

            jdbc.execute("""
                CREATE TABLE IF NOT EXISTS contrato (
                    id               BIGSERIAL PRIMARY KEY,
                    cliente_id       BIGINT NOT NULL REFERENCES cliente(id) ON DELETE CASCADE,
                    servico_id       BIGINT NOT NULL REFERENCES servico(id),
                    data_contratacao DATE   NOT NULL,
                    UNIQUE (cliente_id, servico_id)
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

            jdbc.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_usuarios_email_lower ON usuarios (LOWER(email))");
            jdbc.execute("CREATE INDEX IF NOT EXISTS idx_token_rec_usuario ON token_recuperacao_senha(usuario_id)");
            jdbc.execute("CREATE INDEX IF NOT EXISTS idx_upload_lote_usuario ON upload_lote(usuario_id)");
            jdbc.execute("CREATE INDEX IF NOT EXISTS idx_cliente_lote ON cliente(lote_id)");
            jdbc.execute("CREATE INDEX IF NOT EXISTS idx_contrato_cliente ON contrato(cliente_id)");
            jdbc.execute("CREATE INDEX IF NOT EXISTS idx_upload_lote_enviado_em ON upload_lote(enviado_em DESC)");
        } catch (Exception e) {
            log.warn("Não foi possível verificar/criar tabelas do schema: {}", e.getMessage());
        }
    }
}
