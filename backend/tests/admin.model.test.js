const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const { criarUsuario, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

test('fixture criarUsuario aceita role e senha', async (t) =>
{
    t.after(async () => { await limpar(); });

    const comum = await criarUsuario('fix-comum');
    const admin = await criarUsuario('fix-admin', { role: 'admin', senha: 'Senha@123' });

    const [linhas] = await pool.query(
        'SELECT id, role, senha, estadoBloqueio FROM usuario WHERE id IN (?, ?)',
        [comum.id, admin.id]
    );
    const doComum = linhas.find((l) => l.id === comum.id);
    const doAdmin = linhas.find((l) => l.id === admin.id);

    assert.strictEqual(doComum.role, 'user');
    assert.strictEqual(doAdmin.role, 'admin');

    assert.strictEqual(doComum.estadoBloqueio, 'desbloqueado');

    assert.strictEqual(doComum.senha, 'hash-teste');
    assert.ok(doAdmin.senha.startsWith('$2'), 'senha deveria ser hash bcrypt');

    assert.ok(admin.email.endsWith('@example.com'));
});

const Administrador = require('../src/models/Administrador');

test('listarUsuarios filtra por busca e por status', async (t) =>
{
    t.after(async () => { await limpar(); });

    const alvo = await criarUsuario('adm-alvo');
    const outro = await criarUsuario('adm-outro');

    await pool.query(
        `UPDATE usuario SET estadoBloqueio = 'bloqueado', motivoBloqueio = 'Uso indevido',
         dataBloqueio = NOW() WHERE id = ?`,
        [alvo.id]
    );

    const todos = await Administrador.listarUsuarios({});
    const idsTodos = todos.map((l) => l.id);
    assert.ok(idsTodos.includes(alvo.id));
    assert.ok(idsTodos.includes(outro.id));

    const bloqueados = await Administrador.listarUsuarios({ status: 'bloqueado' });
    const idsBloq = bloqueados.map((l) => l.id);
    assert.ok(idsBloq.includes(alvo.id));
    assert.ok(!idsBloq.includes(outro.id), 'usuario ativo nao pode vir no filtro bloqueado');

    const ativos = await Administrador.listarUsuarios({ status: 'ativo' });
    assert.ok(!ativos.map((l) => l.id).includes(alvo.id));

    const porBusca = await Administrador.listarUsuarios({ busca: 'adm-alvo' });
    assert.ok(porBusca.map((l) => l.id).includes(alvo.id));
    assert.ok(!porBusca.map((l) => l.id).includes(outro.id));
});

test('nenhuma leitura devolve senha, cpf ou cnpj', async (t) =>
{
    t.after(async () => { await limpar(); });

    const usuario = await criarUsuario('adm-privacidade');
    await pool.query(`UPDATE usuario SET estadoBloqueio = 'bloqueado', dataBloqueio = NOW() WHERE id = ?`, [usuario.id]);

    const proibidas = ['senha', 'cpf', 'cnpj'];
    const lista = await Administrador.listarUsuarios({});
    const detalhe = await Administrador.buscarDetalhe(usuario.id);
    const bloqueados = await Administrador.listarBloqueados();

    for (const chave of proibidas)
    {
        assert.ok(!(chave in lista[0]), `listarUsuarios vazou ${chave}`);
        assert.ok(!(chave in detalhe), `buscarDetalhe vazou ${chave}`);
        assert.ok(!(chave in bloqueados[0]), `listarBloqueados vazou ${chave}`);
    }
});

test('contarResumo soma total, ativas e bloqueadas', async (t) =>
{
    t.after(async () => { await limpar(); });

    const a = await criarUsuario('adm-resumo-a');
    await criarUsuario('adm-resumo-b');
    await pool.query(`UPDATE usuario SET estadoBloqueio = 'bloqueado', dataBloqueio = NOW() WHERE id = ?`, [a.id]);

    const lerConsistente = async () =>
    {
        for (let tentativa = 0; tentativa < 5; tentativa += 1)
        {
            const resumo = await Administrador.contarResumo();
            const [linhas] = await pool.query(
                'SELECT estadoBloqueio, COUNT(*) AS n FROM usuario GROUP BY estadoBloqueio'
            );
            const porEstado = { desbloqueado: 0, bloqueado: 0 };
            for (const linha of linhas) porEstado[linha.estadoBloqueio] = Number(linha.n);

            if (resumo.total === porEstado.desbloqueado + porEstado.bloqueado)
            {
                return { resumo, porEstado };
            }
        }
        throw new Error('o banco mudou em todas as tentativas — rode a suite sem carga concorrente');
    };

    const { resumo, porEstado } = await lerConsistente();

    assert.strictEqual(resumo.ativas, porEstado.desbloqueado);
    assert.strictEqual(resumo.bloqueadas, porEstado.bloqueado);
    assert.strictEqual(resumo.total, resumo.ativas + resumo.bloqueadas);

    assert.ok(resumo.bloqueadas >= 1);
});

test('listarBloqueados traz o nome de quem bloqueou', async (t) =>
{
    t.after(async () => { await limpar(); });

    const admin = await criarUsuario('adm-autor', { role: 'admin' });
    const alvo = await criarUsuario('adm-vitima');

    await pool.query(
        `UPDATE usuario SET estadoBloqueio = 'bloqueado', motivoBloqueio = 'Spam',
         dataBloqueio = NOW(), bloqueadoPorId = ? WHERE id = ?`,
        [admin.id, alvo.id]
    );

    const lista = await Administrador.listarBloqueados();
    const linha = lista.find((l) => l.id === alvo.id);
    assert.ok(linha, 'usuario bloqueado deveria aparecer');
    assert.strictEqual(linha.motivoBloqueio, 'Spam');
    assert.strictEqual(linha.bloqueadoPorNome, 'Teste adm-autor');
    assert.ok(!lista.some((l) => l.id === admin.id), 'admin nao bloqueado nao pode aparecer');
});

test('bloquear grava motivo, data e autor; desbloquear limpa tudo', async (t) =>
{
    t.after(async () => { await limpar(); });

    const admin = await criarUsuario('adm-bloq-autor', { role: 'admin' });
    const alvo = await criarUsuario('adm-bloq-alvo');

    const bloqueou = await Administrador.bloquear(alvo.id, admin.id, 'Uso indevido');
    assert.strictEqual(bloqueou, true);

    const [depoisBloqueio] = await pool.query(
        'SELECT estadoBloqueio, motivoBloqueio, dataBloqueio, bloqueadoPorId FROM usuario WHERE id = ?',
        [alvo.id]
    );
    assert.strictEqual(depoisBloqueio[0].estadoBloqueio, 'bloqueado');
    assert.strictEqual(depoisBloqueio[0].motivoBloqueio, 'Uso indevido');
    assert.ok(depoisBloqueio[0].dataBloqueio instanceof Date);
    assert.strictEqual(depoisBloqueio[0].bloqueadoPorId, admin.id);

    const desbloqueou = await Administrador.desbloquear(alvo.id);
    assert.strictEqual(desbloqueou, true);

    const [depoisDesbloqueio] = await pool.query(
        'SELECT estadoBloqueio, motivoBloqueio, dataBloqueio, bloqueadoPorId FROM usuario WHERE id = ?',
        [alvo.id]
    );
    assert.strictEqual(depoisDesbloqueio[0].estadoBloqueio, 'desbloqueado');
    assert.strictEqual(depoisDesbloqueio[0].motivoBloqueio, null);
    assert.strictEqual(depoisDesbloqueio[0].dataBloqueio, null);
    assert.strictEqual(depoisDesbloqueio[0].bloqueadoPorId, null);
});

test('bloquear id inexistente devolve false', async (t) =>
{
    t.after(async () => { await limpar(); });
    const admin = await criarUsuario('adm-inexistente', { role: 'admin' });
    assert.strictEqual(await Administrador.bloquear(0, admin.id, 'motivo'), false);
});

test('notificar cria uma linha por destinatario com tipo aviso_admin', async (t) =>
{
    t.after(async () => { await limpar(); });

    const a = await criarUsuario('adm-notif-a');
    const b = await criarUsuario('adm-notif-b');

    const criadas = await Administrador.notificar([a.id, b.id], 'Manutencao', 'Sistema fora no dia 10.');
    assert.strictEqual(criadas, 2);

    const [linhas] = await pool.query(
        'SELECT usuarioId, tipo, assunto, mensagem, lida FROM notificacao WHERE usuarioId IN (?, ?)',
        [a.id, b.id]
    );
    assert.strictEqual(linhas.length, 2);
    for (const linha of linhas)
    {
        assert.strictEqual(linha.tipo, 'aviso_admin');
        assert.strictEqual(linha.assunto, 'Manutencao');
        assert.strictEqual(linha.mensagem, 'Sistema fora no dia 10.');
        assert.strictEqual(linha.lida, 0);
    }
});

test('notificar com lista vazia nao cria nada', async (t) =>
{
    assert.strictEqual(await Administrador.notificar([], 'x', 'y'), 0);
});
