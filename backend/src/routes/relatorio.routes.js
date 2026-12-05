const roteador = require('express').Router();
const RelatorioController = require('../controllers/RelatorioController');
const { autenticar } = require('../middlewares/auth');

roteador.use(autenticar);

roteador.get('/', RelatorioController.obter);
roteador.get('/previa-email', RelatorioController.previaEmail);
roteador.get('/preferencia', RelatorioController.obterPreferencia);
roteador.put('/preferencia', RelatorioController.salvarPreferencia);

module.exports = roteador;
