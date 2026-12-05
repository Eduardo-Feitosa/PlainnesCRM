const Joi = require('joi');
const RelatorioService = require('../services/RelatorioService');
const RelatorioEmailService = require('../services/RelatorioEmailService');
const modeloPreferencia = require('../models/PreferenciaRelatorio');

const esquemaPreferencia = Joi.object({
    ativo: Joi.boolean().required(),
    frequencia: Joi.string().valid('diario', 'semanal', 'mensal').required().messages({
        'any.only': 'Frequência deve ser diario, semanal ou mensal',
    }),
    horaEnvio: Joi.number().integer().min(0).max(23).required().messages({
        'number.min': 'Hora de envio deve ficar entre 0 e 23',
        'number.max': 'Hora de envio deve ficar entre 0 e 23',
    }),
    diaSemana: Joi.number().integer().min(1).max(7).allow(null)
        .when('frequencia', { is: 'semanal', then: Joi.required() })
        .messages({ 'any.required': 'Escolha o dia da semana para o envio semanal' }),
    diaMes: Joi.number().integer().min(1).max(28).allow(null)
        .when('frequencia', { is: 'mensal', then: Joi.required() })
        .messages({ 'any.required': 'Escolha o dia do mês para o envio mensal' }),
});

const responderErro = (res, contexto, erro) =>
{
    console.error(`[RelatorioController.${contexto}] erro:`, erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
};

const RelatorioController =
{
    obter: async (req, res) =>
    {
        try
        {
            const relatorio = await RelatorioService.montarRelatorio(req.usuario.id, {
                nome: req.usuario.nome,
                email: req.usuario.email,
            });
            return res.status(200).json(relatorio);
        }
        catch (e)
        {
            return responderErro(res, 'obter', e);
        }
    },

    previaEmail: async (req, res) =>
    {
        try
        {
            const relatorio = await RelatorioService.montarRelatorio(req.usuario.id, {
                nome: req.usuario.nome,
                email: req.usuario.email,
            });

            return res.status(200).json({
                temAlertas: relatorio.alertas.length > 0,
                envioAtivo: RelatorioEmailService.envioAtivo(),
                html: RelatorioEmailService.montarHtml(relatorio),
                texto: RelatorioEmailService.montarTexto(relatorio),
            });
        }
        catch (e)
        {
            return responderErro(res, 'previaEmail', e);
        }
    },

    obterPreferencia: async (req, res) =>
    {
        try
        {
            const preferencia = await modeloPreferencia.buscarPorUsuario(req.usuario.id);
            return res.status(200).json(preferencia);
        }
        catch (e)
        {
            return responderErro(res, 'obterPreferencia', e);
        }
    },

    salvarPreferencia: async (req, res) =>
    {
        try
        {
            const { error, value } = esquemaPreferencia.validate(req.body);
            if (error)
            {
                return res.status(400).json({ erro: error.details[0].message });
            }

            const preferencia = await modeloPreferencia.salvar(req.usuario.id, value);

            return res.status(200).json({
                mensagem: preferencia.ativo
                    ? 'Notificações do relatório ativadas.'
                    : 'Notificações do relatório desativadas.',
                preferencia,
            });
        }
        catch (e)
        {
            return responderErro(res, 'salvarPreferencia', e);
        }
    },
};

module.exports = RelatorioController;
