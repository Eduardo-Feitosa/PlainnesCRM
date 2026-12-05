ALTER TABLE itemvenda
    ADD COLUMN quantidade INT NOT NULL DEFAULT 1 AFTER produtoId,
    ADD CONSTRAINT itemvenda_chk_quantidade CHECK (quantidade >= 1);
