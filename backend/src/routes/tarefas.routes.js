const roteador = require('express').Router();
const { listar, buscarPorId, criar, atualizar, deletar, atualizarStatus } = require('../controllers/TarefaController');
const { autenticar } = require('../middlewares/auth');

roteador.use(autenticar);

roteador.get('/', listar);
roteador.post('/', criar);

roteador.get('/:id', buscarPorId);
roteador.put('/:id', atualizar);
roteador.delete('/:id', deletar);
roteador.put('/:id/status', atualizarStatus);

module.exports = roteador;
