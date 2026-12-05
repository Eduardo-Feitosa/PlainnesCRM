const Joi = require('joi');

const SENHA_MIN = 15;
const SENHA_MAX = 64;

const TEM_LETRA = /\p{L}/u;
const TEM_NUMERO = /\d/;

const MENSAGEM_REGRA_SENHA =
    'A senha deve ter de 15 a 64 caracteres e conter ao menos uma letra e um número.';

const senhaAtendeRegra = (senha) =>
    typeof senha === 'string'
    && senha.length >= SENHA_MIN
    && senha.length <= SENHA_MAX
    && TEM_LETRA.test(senha)
    && TEM_NUMERO.test(senha);

const esquemaSenhaNova = (rotulo = 'senha') =>
    Joi.string()
        .min(SENHA_MIN)
        .max(SENHA_MAX)
        .pattern(TEM_LETRA, 'letra')
        .pattern(TEM_NUMERO, 'numero')
        .required()
        .messages({
            'any.required': `Campo ${rotulo} é obrigatório.`,
            'string.empty': `Campo ${rotulo} é obrigatório.`,
            'string.min': MENSAGEM_REGRA_SENHA,
            'string.max': MENSAGEM_REGRA_SENHA,
            'string.pattern.name': MENSAGEM_REGRA_SENHA,
        });

const esquemaSenhaExistente = (rotulo = 'senha') =>
    Joi.string()
        .max(SENHA_MAX)
        .required()
        .messages({
            'any.required': `Campo ${rotulo} é obrigatório.`,
            'string.empty': `Campo ${rotulo} é obrigatório.`,
            'string.max': `Campo ${rotulo} excede o tamanho permitido.`,
        });

module.exports = {
    SENHA_MIN,
    SENHA_MAX,
    MENSAGEM_REGRA_SENHA,
    senhaAtendeRegra,
    esquemaSenhaNova,
    esquemaSenhaExistente,
};
