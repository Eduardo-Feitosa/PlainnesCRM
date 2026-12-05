require('dotenv').config();
const app = require('../../app');
const pool = require('../../src/config/database');
const { gerarToken } = require('../../src/config/jwt');
const bcrypt = require('bcryptjs');

const criados = { usuarios: [] };
let sequencial = 0;
const marca = () =>
{
    sequencial += 1;
    const pid = (process.pid % 1000).toString().padStart(3, '0');
    const seq = (sequencial % 1000).toString().padStart(3, '0');
    return Date.now().toString().slice(-5) + pid + seq;
};

const subirServidor = () => new Promise((resolve) =>
{
    const servidor = app.listen(0, () =>
    {
        const porta = servidor.address().port;
        resolve({
            url: `http://127.0.0.1:${porta}`,
            fechar: () => new Promise((ok) => servidor.close(ok)),
        });
    });
});

const adicionarMembroAtivo = async (equipeId, usuarioId) =>
{
    await pool.query(
        `INSERT INTO equipemembro (equipeId, usuarioId, status, dataConvite, dataResposta)
         VALUES (?, ?, 'ativo', NOW(), NOW())`,
        [equipeId, usuarioId]
    );
};

const criarUsuario = async (sufixo, opcoes = {}) =>
{
    const { role = 'user', senha = null } = opcoes;
    const id9 = marca();
    const senhaGravada = senha ? await bcrypt.hash(senha, 10) : 'hash-teste';
    const email = `${sufixo}.${id9}@example.com`;

    const [resultado] = await pool.query(
        `INSERT INTO usuario (nome, email, senha, tipo, telefone, setor, cpf, role, codigo, tipoPerfil, nomeUser)
         VALUES (?, ?, ?, 'PF', '11999999999', 'Teste', ?, ?, ?, 'publico', ?)`,
        [
            `Teste ${sufixo}`,
            email,
            senhaGravada,
            id9.padStart(11, '0').slice(0, 11),
            role,
            Number(id9.slice(-6)),
            `${sufixo}${id9}`.slice(0, 45),
        ]
    );
    criados.usuarios.push(resultado.insertId);
    return { id: resultado.insertId, email, token: gerarToken({ id: resultado.insertId }) };
};

const criarEquipe = async (criadoPorId) =>
{
    const [resultado] = await pool.query(
        `INSERT INTO equipe (nome, descricao, criadoPor, dataCriacao) VALUES ('Equipe Teste', NULL, ?, NOW())`,
        [criadoPorId]
    );
    await adicionarMembroAtivo(resultado.insertId, criadoPorId);
    return resultado.insertId;
};

const criarCliente = async (usuarioId, dados = {}) =>
{
    const id9 = marca();
    const [resultado] = await pool.query(
        `INSERT INTO cliente (usuarioId, nome, telefone, email, sexo, statusCliente, dataCadastramento)
         VALUES (?, ?, ?, ?, 'Outro', ?, ?)`,
        [
            usuarioId,
            dados.nome || `Cliente ${id9}`,
            dados.telefone || '11988887777',
            dados.email || `cliente.${id9}@teste.local`,
            dados.statusCliente || 'Ativo',
            dados.dataCadastramento || '2026-01-10',
        ]
    );
    if (dados.diasSemInteracao !== undefined)
    {
        await pool.query(
            'UPDATE cliente SET ultimaInteracao = DATE_SUB(CURDATE(), INTERVAL ? DAY) WHERE id = ?',
            [dados.diasSemInteracao, resultado.insertId]
        );
    }
    return resultado.insertId;
};

const criarProduto = async (usuarioId, dados = {}) =>
{
    const [resultado] = await pool.query(
        `INSERT INTO produto (usuarioId, nome, nicho, valor, investimento, classificacaoPorPreco)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
            usuarioId,
            dados.nome || 'Produto Teste',
            dados.nicho || 'Geral',
            dados.valor ?? 100,
            dados.investimento ?? 40,
            dados.classificacaoPorPreco || 'medio',
        ]
    );
    return resultado.insertId;
};

const criarVenda = async (usuarioId, clienteId, dados = {}) =>
{
    const [resultado] = await pool.query(
        `INSERT INTO venda (usuarioId, clienteId, dataVenda, avaliacao, valorTotal, canal, statusVenda, quantidade)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            usuarioId,
            clienteId,
            dados.dataVenda || '2026-08-01',
            dados.avaliacao ?? null,
            dados.valorTotal ?? 100,
            dados.canal || null,
            dados.statusVenda || 'Concluída',
            dados.quantidade ?? 1,
        ]
    );
    return resultado.insertId;
};

const criarItemVenda = async (vendaId, produtoId, precoUnitario = 100, quantidade = 1) =>
{
    const [resultado] = await pool.query(
        'INSERT INTO itemvenda (vendaId, produtoId, quantidade, precoUnitario) VALUES (?, ?, ?, ?)',
        [vendaId, produtoId, quantidade, precoUnitario]
    );
    return resultado.insertId;
};

const limpar = async () =>
{
    if (criados.usuarios.length > 0)
    {
        const marcadores = criados.usuarios.map(() => '?').join(',');
        await pool.query(`DELETE FROM venda WHERE usuarioId IN (${marcadores})`, criados.usuarios);
        await pool.query(`DELETE FROM usuario WHERE id IN (${marcadores})`, criados.usuarios);
        criados.usuarios.length = 0;
    }
};

let poolEncerrado = false;
const encerrar = async () =>
{
    if (poolEncerrado) return;
    poolEncerrado = true;
    await pool.end();
};

module.exports = {
    subirServidor, criarUsuario, criarEquipe, adicionarMembroAtivo,
    criarCliente, criarProduto, criarVenda, criarItemVenda,
    limpar, encerrar,
};
