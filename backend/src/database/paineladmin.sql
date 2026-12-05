ALTER TABLE usuario
  ADD COLUMN estadoBloqueio ENUM('desbloqueado','bloqueado') NOT NULL DEFAULT 'desbloqueado',
  ADD COLUMN motivoBloqueio VARCHAR(255) NULL,
  ADD COLUMN dataBloqueio   DATETIME     NULL,
  ADD COLUMN bloqueadoPorId INT          NULL,
  ADD CONSTRAINT fk_usuario_bloqueadopor
      FOREIGN KEY (bloqueadoPorId) REFERENCES usuario(id) ON DELETE SET NULL,
  ADD INDEX idx_usuario_estadobloqueio (estadoBloqueio);

ALTER TABLE notificacao
  ADD COLUMN assunto VARCHAR(120) NULL;

ALTER TABLE notificacao
  MODIFY COLUMN tipo ENUM(
    'convite_equipe','tarefa_atribuida','lead_dia','solicitacao_colaborador','aviso_admin'
  ) NOT NULL;
