const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const { subirServidor, criarUsuario, limpar, encerrar } = require('./helpers/fixtures');
const { senhaAtendeRegra, SENHA_MIN, SENHA_MAX, MENSAGEM_REGRA_SENHA } = require('../src/utils/regrasSenha');

after(async () => { await encerrar(); });

const SENHA_VALIDA = 'senhaForte12345';
const SENHA_VALIDA_2 = 'outraSenhaBoa2026';
const SENHA_ANTIGA = 'Abc@123';

const json = (corpo, token) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(corpo),
});

test('regra: limites de 15 e 64 caracteres', () =>
{
    assert.strictEqual(SENHA_MIN, 15);
    assert.strictEqual(SENHA_MAX, 64);
    assert.strictEqual(senhaAtendeRegra('a1' + 'x'.repeat(12)), false, '14 caracteres');
    assert.strictEqual(senhaAtendeRegra('a1' + 'x'.repeat(13)), true, '15 caracteres');
    assert.strictEqual(senhaAtendeRegra('a1' + 'x'.repeat(62)), true, '64 caracteres');
    assert.strictEqual(senhaAtendeRegra('a1' + 'x'.repeat(63)), false, '65 caracteres');
});

test('regra: exige ao menos uma letra e um número', () =>
{
    assert.strictEqual(senhaAtendeRegra('123456789012345'), false, 'só números');
    assert.strictEqual(senhaAtendeRegra('abcdefghijklmno'), false, 'só letras');
    assert.strictEqual(senhaAtendeRegra('ação123456789012'), true, 'letra acentuada conta como letra');
    assert.strictEqual(senhaAtendeRegra(null), false);
    assert.strictEqual(senhaAtendeRegra(undefined), false);
});

test('cadastro recusa senha fora da regra com a MSG015 e aceita senha válida', async (t) =>
{
    const servidor = await subirServidor();
    const marca = Date.now().toString().slice(-8);
    const email = `senha.cad.${marca}@example.com`;
    t.after(async () =>
    {
        await pool.query('DELETE FROM usuario WHERE email = ?', [email]);
        await servidor.fechar();
    });

    const base = {
        nome: 'Teste Senha', nomeUser: `sen${marca}`.slice(0, 15), email,
        tipo: 'PF', tipoPerfil: 'publico', telefone: '11999999999', setor: 'Teste',
        cpf: ('9' + marca).padEnd(11, '7').slice(0, 11), dataNascimento: '1990-01-01', funcao: 'Teste',
    };

    for (const senha of ['curta123', 'semnumeroaquiabc', '123456789012345', 'a1'.padEnd(65, 'x')])
    {
        const r = await fetch(`${servidor.url}/api/auth/cadastrar`, json({ ...base, senha }));
        assert.strictEqual(r.status, 400, `senha "${senha}" deveria ser recusada`);
        assert.strictEqual((await r.json()).erro, MENSAGEM_REGRA_SENHA);
    }

    const ok = await fetch(`${servidor.url}/api/auth/cadastrar`, json({ ...base, senha: SENHA_VALIDA }));
    assert.strictEqual(ok.status, 201, JSON.stringify(await ok.clone().json()));
});

test('login aceita senha longa e continua aceitando senha antiga curta', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const longo = await criarUsuario('senha-login-longa', { senha: SENHA_VALIDA_2 });
    const antigo = await criarUsuario('senha-login-antiga', { senha: SENHA_ANTIGA });

    const r1 = await fetch(`${servidor.url}/api/auth/login`, json({ email: longo.email, senha: SENHA_VALIDA_2 }));
    assert.strictEqual(r1.status, 200);
    const r2 = await fetch(`${servidor.url}/api/auth/login`, json({ email: antigo.email, senha: SENHA_ANTIGA }));
    assert.strictEqual(r2.status, 200, 'conta com senha da regra antiga precisa continuar entrando');
});

test('alterar senha: aplica a regra na nova senha e aceita senha atual antiga', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const u = await criarUsuario('senha-alterar', { senha: SENHA_ANTIGA });
    const alterar = (corpo) => fetch(`${servidor.url}/api/usuarios/senha`, { ...json(corpo, u.token), method: 'PUT' });

    const curta = await alterar({ senhaAtual: SENHA_ANTIGA, novaSenha: 'nova1234', confirmacaoNovaSenha: 'nova1234' });
    assert.strictEqual(curta.status, 400);
    assert.strictEqual((await curta.json()).erro, MENSAGEM_REGRA_SENHA);

    const semNumero = await alterar({ senhaAtual: SENHA_ANTIGA, novaSenha: 'semNumeroNenhumAqui', confirmacaoNovaSenha: 'semNumeroNenhumAqui' });
    assert.strictEqual(semNumero.status, 400);

    const ok = await alterar({ senhaAtual: SENHA_ANTIGA, novaSenha: SENHA_VALIDA, confirmacaoNovaSenha: SENHA_VALIDA });
    assert.strictEqual(ok.status, 200, JSON.stringify(await ok.clone().json()));

    const login = await fetch(`${servidor.url}/api/auth/login`, json({ email: u.email, senha: SENHA_VALIDA }));
    assert.strictEqual(login.status, 200);
});

test('redefinir senha recusa nova senha fora da regra com a MSG015', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); });

    const r = await fetch(`${servidor.url}/api/auth/redefinir-senha`, json({
        email: 'qualquer@example.com', senhaTemporaria: 'Ab3dE5gH', novaSenha: 'curta123',
    }));
    assert.strictEqual(r.status, 400);
    assert.strictEqual((await r.json()).erro, MENSAGEM_REGRA_SENHA);
});
