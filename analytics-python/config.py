"""Configuração de acesso ao banco de dados PostgreSQL a partir do arquivo .env."""
import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy.engine import URL

# Carrega as variáveis definidas no arquivo .env desta pasta
load_dotenv(Path(__file__).resolve().parent / ".env")


def modo_dev() -> bool:
    """Indica se o serviço está rodando em modo de desenvolvimento local."""
    return os.getenv("ETL_DEV", "").strip().lower() in ("1", "true", "sim", "yes")


def _exigir_env(nome: str) -> str:
    valor = os.getenv(nome, "").strip()
    if not valor:
        raise RuntimeError(
            f"Variável de ambiente obrigatória '{nome}' não definida. "
            "Configure o .env ou defina ETL_DEV=1 para desenvolvimento local."
        )
    return valor


def database_url() -> URL:
    """Monta a URL de conexão do SQLAlchemy usando o driver psycopg."""
    if modo_dev():
        usuario = os.getenv("DB_USER", "cti")
        senha = os.getenv("DB_PASSWORD", "cti123")
        host = os.getenv("DB_HOST", "localhost")
        banco = os.getenv("DB_NAME", "data-wize")
        sslmode = os.getenv("DB_SSLMODE", "prefer")
    else:
        usuario = _exigir_env("DB_USER")
        senha = _exigir_env("DB_PASSWORD")
        host = _exigir_env("DB_HOST")
        banco = _exigir_env("DB_NAME")
        sslmode = os.getenv("DB_SSLMODE", "require")

    return URL.create(
        "postgresql+psycopg",
        username=usuario,
        password=senha,
        host=host,
        port=int(os.getenv("DB_PORT", "5432")),
        database=banco,
        query={"sslmode": sslmode},
    )
