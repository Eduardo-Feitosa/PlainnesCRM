const crypto = require('crypto');

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const NUMEROS = '23456789';
const TODOS = LETRAS + NUMEROS;

const TAMANHO_SENHA = 8;

const sortearCaractere = (alfabeto) => alfabeto[crypto.randomInt(alfabeto.length)];

const embaralhar = (itens) =>
{
    for (let i = itens.length - 1; i > 0; i--)
    {
        const j = crypto.randomInt(i + 1);
        [itens[i], itens[j]] = [itens[j], itens[i]];
    }
    return itens;
};

const gerarSenhaTemporaria = () =>
{
    const caracteres = [
        sortearCaractere(LETRAS),
        sortearCaractere(NUMEROS),
    ];

    while (caracteres.length < TAMANHO_SENHA)
    {
        caracteres.push(sortearCaractere(TODOS));
    }

    return embaralhar(caracteres).join('');
};

module.exports = { gerarSenhaTemporaria, TAMANHO_SENHA };
