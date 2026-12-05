const roteador = require('express').Router();
const {
  cadastrar,
  logar,
  solicitarRecuperacaoSenha,
  redefinirSenhaComTemporaria,
} = require('../controllers/UsuarioController');

roteador.post('/cadastrar', cadastrar);
roteador.post('/login', logar);

roteador.post('/recuperar-senha', solicitarRecuperacaoSenha);
roteador.post('/redefinir-senha', redefinirSenhaComTemporaria);

module.exports = roteador;
