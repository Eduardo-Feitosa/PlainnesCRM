ALTER TABLE tarefas
    ADD COLUMN status ENUM('pendente', 'em andamento', 'concluida') NOT NULL DEFAULT 'pendente' AFTER prazo;

UPDATE tarefas t
SET t.status = CASE
    WHEN NOT EXISTS (SELECT 1 FROM tarefamembro tm WHERE tm.tarefaId = t.id)
        THEN 'pendente'
    WHEN NOT EXISTS (SELECT 1 FROM tarefamembro tm WHERE tm.tarefaId = t.id
                       AND COALESCE(tm.statusAtribuicao, 'pendente') <> 'concluido')
        THEN 'concluida'
    WHEN EXISTS (SELECT 1 FROM tarefamembro tm WHERE tm.tarefaId = t.id
                   AND tm.statusAtribuicao IN ('aceito', 'concluido'))
        THEN 'em andamento'
    ELSE 'pendente'
END;
