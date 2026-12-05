const roteador = require('express').Router();
const { autenticar, apenasAdmin } = require('../middlewares/auth');
const {
    listarUsuarios,
    detalharUsuario,
    listarBloqueios,
    bloquearUsuario,
    desbloquearUsuario,
    notificarUsuarios,
} = require('../controllers/AdminController');

roteador.use(autenticar, apenasAdmin);

roteador.get('/usuarios', listarUsuarios);
roteador.get('/usuarios/:id', detalharUsuario);
roteador.get('/bloqueios', listarBloqueios);
roteador.patch('/usuarios/:id/bloquear', bloquearUsuario);
roteador.patch('/usuarios/:id/desbloquear', desbloquearUsuario);
roteador.post('/notificacoes', notificarUsuarios);

module.exports = roteador;
