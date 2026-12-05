const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const { subirServidor, criarUsuario, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const comToken = (token, extra) => ({ Authorization: `Bearer ${token}`, ...(extra || {}) });

const ROTAS = [
    ['GET', '/api/admin/usuarios'],
    ['GET', '/api/admin/usuarios/1'],
    ['GET', '/api/admin/bloqueios'],
    ['PATCH', '/api/admin/usuarios/1/bloquear'],
    ['PATCH', '/api/admin/usuarios/1/desbloquear'],
    ['POST', '/api/admin/notificacoes'],
];

test('nenhuma rota do painel aceita usuario sem token', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    for (const [metodo, caminho] of ROTAS)
    {
        const r = await fetch(`${servidor.url}${caminho}`, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: metodo === 'GET' ? undefined : '{}',
        });
        assert.strictEqual(r.status, 401, `${metodo} ${caminho} deveria dar 401 sem token`);
    }
});

test('nenhuma rota do painel aceita usuario com role user', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const comum = await criarUsuario('api-comum');

    for (const [metodo, caminho] of ROTAS)
    {
        const r = await fetch(`${servidor.url}${caminho}`, {
            method: metodo,
            headers: comToken(comum.token, { 'Content-Type': 'application/json' }),
            body: metodo === 'GET' ? undefined : '{}',
        });
        assert.strictEqual(r.status, 403, `${metodo} ${caminho} deveria dar 403 para role user`);
    }
});

test('GET /api/admin/usuarios devolve lista e resumo para o admin', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-adm', { role: 'admin' });
    const alvo = await criarUsuario('api-alvo');
    await pool.query(
        `UPDATE usuario SET estadoBloqueio = 'bloqueado', motivoBloqueio = 'Spam',
         dataBloqueio = NOW(), bloqueadoPorId = ? WHERE id = ?`,
        [admin.id, alvo.id]
    );

    const r = await fetch(`${servidor.url}/api/admin/usuarios`, { headers: comToken(admin.token) });
    assert.strictEqual(r.status, 200);
    const corpo = await r.json();

    assert.ok(Array.isArray(corpo.usuarios));
    assert.ok(typeof corpo.resumo.total === 'number');
    assert.ok(corpo.resumo.total >= 2);

    const linha = corpo.usuarios.find((u) => u.id === alvo.id);
    assert.strictEqual(linha.estadoBloqueio, 'bloqueado');
    assert.ok(!('senha' in linha));
    assert.ok(!('cpf' in linha));

    const filtrado = await fetch(`${servidor.url}/api/admin/usuarios?status=bloqueado`, { headers: comToken(admin.token) });
    const soBloqueados = (await filtrado.json()).usuarios;
    assert.ok(soBloqueados.every((u) => u.estadoBloqueio === 'bloqueado'));
});

test('GET /api/admin/usuarios/:id devolve detalhe e 404 quando nao existe', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-det-adm', { role: 'admin' });
    const alvo = await criarUsuario('api-det-alvo');

    const ok = await fetch(`${servidor.url}/api/admin/usuarios/${alvo.id}`, { headers: comToken(admin.token) });
    assert.strictEqual(ok.status, 200);
    const detalhe = await ok.json();
    assert.strictEqual(detalhe.id, alvo.id);
    assert.ok('equipe' in detalhe);
    assert.ok(!('senha' in detalhe));

    const naoExiste = await fetch(`${servidor.url}/api/admin/usuarios/999999999`, { headers: comToken(admin.token) });
    assert.strictEqual(naoExiste.status, 404);
});

test('GET /api/admin/bloqueios traz so bloqueados com o nome de quem bloqueou', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-bloq-adm', { role: 'admin' });
    const alvo = await criarUsuario('api-bloq-alvo');
    const livre = await criarUsuario('api-bloq-livre');

    await pool.query(
        `UPDATE usuario SET estadoBloqueio = 'bloqueado', motivoBloqueio = 'Fraude',
         dataBloqueio = NOW(), bloqueadoPorId = ? WHERE id = ?`,
        [admin.id, alvo.id]
    );

    const r = await fetch(`${servidor.url}/api/admin/bloqueios`, { headers: comToken(admin.token) });
    assert.strictEqual(r.status, 200);
    const lista = await r.json();

    const linha = lista.find((u) => u.id === alvo.id);
    assert.strictEqual(linha.motivoBloqueio, 'Fraude');
    assert.strictEqual(linha.bloqueadoPorNome, 'Teste api-bloq-adm');
    assert.ok(!lista.some((u) => u.id === livre.id));
});

test('admin bloqueia e desbloqueia uma conta', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-acao-adm', { role: 'admin' });
    const alvo = await criarUsuario('api-acao-alvo');

    const bloqueio = await fetch(`${servidor.url}/api/admin/usuarios/${alvo.id}/bloquear`, {
        method: 'PATCH',
        headers: comToken(admin.token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ motivo: 'Uso indevido do sistema' }),
    });
    assert.strictEqual(bloqueio.status, 200);

    const [depois] = await pool.query(
        'SELECT estadoBloqueio, motivoBloqueio, bloqueadoPorId FROM usuario WHERE id = ?',
        [alvo.id]
    );
    assert.strictEqual(depois[0].estadoBloqueio, 'bloqueado');
    assert.strictEqual(depois[0].motivoBloqueio, 'Uso indevido do sistema');
    assert.strictEqual(depois[0].bloqueadoPorId, admin.id);

    const desbloqueio = await fetch(`${servidor.url}/api/admin/usuarios/${alvo.id}/desbloquear`, {
        method: 'PATCH',
        headers: comToken(admin.token),
    });
    assert.strictEqual(desbloqueio.status, 200);

    const [limpo] = await pool.query('SELECT estadoBloqueio, motivoBloqueio FROM usuario WHERE id = ?', [alvo.id]);
    assert.strictEqual(limpo[0].estadoBloqueio, 'desbloqueado');
    assert.strictEqual(limpo[0].motivoBloqueio, null);
});

test('admin nao bloqueia a si mesmo nem outro admin', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-regra-adm', { role: 'admin' });
    const outroAdmin = await criarUsuario('api-regra-adm2', { role: 'admin' });

    const proprio = await fetch(`${servidor.url}/api/admin/usuarios/${admin.id}/bloquear`, {
        method: 'PATCH',
        headers: comToken(admin.token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ motivo: 'tentativa de auto bloqueio' }),
    });
    assert.strictEqual(proprio.status, 400);

    const contraAdmin = await fetch(`${servidor.url}/api/admin/usuarios/${outroAdmin.id}/bloquear`, {
        method: 'PATCH',
        headers: comToken(admin.token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ motivo: 'tentativa contra admin' }),
    });
    assert.strictEqual(contraAdmin.status, 403);

    const [linhas] = await pool.query(
        'SELECT estadoBloqueio FROM usuario WHERE id IN (?, ?)',
        [admin.id, outroAdmin.id]
    );
    assert.ok(linhas.every((l) => l.estadoBloqueio === 'desbloqueado'));
});

test('motivo invalido é recusado', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-motivo-adm', { role: 'admin' });
    const alvo = await criarUsuario('api-motivo-alvo');

    for (const motivo of ['', 'ab', 'x'.repeat(256)])
    {
        const r = await fetch(`${servidor.url}/api/admin/usuarios/${alvo.id}/bloquear`, {
            method: 'PATCH',
            headers: comToken(admin.token, { 'Content-Type': 'application/json' }),
            body: JSON.stringify({ motivo }),
        });
        assert.strictEqual(r.status, 400, `motivo ${JSON.stringify(motivo.slice(0, 10))} deveria dar 400`);
    }
});

test('conta bloqueada nao consegue logar e volta a logar depois do desbloqueio', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-login-adm', { role: 'admin' });
    const alvo = await criarUsuario('api-login-alvo', { senha: 'Abc@123' });

    const entrar = () => fetch(`${servidor.url}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: alvo.email, senha: 'Abc@123' }),
    });

    const antes = await entrar();
    assert.strictEqual(antes.status, 200, 'deveria logar normalmente antes do bloqueio');

    await fetch(`${servidor.url}/api/admin/usuarios/${alvo.id}/bloquear`, {
        method: 'PATCH',
        headers: comToken(admin.token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ motivo: 'Uso indevido do sistema' }),
    });

    const bloqueado = await entrar();
    assert.strictEqual(bloqueado.status, 403);
    const corpo = await bloqueado.json();
    assert.strictEqual(corpo.contaBloqueada, true);
    assert.ok(corpo.erro.includes('Uso indevido do sistema'), 'a mensagem deve trazer o motivo');

    await fetch(`${servidor.url}/api/admin/usuarios/${alvo.id}/desbloquear`, {
        method: 'PATCH',
        headers: comToken(admin.token),
    });

    const depois = await entrar();
    assert.strictEqual(depois.status, 200, 'deveria voltar a logar depois do desbloqueio');
});

test('senha errada em conta bloqueada continua dando 401, nao 403', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const alvo = await criarUsuario('api-vaza-alvo', { senha: 'Abc@123' });
    await pool.query(
        `UPDATE usuario SET estadoBloqueio = 'bloqueado', motivoBloqueio = 'Spam', dataBloqueio = NOW() WHERE id = ?`,
        [alvo.id]
    );

    const r = await fetch(`${servidor.url}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: alvo.email, senha: 'Err@123' }),
    });

    assert.strictEqual(r.status, 401);
});

test('admin notifica varios usuarios de uma vez', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-notif-adm', { role: 'admin' });
    const a = await criarUsuario('api-notif-a');
    const b = await criarUsuario('api-notif-b');
    const c = await criarUsuario('api-notif-c');

    const r = await fetch(`${servidor.url}/api/admin/notificacoes`, {
        method: 'POST',
        headers: comToken(admin.token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
            usuarioIds: [a.id, b.id],
            assunto: 'Manutenção',
            mensagem: 'O sistema ficará fora do ar no dia 10.',
        }),
    });
    assert.strictEqual(r.status, 201);
    assert.strictEqual((await r.json()).enviadas, 2);

    const [linhas] = await pool.query(
        'SELECT usuarioId, tipo, assunto, mensagem FROM notificacao WHERE usuarioId IN (?, ?, ?)',
        [a.id, b.id, c.id]
    );
    assert.strictEqual(linhas.length, 2, 'so os dois selecionados recebem');
    assert.ok(linhas.every((l) => l.tipo === 'aviso_admin'));
    assert.ok(linhas.every((l) => l.assunto === 'Manutenção'));
});

test('notificacao valida corpo e destinatarios', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-notif-val', { role: 'admin' });
    const alvo = await criarUsuario('api-notif-val-alvo');

    const invalidos = [
        { usuarioIds: [], mensagem: 'oi' },
        { usuarioIds: [alvo.id], mensagem: '' },
        { usuarioIds: [alvo.id], mensagem: 'x'.repeat(501) },
        { usuarioIds: [alvo.id], assunto: 'x'.repeat(121), mensagem: 'oi' },
        { mensagem: 'sem destinatario' },
    ];

    for (const corpo of invalidos)
    {
        const r = await fetch(`${servidor.url}/api/admin/notificacoes`, {
            method: 'POST',
            headers: comToken(admin.token, { 'Content-Type': 'application/json' }),
            body: JSON.stringify(corpo),
        });
        assert.strictEqual(r.status, 400, `deveria recusar ${JSON.stringify(corpo).slice(0, 60)}`);
    }
});

test('notificacao recusa destinatario inexistente', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const admin = await criarUsuario('api-notif-fant', { role: 'admin' });
    const alvo = await criarUsuario('api-notif-fant-alvo');

    const r = await fetch(`${servidor.url}/api/admin/notificacoes`, {
        method: 'POST',
        headers: comToken(admin.token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ usuarioIds: [alvo.id, 999999999], mensagem: 'oi' }),
    });
    assert.strictEqual(r.status, 400);

    const [linhas] = await pool.query('SELECT id FROM notificacao WHERE usuarioId = ?', [alvo.id]);
    assert.strictEqual(linhas.length, 0, 'nao pode enviar parcialmente');
});
