const roteador = require('express').Router();
const { autenticar } = require('../middlewares/auth');
const { atualizarDados, atualizarSenha } = require('../controllers/UsuarioController');

roteador.put('/perfil', autenticar, atualizarDados);
roteador.put('/senha', autenticar, atualizarSenha);

module.exports = roteador;
