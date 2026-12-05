ALTER TABLE cliente
    ADD COLUMN ultimaInteracao DATE NOT NULL DEFAULT (CURRENT_DATE) AFTER dataCadastramento;

UPDATE cliente c
SET c.ultimaInteracao = GREATEST(
    c.dataCadastramento,
    COALESCE((SELECT MAX(v.dataVenda) FROM venda v WHERE v.clienteId = c.id), c.dataCadastramento)
);
