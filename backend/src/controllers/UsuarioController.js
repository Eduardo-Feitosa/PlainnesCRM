const modeloUsuario = require('../models/Usuario');
const { gerarToken } = require('../config/jwt');
const Joi = require('joi');
const modeloSenhaTemporaria = require('../models/SenhaTemporaria');
const { gerarSenhaTemporaria } = require('../utils/gerarSenhaTemporaria');
const servicoEmail = require('../services/EmailService');
const { esquemaSenhaNova, esquemaSenhaExistente, SENHA_MAX } = require('../utils/regrasSenha');

const ROLES_VALIDOS = ['user', 'admin'];
function normalizarRole(valorBruto) {
  const s = (valorBruto == null ? '' : String(valorBruto)).trim().toLowerCase();
  if (ROLES_VALIDOS.includes(s)) return s;
  return null;
}

const gerarCodigoUnico = async () => {
  const MAX_TENTATIVAS = 10;

  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
    const codigo = Math.floor(10000 + Math.random() * 90000);

    const codigoDisponivel = await modeloUsuario.codigoJaExiste(codigo);
    if (!codigoDisponivel) {
      return codigo;
    }
  }

  throw new Error('Não foi possível gerar um código único. Tente novamente.');
};

const IDADE_MINIMA = 18;
const MENSAGEM_IDADE_MINIMA = 'Você deve ter pelo menos 18 anos para se cadastrar.';

const temIdadeMinima = (data) =>
{
    const nasc = new Date(data);
    if (Number.isNaN(nasc.getTime())) return false;
    const hoje = new Date();
    let idade = hoje.getFullYear() - nasc.getUTCFullYear();
    const antesDoAniversario =
        hoje.getMonth() < nasc.getUTCMonth() ||
        (hoje.getMonth() === nasc.getUTCMonth() && hoje.getDate() < nasc.getUTCDate());
    if (antesDoAniversario) idade -= 1;
    return idade >= IDADE_MINIMA;
};

const validarIdadeMinima = (valor, helpers) =>
    (temIdadeMinima(valor) ? valor : helpers.message(MENSAGEM_IDADE_MINIMA));

const esquemaCadastro = Joi.object
  ({
    nome: Joi.string().min(3).max(70).required(),
    nomeUser: Joi.string().max(15).required().messages({
      'string.max': 'Nome de usuário deve ter no máximo 15 caracteres',
      'any.required': 'Nome de usuário é obrigatório'
    }),
    email: Joi.string().email().required(),
    senha: esquemaSenhaNova('senha'),
    tipo: Joi.string().valid('PF', 'PJ').required(),
    tipoPerfil: Joi.string().valid('publico', 'privado').required().messages
      ({
        'any.only': 'Tipo de perfil deve ser publico ou privado',
        'any.required': 'Tipo de perfil é obrigatório',
      }),
    telefone: Joi.string().min(10).max(15).required(),
    setor: Joi.string().min(2).max(70).required(),
    cpf: Joi.string().length(11).when('tipo', { is: 'PF', then: Joi.required(), otherwise: Joi.allow(null, '') }),
    dataNascimento: Joi.date().custom(validarIdadeMinima).when('tipo', { is: 'PF', then: Joi.required(), otherwise: Joi.allow(null) }),
    funcao: Joi.string().min(2).max(70).when('tipo', { is: 'PF', then: Joi.required(), otherwise: Joi.forbidden().error(() => new Error('Função não é permitido para Pessoa Jurídica')) }),
    cnpj: Joi.string().length(14).when('tipo', { is: 'PJ', then: Joi.required(), otherwise: Joi.allow(null, '') }),
  });

const esquemaLogin =
  Joi.object
    ({
      email: Joi.string().email().required(),
      senha: esquemaSenhaExistente('senha'),
    });

const esquemaAtualizarDados = Joi.object
  ({
    nome: Joi.string().min(3).max(70).required(),
    email: Joi.string().email().max(70).required(),
    tipo: Joi.string().valid('PF', 'PJ').required(),
    tipoPerfil: Joi.string().valid('publico', 'privado').required().messages
      ({
        'any.only': 'Tipo de perfil deve ser publico ou privado',
        'any.required': 'Tipo de perfil é obrigatório',
      }),
    telefone: Joi.string().min(10).max(15).required(),
    setor: Joi.string().min(2).max(70).required(),
    cpf: Joi.string().length(11).when('tipo', { is: 'PF', then: Joi.required(), otherwise: Joi.allow(null, '') }),
    dataNascimento: Joi.date().custom(validarIdadeMinima).when('tipo', { is: 'PF', then: Joi.required(), otherwise: Joi.allow(null) }),
    funcao: Joi.string().min(2).max(70).when('tipo', { is: 'PF', then: Joi.required(), otherwise: Joi.forbidden().error(() => new Error('Função não é permitido para Pessoa Jurídica')) }),
    cnpj: Joi.string().length(14).when('tipo', { is: 'PJ', then: Joi.required(), otherwise: Joi.allow(null, '') }),
  });

const esquemaAtualizarSenha = Joi.object
  ({
    senhaAtual: esquemaSenhaExistente('senha atual'),
    novaSenha: esquemaSenhaNova('nova senha'),
    confirmacaoNovaSenha: esquemaSenhaExistente('confirmação da nova senha'),
  });

const esquemaRecuperarSenha = Joi.object
  ({
    email: Joi.string().email().max(70).required(),
  });

const esquemaRedefinirSenha = Joi.object
  ({
    email: Joi.string().email().max(70).required(),
    senhaTemporaria: Joi.string().max(SENHA_MAX).required(),
    novaSenha: esquemaSenhaNova('nova senha'),
    confirmacaoNovaSenha: Joi.string().valid(Joi.ref('novaSenha')).required()
      .messages({
        'any.only': 'A confirmação não confere com a nova senha.',
        'any.required': 'Campo confirmação da nova senha é obrigatório.',
        'string.empty': 'Campo confirmação da nova senha é obrigatório.',
      }),
  });

const MENSAGEM_RECUPERACAO_NEUTRA =
  'Se o email estiver cadastrado, enviaremos uma senha temporária para ele.';

const MENSAGEM_TEMPORARIA_INVALIDA = 'Senha temporária inválida ou expirada';

const MAX_SOLICITACOES_POR_JANELA = 3;

const cadastrar = async (req, res) => {
  try {
    const { error } = esquemaCadastro.validate(req.body);
    if (error) {
      return res.status(400).json({ erro: error.details[0].message });
    }

    let { nome, email, senha, tipo, tipoPerfil, telefone, setor, cpf, dataNascimento, funcao, cnpj, nomeUser } = req.body;

    if (tipo === 'PF') {
      cnpj = null;
    } else {
      cpf = null;
      dataNascimento = null;
      funcao = null;
    }

    if (await modeloUsuario.emailJaExiste(email)) {
      return res.status(400).json({ erro: 'Email já cadastrado' });
    }

    if (await modeloUsuario.nomeUserJaExiste(nomeUser)) {
      return res.status(400).json({ erro: 'voce nao pode escolher esse nome, realize o cadastro novamente' });
    }

    if (tipo === 'PF') {
      if (await modeloUsuario.cpfJaExiste(cpf)) {
        return res.status(400).json({ erro: 'CPF já cadastrado' });
      }
    } else {
      if (await modeloUsuario.cnpjJaExiste(cnpj)) {
        return res.status(400).json({ erro: 'CNPJ já cadastrado' });
      }
    }

    const codigoGerado = await gerarCodigoUnico();

    const id = await modeloUsuario.criar
      ({
        nome, email, senha, tipo, tipoPerfil, telefone, setor, cpf, dataNascimento, funcao, cnpj, codigo: codigoGerado, nomeUser
      });

    res.status(201).json
      ({
        mensagem: 'Usuário cadastrado com sucesso!',
        id: id,
        email: email,
        nome: nome
      });

  }
  catch (error) {
    console.error('❌ Erro no cadastro:', error);

    if (error && (error.code === 'ER_DUP_ENTRY' || error.errno === 1062)) {
      const sqlMsg = (error.sqlMessage || '').toString();
      if (/usuario\.email/i.test(sqlMsg)) {
        return res.status(400).json({ erro: 'Email já cadastrado' });
      }
      if (/cpf/i.test(sqlMsg)) {
        return res.status(400).json({ erro: 'CPF já cadastrado' });
      }
      if (/cnpj/i.test(sqlMsg)) {
        return res.status(400).json({ erro: 'CNPJ já cadastrado' });
      }
      if (/nomeUser/i.test(sqlMsg)) {
        return res.status(400).json({ erro: 'voce nao pode escolher esse nome, realize o cadastro novamente' });
      }
      return res.status(400).json({ erro: 'Dados duplicados no sistema' });
    }

    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
};

const logar = async (req, res) => {
  try {
    const { error } = esquemaLogin.validate(req.body);
    if (error) {
      return res.status(400).json({ erro: error.details[0].message });
    }

    const { email, senha } = req.body;

    const usuario = await modeloUsuario.buscarPorEmail(email);
    if (!usuario) {
      return res.status(401).json({ erro: 'Email ou senha inválidos' });
    }

    const senhaConfere = await modeloUsuario.compararSenha(senha, usuario.senha);
    if (!senhaConfere) {
      return res.status(401).json({ erro: 'Email ou senha inválidos' });
    }

    if (usuario.estadoBloqueio === 'bloqueado') {
      return res.status(403).json({
        erro: `Conta bloqueada: ${usuario.motivoBloqueio || 'entre em contato com o administrador'}`,
        contaBloqueada: true,
      });
    }

    const roleNormalizado = normalizarRole(usuario.role);
    if (!roleNormalizado) {
      console.warn(
        '⚠️ login bloqueado: usuário SEM role válida. id=' +
        usuario.id +
        ' email=' +
        usuario.email +
        ' roleBruto=' +
        usuario.role
      );
      return res.status(401).json({
        erro: 'Conta com perfil de acesso inválido. Contate o administrador ou atualize o cadastro diretamente no banco.',
        contaSemRole: true,
      });
    }

    const token = gerarToken
      ({
        id: usuario.id,
        email: usuario.email,
        nome: usuario.nome,
        tipo: usuario.tipo,
        role: roleNormalizado,
      });

    res.json
      ({
        token: token,
        usuario: {
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email,
          tipo: usuario.tipo,
          role: roleNormalizado,
          telefone: usuario.telefone,
          setor: usuario.setor,
          funcao: usuario.funcao,
          cpf: usuario.cpf || null,
          cnpj: usuario.cnpj || null,
          dataNascimento: usuario.dataNascimento || null,
          dataCadastro: usuario.dataCadastro || null,
          tipoPerfil: usuario.tipoPerfil || null,
          codigo: usuario.codigo || null,
        },
        mensagem: 'Login realizado com sucesso!'
      });

  } catch (error) {
    console.error('❌ Erro no login:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
};

const atualizarDados = async (req, res) => {
  try {
    const idUsuarioLogado = req.usuario.id;

    const { error } = esquemaAtualizarDados.validate(req.body);
    if (error) {
      return res.status(400).json({ erro: error.details[0].message });
    }

    let { nome, email, tipo, tipoPerfil, telefone, setor, cpf, dataNascimento, funcao, cnpj } = req.body;

    if (tipo === 'PF') {
      cnpj = null;
    } else {
      cpf = null;
      dataNascimento = null;
      funcao = null;
    }

    const usuario = await modeloUsuario.buscarPorId(idUsuarioLogado);
    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    if (await modeloUsuario.emailJaExiste(email, idUsuarioLogado)) {
      return res.status(400).json({ erro: 'Email já cadastrado por outro usuário' });
    }

    if (tipo === 'PF') {
      if (await modeloUsuario.cpfJaExiste(cpf, idUsuarioLogado)) {
        return res.status(400).json({ erro: 'CPF já cadastrado por outro usuário' });
      }
    }
    else {
      if (await modeloUsuario.cnpjJaExiste(cnpj, idUsuarioLogado)) {
        return res.status(400).json({ erro: 'CNPJ já cadastrado por outro usuário' });
      }
    }

    const atualizou = await modeloUsuario.atualizarDados(idUsuarioLogado,
      {
        nome, email, tipo, tipoPerfil, telefone, setor, cpf, dataNascimento, funcao, cnpj
      });

    if (!atualizou) {
      return res.status(500).json({ erro: 'Falha ao atualizar os dados' });
    }

    const usuarioAtualizado = await modeloUsuario.buscarPorId(idUsuarioLogado);

    const roleNormalizado = normalizarRole(usuarioAtualizado.role) || 'user';

    const novoToken = gerarToken
      ({
        id: usuarioAtualizado.id,
        email: usuarioAtualizado.email,
        nome: usuarioAtualizado.nome,
        tipo: usuarioAtualizado.tipo,
        role: roleNormalizado,
      });

    res.json
      ({
        mensagem: 'Dados atualizados com sucesso!',
        token: novoToken,
        usuario: {
          id: usuarioAtualizado.id,
          nome: usuarioAtualizado.nome,
          email: usuarioAtualizado.email,
          tipo: usuarioAtualizado.tipo,
          role: roleNormalizado,
          telefone: usuarioAtualizado.telefone,
          setor: usuarioAtualizado.setor,
          funcao: usuarioAtualizado.funcao,
          cpf: usuarioAtualizado.cpf || null,
          cnpj: usuarioAtualizado.cnpj || null,
          dataNascimento: usuarioAtualizado.dataNascimento || null,
          tipoPerfil: usuarioAtualizado.tipoPerfil || null,
          codigo: usuarioAtualizado.codigo || null,
        }
      });

  }
  catch (error) {
    console.error('❌ Erro ao atualizar dados do usuário:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
};

const atualizarSenha = async (req, res) => {
  try {
    const idUsuarioLogado = req.usuario.id;

    const { error } = esquemaAtualizarSenha.validate(req.body);
    if (error) {
      return res.status(400).json({ erro: error.details[0].message });
    }

    const { senhaAtual, novaSenha, confirmacaoNovaSenha } = req.body;

    if (novaSenha !== confirmacaoNovaSenha) {
      return res.status(400).json({ erro: 'Confirmação de nova senha não confere' });
    }

    if (senhaAtual === novaSenha) {
      return res.status(400).json({ erro: 'A nova senha deve ser diferente da senha atual' });
    }

    const usuario = await modeloUsuario.buscarPorId(idUsuarioLogado);
    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    const senhaAtualConfere = await modeloUsuario.compararSenha(senhaAtual, usuario.senha);
    if (!senhaAtualConfere) {
      return res.status(401).json({ erro: 'Senha atual incorreta' });
    }

    const atualizou = await modeloUsuario.atualizarSenha(idUsuarioLogado, novaSenha);

    if (!atualizou) {
      return res.status(500).json({ erro: 'Falha ao atualizar a senha' });
    }

    res.json
      ({
        mensagem: 'Senha atualizada com sucesso!'
      });

  }
  catch (error) {
    console.error('❌ Erro ao atualizar senha do usuário:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
};

const solicitarRecuperacaoSenha = async (req, res) => {
  try {
    const { error } = esquemaRecuperarSenha.validate(req.body);
    if (error) {
      return res.status(400).json({ erro: error.details[0].message });
    }

    const email = String(req.body.email).trim();

    const usuario = await modeloUsuario.buscarPorEmail(email);

    if (!usuario) {
      return res.json({ mensagem: MENSAGEM_RECUPERACAO_NEUTRA });
    }

    const solicitacoesRecentes = await modeloSenhaTemporaria.contarRecentesPorUsuario(
      usuario.id,
      servicoEmail.MINUTOS_VALIDADE
    );
    if (solicitacoesRecentes >= MAX_SOLICITACOES_POR_JANELA) {
      return res.status(429).json({
        erro: 'Muitas solicitações de recuperação. Aguarde alguns minutos e tente novamente.'
      });
    }

    const senhaTemporaria = gerarSenhaTemporaria();

    await modeloSenhaTemporaria.criar(
      usuario.id,
      senhaTemporaria,
      servicoEmail.MINUTOS_VALIDADE
    );

    try {
      await servicoEmail.enviarSenhaTemporaria(usuario.email, senhaTemporaria, usuario.nome);
    } catch (erroEmail) {
      console.error('❌ Falha ao enviar email de recuperação para o usuário id=' + usuario.id + ':', erroEmail.message);
    }

    res.json({ mensagem: MENSAGEM_RECUPERACAO_NEUTRA });

  } catch (error) {
    console.error('❌ Erro ao solicitar recuperação de senha:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
};

const redefinirSenhaComTemporaria = async (req, res) => {
  try {
    const { error } = esquemaRedefinirSenha.validate(req.body);
    if (error) {
      return res.status(400).json({ erro: error.details[0].message });
    }

    const email = String(req.body.email).trim();
    const { senhaTemporaria, novaSenha } = req.body;

    const usuario = await modeloUsuario.buscarPorEmail(email);
    if (!usuario) {
      return res.status(400).json({ erro: MENSAGEM_TEMPORARIA_INVALIDA });
    }

    const registro = await modeloSenhaTemporaria.buscarValidaPorUsuario(usuario.id);
    if (!registro) {
      return res.status(400).json({ erro: MENSAGEM_TEMPORARIA_INVALIDA });
    }

    const temporariaConfere = await modeloUsuario.compararSenha(senhaTemporaria, registro.senhaHash);
    if (!temporariaConfere) {
      await modeloSenhaTemporaria.registrarTentativa(registro.id);
      return res.status(400).json({ erro: MENSAGEM_TEMPORARIA_INVALIDA });
    }

    if (novaSenha === senhaTemporaria) {
      return res.status(400).json({ erro: 'A nova senha deve ser diferente da senha temporária' });
    }

    const igualAtual = await modeloUsuario.compararSenha(novaSenha, usuario.senha);
    if (igualAtual) {
      return res.status(400).json({ erro: 'A nova senha deve ser diferente da senha atual' });
    }

    const atualizou = await modeloUsuario.atualizarSenha(usuario.id, novaSenha);
    if (!atualizou) {
      return res.status(500).json({ erro: 'Falha ao atualizar a senha' });
    }

    await modeloSenhaTemporaria.marcarComoUsada(registro.id);

    res.json({ mensagem: 'Senha redefinida com sucesso!' });

  } catch (error) {
    console.error('❌ Erro ao redefinir senha com senha temporária:', error);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
};

module.exports = {
  cadastrar,
  logar,
  atualizarDados,
  atualizarSenha,
  solicitarRecuperacaoSenha,
  redefinirSenhaComTemporaria,
};
