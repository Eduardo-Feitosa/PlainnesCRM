ALTER TABLE venda
    MODIFY COLUMN statusVenda ENUM('Pendente', 'Em Andamento', 'Concluída', 'Cancelada')
    NOT NULL DEFAULT 'Pendente';

ALTER TABLE produto
    MODIFY COLUMN classificacaoPorPreco ENUM('baixo', 'medio', 'alto') NULL DEFAULT NULL;
