const cors = require('cors');

const ORIGENS_PADRAO = ['http://localhost:5173', 'http://127.0.0.1:5173'];

const origensPermitidas = (valor) =>
{
    const lista = String(valor || '')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean);
    return lista.length ? lista : ORIGENS_PADRAO;
};

const middlewareCors = () => cors({ origin: origensPermitidas(process.env.CORS_ORIGIN) });

module.exports = { origensPermitidas, middlewareCors, ORIGENS_PADRAO };
