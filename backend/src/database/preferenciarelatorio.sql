CREATE TABLE IF NOT EXISTS preferenciarelatorio (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  usuarioId       INT NOT NULL,
  ativo           TINYINT(1) NOT NULL DEFAULT 0,
  frequencia      ENUM('diario','semanal','mensal') NOT NULL DEFAULT 'diario',
  horaEnvio       TINYINT NOT NULL DEFAULT 8,
  diaSemana       TINYINT NULL,
  diaMes          TINYINT NULL,
  ultimoEnvioEm   DATETIME NULL,
  dataCriacao     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  dataAtualizacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_preferenciarelatorio_usuario (usuarioId),
  CONSTRAINT fk_preferenciarelatorio_usuario FOREIGN KEY (usuarioId)
    REFERENCES usuario(id) ON DELETE CASCADE
);
