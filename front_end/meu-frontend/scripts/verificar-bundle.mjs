#!/usr/bin/env node
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const DIST = 'dist';
const ASSETS = join(DIST, 'assets');

const ORCAMENTO_LOGIN_GZIP = 160 * 1024;

const ORCAMENTO_RELATORIOS_GZIP = 60 * 1024;

const PROIBIDAS_NO_INICIO = [
    { nome: 'recharts', marcador: 'recharts' },
    { nome: '@react-pdf/renderer', marcador: 'react-pdf' },
];

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const falhas = [];

if (!existsSync(ASSETS))
{
    console.error('X dist/assets nao existe. Rode "npm run build" antes.');
    process.exit(1);
}

const arquivos = readdirSync(ASSETS);
const gzipDe = (nome) => gzipSync(readFileSync(join(ASSETS, nome))).length;

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const iniciais = [ ...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g) ].map((m) => m[1]);

if (iniciais.length === 0)
{
    console.error('X Nenhum script encontrado em dist/index.html.');
    process.exit(1);
}

const chunkDe = (prefixo) => arquivos.find((f) => f.startsWith(`${prefixo}-`) && f.endsWith('.js'));

const chunkLogin = chunkDe('Login');
if (!chunkLogin)
{
    falhas.push('Nao existe um chunk separado para Login — o code splitting nao esta ativo.');
}

const conjuntoLogin = [ ...new Set([ ...iniciais, ...(chunkLogin ? [ chunkLogin ] : []) ]) ];
const totalLogin = conjuntoLogin.reduce((soma, f) => soma + gzipDe(f), 0);

console.log('\nConjunto carregado ao abrir /login:');
for (const f of conjuntoLogin)
{
    console.log(`  ${f.padEnd(46)} ${kb(gzipDe(f))}`);
}
console.log(`  ${'TOTAL'.padEnd(46)} ${kb(totalLogin)}  (teto: ${kb(ORCAMENTO_LOGIN_GZIP)})\n`);

if (totalLogin > ORCAMENTO_LOGIN_GZIP)
{
    falhas.push(`O login carrega ${kb(totalLogin)} gzip, acima do teto de ${kb(ORCAMENTO_LOGIN_GZIP)}.`);
}

for (const { nome, marcador } of PROIBIDAS_NO_INICIO)
{
    const culpado = iniciais.find((f) => readFileSync(join(ASSETS, f), 'utf8').includes(marcador));
    if (culpado)
    {
        falhas.push(`${nome} esta no conjunto inicial (chunk ${culpado}) — deveria ficar sob demanda.`);
    }
}

const chunkRelatorios = chunkDe('Relatorios');
if (!chunkRelatorios)
{
    falhas.push('Nao existe um chunk separado para Relatorios — o code splitting nao esta ativo.');
}
else
{
    const tamanho = gzipDe(chunkRelatorios);
    console.log(`Chunk de /relatorios: ${kb(tamanho)}  (teto: ${kb(ORCAMENTO_RELATORIOS_GZIP)})\n`);
    if (tamanho > ORCAMENTO_RELATORIOS_GZIP)
    {
        falhas.push(`O chunk de /relatorios tem ${kb(tamanho)} gzip, acima do teto de ${kb(ORCAMENTO_RELATORIOS_GZIP)} — o motor de PDF ainda vem junto com a pagina.`);
    }
}

if (falhas.length > 0)
{
    console.error('Orcamento de bundle estourado:');
    for (const f of falhas) console.error(`  X ${f}`);
    console.error('');
    process.exit(1);
}

console.log('OK Bundle dentro do orcamento.\n');
