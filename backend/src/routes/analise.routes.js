const roteador = require('express').Router();
const AnaliseController = require('../controllers/AnaliseController');
const { autenticar } = require('../middlewares/auth');

roteador.use(autenticar);

roteador.get('/geral', AnaliseController.getGeral);
roteador.get('/clientes', AnaliseController.getClientes);
roteador.get('/produtos', AnaliseController.getProdutos);
roteador.get('/vendas', AnaliseController.getVendas);

module.exports = roteador;
