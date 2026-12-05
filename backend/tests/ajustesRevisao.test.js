const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const { subirServidor, criarUsuario, limpar, encerrar } = require('./helpers/fixtures');
const { origensPermitidas } = require('../src/config/cors');

after(async () => { await encerrar(); });

const MSG016 = 'Você deve ter pelo menos 18 anos para se cadastrar.';

const json = (corpo, extra = {}) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extra },
    body: JSON.stringify(corpo),
});

const nascidoHaAnos = (anos, diasAMais = 0) =>
{
    const d = new Date();
    d.setFullYear(d.getFullYear() - anos);
    d.setDate(d.getDate() + diasAMais);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
};

test('CORS: origens padrão são as do front em desenvolvimento', () =>
{
    assert.deepStrictEqual(origensPermitidas(undefined), ['http://localhost:5173', 'http://127.0.0.1:5173']);
    assert.deepStrictEqual(origensPermitidas(' http://a.com , http://b.com '), ['http://a.com', 'http://b.com']);
});

test('CORS: libera a origem do front e não libera outras origens', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); });

    const permitido = await fetch(`${servidor.url}/api/auth/login`, {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'POST' },
    });
    assert.strictEqual(permitido.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const estranho = await fetch(`${servidor.url}/api/auth/login`, {
        method: 'OPTIONS',
        headers: { Origin: 'http://site-malicioso.example', 'Access-Control-Request-Method': 'POST' },
    });
    assert.strictEqual(estranho.headers.get('access-control-allow-origin'), null,
        'origem desconhecida não pode receber o cabeçalho de liberação');
});

test('cadastro PF recusa menor de 18 anos com a MSG016 e aceita quem faz 18 hoje', async (t) =>
{
    const servidor = await subirServidor();
    const marca = Date.now().toString().slice(-8);
    const emails = [`menor.${marca}@example.com`, `dezoito.${marca}@example.com`];
    t.after(async () =>
    {
        await pool.query('DELETE FROM usuario WHERE email IN (?, ?)', emails);
        await servidor.fechar();
    });

    const base = (email, cpf, nomeUser, dataNascimento) => ({
        nome: 'Teste Idade', nomeUser, email, senha: 'senhaForte12345',
        tipo: 'PF', tipoPerfil: 'publico', telefone: '11999999999', setor: 'Teste',
        cpf, dataNascimento, funcao: 'Teste',
    });

    const menor = await fetch(`${servidor.url}/api/auth/cadastrar`,
        json(base(emails[0], ('8' + marca).padEnd(11, '1'), `men${marca}`.slice(0, 15), nascidoHaAnos(18, 1))));
    assert.strictEqual(menor.status, 400);
    assert.strictEqual((await menor.json()).erro, MSG016);

    const dezoito = await fetch(`${servidor.url}/api/auth/cadastrar`,
        json(base(emails[1], ('7' + marca).padEnd(11, '2'), `dez${marca}`.slice(0, 15), nascidoHaAnos(18))));
    assert.strictEqual(dezoito.status, 201, JSON.stringify(await dezoito.clone().json()));
});

test('alterar dados também recusa data de nascimento de menor de 18 anos', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('idade-perfil');

    const r = await fetch(`${servidor.url}/api/usuarios/perfil`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u.token}` },
        body: JSON.stringify({
            nome: 'Teste Idade', email: u.email, tipo: 'PF', tipoPerfil: 'publico',
            telefone: '11999999999', setor: 'Teste', cpf: '12345678901',
            dataNascimento: nascidoHaAnos(10), funcao: 'Teste',
        }),
    });
    assert.strictEqual(r.status, 400);
    assert.strictEqual((await r.json()).erro, MSG016);
});

test('redefinir senha exige confirmação igual à nova senha', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); });

    const base = { email: 'qualquer@example.com', senhaTemporaria: 'Ab3dE5gH', novaSenha: 'senhaForte12345' };

    const semConfirmacao = await fetch(`${servidor.url}/api/auth/redefinir-senha`, json(base));
    assert.strictEqual(semConfirmacao.status, 400);

    const diferente = await fetch(`${servidor.url}/api/auth/redefinir-senha`,
        json({ ...base, confirmacaoNovaSenha: 'outraSenha123456' }));
    assert.strictEqual(diferente.status, 400);
    assert.strictEqual((await diferente.json()).erro, 'A confirmação não confere com a nova senha.');

    const certa = await fetch(`${servidor.url}/api/auth/redefinir-senha`,
        json({ ...base, confirmacaoNovaSenha: base.novaSenha }));
    assert.strictEqual(certa.status, 400);
    assert.strictEqual((await certa.json()).erro, 'Senha temporária inválida ou expirada');
});
