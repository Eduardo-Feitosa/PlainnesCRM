const conexao = require('../config/database');

const FREQUENCIAS = ['diario', 'semanal', 'mensal'];

const PADRAO = {
    ativo: false,
    frequencia: 'diario',
    horaEnvio: 8,
    diaSemana: null,
    diaMes: null,
    ultimoEnvioEm: null,
};

const inteiroOuNulo = (valor) =>
{
    if (valor === null || valor === undefined || valor === '') return null;
    const n = Number(valor);
    return Number.isFinite(n) ? Math.trunc(n) : null;
};

const mapear = (linha) => ({
    usuarioId: Number(linha.usuarioId),
    ativo: Number(linha.ativo) === 1,
    frequencia: FREQUENCIAS.includes(linha.frequencia) ? linha.frequencia : 'diario',
    horaEnvio: Number(linha.horaEnvio),
    diaSemana: linha.diaSemana === null ? null : Number(linha.diaSemana),
    diaMes: linha.diaMes === null ? null : Number(linha.diaMes),
    ultimoEnvioEm: linha.ultimoEnvioEm || null,
});

const modeloPreferenciaRelatorio =
{
    FREQUENCIAS,
    PADRAO,

    buscarPorUsuario: async (usuarioId) =>
    {
        const [linhas] = await conexao.query(
            'SELECT * FROM preferenciarelatorio WHERE usuarioId = ?',
            [usuarioId]
        );
        if (!linhas[0]) return { usuarioId: Number(usuarioId), ...PADRAO };
        return mapear(linhas[0]);
    },

    salvar: async (usuarioId, dados) =>
    {
        const ativo = dados.ativo ? 1 : 0;
        const frequencia = FREQUENCIAS.includes(dados.frequencia) ? dados.frequencia : 'diario';
        const horaEnvio = inteiroOuNulo(dados.horaEnvio) ?? 8;
        const diaSemana = frequencia === 'semanal' ? inteiroOuNulo(dados.diaSemana) : null;
        const diaMes = frequencia === 'mensal' ? inteiroOuNulo(dados.diaMes) : null;

        await conexao.query(
            `INSERT INTO preferenciarelatorio (usuarioId, ativo, frequencia, horaEnvio, diaSemana, diaMes)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                ativo = VALUES(ativo),
                frequencia = VALUES(frequencia),
                horaEnvio = VALUES(horaEnvio),
                diaSemana = VALUES(diaSemana),
                diaMes = VALUES(diaMes)`,
            [usuarioId, ativo, frequencia, horaEnvio, diaSemana, diaMes]
        );

        return modeloPreferenciaRelatorio.buscarPorUsuario(usuarioId);
    },

    listarAtivas: async () =>
    {
        const [linhas] = await conexao.query(
            `SELECT p.*, u.nome AS usuarioNome, u.email AS usuarioEmail
               FROM preferenciarelatorio p
               INNER JOIN usuario u ON u.id = p.usuarioId
              WHERE p.ativo = 1`
        );
        return linhas.map((l) => ({
            ...mapear(l),
            usuarioNome: l.usuarioNome,
            usuarioEmail: l.usuarioEmail,
        }));
    },

    marcarEnvio: async (usuarioId, quando) =>
    {
        const [resultado] = await conexao.query(
            'UPDATE preferenciarelatorio SET ultimoEnvioEm = ? WHERE usuarioId = ?',
            [quando instanceof Date ? quando : new Date(), usuarioId]
        );
        return resultado.affectedRows > 0;
    },
};

module.exports = modeloPreferenciaRelatorio;
