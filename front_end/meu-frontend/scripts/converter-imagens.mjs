#!/usr/bin/env node
import sharp from 'sharp';
import { statSync } from 'node:fs';

const ALVOS = [
    'src/assets/Apresentacao.png',
    'src/assets/Sobre.png',
    'src/assets/imgCardsSection.png',
    'src/assets/IconeCadastroJovemComLaptop.png',
];

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

let antes = 0;
let depois = 0;

for (const entrada of ALVOS)
{
    const saida = entrada.replace(/\.png$/, '.webp');

    await sharp(entrada).webp({ quality: 82, effort: 6 }).toFile(saida);

    const tamanhoAntes = statSync(entrada).size;
    const tamanhoDepois = statSync(saida).size;
    antes += tamanhoAntes;
    depois += tamanhoDepois;

    const reducao = (100 * (1 - tamanhoDepois / tamanhoAntes)).toFixed(0);
    console.log(`${saida.padEnd(48)} ${kb(tamanhoAntes)} -> ${kb(tamanhoDepois)}  (-${reducao}%)`);
}

console.log(`\nTOTAL: ${kb(antes)} -> ${kb(depois)}  (-${(100 * (1 - depois / antes)).toFixed(0)}%)`);
