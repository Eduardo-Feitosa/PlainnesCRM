CREATE TABLE IF NOT EXISTS senhatemporaria (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  usuarioId     INT NOT NULL,
  senhaHash     VARCHAR(255) NOT NULL,
  dataExpiracao DATETIME NOT NULL,
  tentativas    INT NOT NULL DEFAULT 0,
  usadaEm       DATETIME NULL,
  dataCriacao   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_senhatemp_usuario FOREIGN KEY (usuarioId)
    REFERENCES Usuario(id) ON DELETE CASCADE,
  INDEX idx_senhatemp_usuario (usuarioId)
);
