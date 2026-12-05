ALTER TABLE venda DROP FOREIGN KEY venda_ibfk_2;
ALTER TABLE venda ADD CONSTRAINT venda_ibfk_2
    FOREIGN KEY (clienteId) REFERENCES cliente (id) ON DELETE RESTRICT;

ALTER TABLE itemvenda DROP FOREIGN KEY itemvenda_ibfk_2;
ALTER TABLE itemvenda ADD CONSTRAINT itemvenda_ibfk_2
    FOREIGN KEY (produtoId) REFERENCES produto (id) ON DELETE RESTRICT;

ALTER TABLE cliente DROP CHECK cliente_chk_1;
ALTER TABLE cliente ADD CONSTRAINT cliente_chk_1
    CHECK (sexo IN ('Masculino', 'Feminino', 'Outro'));
