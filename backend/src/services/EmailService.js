const nodemailer = require('nodemailer');
require('dotenv').config();

const MINUTOS_VALIDADE = 15;

let transporterPadrao = null;

const obterTransporter = () =>
{
    if (transporterPadrao) return transporterPadrao;

    transporterPadrao = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: Number(process.env.EMAIL_PORT || 587),
        secure: false,
        requireTLS: true,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD,
        },
        tls: {
            minVersion: 'TLSv1.2',
            rejectUnauthorized: true,
        },
    });

    return transporterPadrao;
};

const montarMensagem = (nome, senhaTemporaria) =>
{
    const saudacao = nome ? `Olá, ${nome}!` : 'Olá!';

    const texto =
        `${saudacao}\n\n` +
        `Recebemos um pedido de recuperação de senha da sua conta no PlainnessCRM.\n\n` +
        `Sua senha temporária é: ${senhaTemporaria}\n\n` +
        `Ela vale por ${MINUTOS_VALIDADE} minutos e só pode ser usada uma vez, ` +
        `na tela de recuperação de senha, para cadastrar a sua nova senha.\n\n` +
        `Sua senha atual continua valendo até você concluir a troca.\n` +
        `Se não foi você que pediu, ignore este email: nada foi alterado na sua conta.\n\n` +
        `Equipe PlainnessCRM`;

    const html =
        `<p>${saudacao}</p>` +
        `<p>Recebemos um pedido de recuperação de senha da sua conta no PlainnessCRM.</p>` +
        `<p>Sua senha temporária é: <strong>${senhaTemporaria}</strong></p>` +
        `<p>Ela vale por ${MINUTOS_VALIDADE} minutos e só pode ser usada uma vez, ` +
        `na tela de recuperação de senha, para cadastrar a sua nova senha.</p>` +
        `<p>Sua senha atual continua valendo até você concluir a troca.<br>` +
        `Se não foi você que pediu, ignore este email: nada foi alterado na sua conta.</p>` +
        `<p>Equipe PlainnessCRM</p>`;

    return { texto, html };
};

const servicoEmail =
{
    MINUTOS_VALIDADE,

    enviarSenhaTemporaria: async (destinatario, senhaTemporaria, nome, transporterInjetado = null) =>
    {
        const transporter = transporterInjetado || obterTransporter();
        const { texto, html } = montarMensagem(nome, senhaTemporaria);

        await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
            to: destinatario,
            subject: 'PlainnessCRM - Senha temporária de recuperação',
            text: texto,
            html: html,
        });
    },
};

module.exports = servicoEmail;
