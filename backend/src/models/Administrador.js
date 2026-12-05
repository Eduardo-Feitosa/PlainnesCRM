const conexao = require('../config/database');

const COLUNAS_PUBLICAS = `
    u.id, u.nome, u.nomeUser, u.email, u.telefone, u.funcao, u.codigo,
    u.role, u.estadoBloqueio, u.dataBloqueio, u.motivoBloqueio
`;

const TIPO_AVISO_ADMIN = 'aviso_admin';

class Administrador
{
    static async listarUsuarios({ busca, status } = {})
    {
        const termo = (busca == null ? '' : String(busca)).trim();
        const condicoes = [];
        const parametros = [];

        if (termo)
        {
            const like = `%${termo}%`;
            const codigoNumerico = /^\d{1,10}$/.test(termo) ? Number(termo) : null;
            condicoes.push('(u.nome LIKE ? OR u.nomeUser LIKE ? OR u.email LIKE ? OR u.codigo = ?)');
            parametros.push(like, like, like, codigoNumerico);
        }

        if (status === 'ativo' || status === 'bloqueado')
        {
            condicoes.push('u.estadoBloqueio = ?');
            parametros.push(status === 'ativo' ? 'desbloqueado' : 'bloqueado');
        }

        const onde = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';

        const [linhas] = await conexao.query(
            `SELECT ${COLUNAS_PUBLICAS} FROM usuario u ${onde} ORDER BY u.nome ASC`,
            parametros
        );
        return linhas;
    }

    static async contarResumo()
    {
        const [linhas] = await conexao.query(
            `SELECT
                COUNT(*) AS total,
                SUM(estadoBloqueio = 'desbloqueado') AS ativas,
                SUM(estadoBloqueio = 'bloqueado')    AS bloqueadas
             FROM usuario`
        );
        const l = linhas[0] || {};
        return {
            total: Number(l.total || 0),
            ativas: Number(l.ativas || 0),
            bloqueadas: Number(l.bloqueadas || 0),
        };
    }

    static async buscarDetalhe(id)
    {
        const [linhas] = await conexao.query(
            `SELECT ${COLUNAS_PUBLICAS}, u.dataCadastro,
                    (SELECT e.nome
                       FROM equipemembro em
                       INNER JOIN equipe e ON e.id = em.equipeId
                      WHERE em.usuarioId = u.id AND em.status = 'ativo'
                      ORDER BY e.nome ASC
                      LIMIT 1) AS equipe
               FROM usuario u
              WHERE u.id = ?`,
            [id]
        );
        return linhas[0];
    }

    static async listarBloqueados()
    {
        const [linhas] = await conexao.query(
            `SELECT ${COLUNAS_PUBLICAS}, a.nome AS bloqueadoPorNome
               FROM usuario u
               LEFT JOIN usuario a ON a.id = u.bloqueadoPorId
              WHERE u.estadoBloqueio = 'bloqueado'
              ORDER BY u.dataBloqueio DESC`
        );
        return linhas;
    }

    static async bloquear(id, adminId, motivo)
    {
        const [resultado] = await conexao.query(
            `UPDATE usuario
                SET estadoBloqueio = 'bloqueado',
                    motivoBloqueio = ?,
                    dataBloqueio   = NOW(),
                    bloqueadoPorId = ?
              WHERE id = ?`,
            [motivo, adminId, id]
        );
        return resultado.affectedRows > 0;
    }

    static async desbloquear(id)
    {
        const [resultado] = await conexao.query(
            `UPDATE usuario
                SET estadoBloqueio = 'desbloqueado',
                    motivoBloqueio = NULL,
                    dataBloqueio   = NULL,
                    bloqueadoPorId = NULL
              WHERE id = ?`,
            [id]
        );
        return resultado.affectedRows > 0;
    }

    static async notificar(usuarioIds, assunto, mensagem)
    {
        const ids = Array.isArray(usuarioIds) ? usuarioIds : [];
        if (ids.length === 0) return 0;

        const marcadores = ids.map(() => '(?, ?, ?, ?, 0, NOW())').join(', ');
        const parametros = [];
        for (const id of ids)
        {
            parametros.push(id, TIPO_AVISO_ADMIN, assunto || null, mensagem);
        }

        const [resultado] = await conexao.query(
            `INSERT INTO notificacao (usuarioId, tipo, assunto, mensagem, lida, dataCriacao)
             VALUES ${marcadores}`,
            parametros
        );
        return resultado.affectedRows;
    }
}

module.exports = Administrador;
