const conexao = require('../config/database');
const bcrypt = require('bcryptjs');

const modeloUsuario = 
{
        buscarPorEmail: async (email) => 
        {
            const [linhas] = await conexao.query(
            'SELECT * FROM Usuario WHERE email = ?', 
            [email]
            );
            return linhas[0];
        },

        buscarPorId: async (id) =>
        {
            const [linhas] = await conexao.query(
            'SELECT * FROM Usuario WHERE id = ?',
            [id]
            );
            return linhas[0];
        },

        criar: async (dados) =>
        {
            const { nome, email, senha, tipo, tipoPerfil, telefone, setor, cpf, dataNascimento, funcao, cnpj, codigo, nomeUser } = dados;
            
            const senhaCriptografada = await bcrypt.hash(senha, 10);

            const rolePadrao = 'user';
            
            const [resultado] = 
            await conexao.query
            (
            `INSERT INTO Usuario 
            (nome, email, senha, tipo, tipoPerfil, telefone, setor, cpf, dataNascimento, funcao, cnpj, role, codigo, nomeUser) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [nome, email, senhaCriptografada, tipo, tipoPerfil, telefone, setor, cpf 
                || null, dataNascimento 
                || null, funcao, cnpj 
                || null, rolePadrao, codigo, nomeUser]
            );
            
            return resultado.insertId;
        },

        emailJaExiste: async (email, idExcluir = null) => 
        {
            let sql = 'SELECT id FROM Usuario WHERE email = ?';
            const params = [email];

            if (idExcluir)
            {
                sql += ' AND id <> ?';
                params.push(idExcluir);
            }

            const [linhas] = await conexao.query(sql, params);
            return linhas.length > 0;
        },

        nomeUserJaExiste: async (nomeUser, idExcluir = null) => 
        {
            let sql = 'SELECT id FROM Usuario WHERE nomeUser = ?';
            const params = [nomeUser];

            if (idExcluir)
            {
                sql += ' AND id <> ?';
                params.push(idExcluir);
            }

            const [linhas] = await conexao.query(sql, params);
            return linhas.length > 0;
        },

        cpfJaExiste: async (cpf, idExcluir = null) => 
        {
            let sql = 'SELECT id FROM Usuario WHERE cpf = ?';
            const params = [cpf];

            if (idExcluir)
            {
                sql += ' AND id <> ?';
                params.push(idExcluir);
            }

            const [linhas] = await conexao.query(sql, params);
            return linhas.length > 0;
        },

        cnpjJaExiste: async (cnpj, idExcluir = null) => {
            let sql = 'SELECT id FROM Usuario WHERE cnpj = ?';
            const params = [cnpj];

            if (idExcluir)
            {
                sql += ' AND id <> ?';
                params.push(idExcluir);
            }

            const [linhas] = await conexao.query(sql, params);
            return linhas.length > 0;
        },

        codigoJaExiste: async (codigo) =>
        {
            const [linhas] = await conexao.query(
                'SELECT id FROM Usuario WHERE codigo = ?',
                [codigo]
            );
            return linhas.length > 0;
        },

        atualizarDados: async (id, dados) =>
        {
            const { nome, email, tipo, tipoPerfil, telefone, setor, cpf, dataNascimento, funcao, cnpj } = dados;

            const [resultado] = await conexao.query(
                `UPDATE Usuario SET
                    nome = ?,
                    email = ?,
                    tipo = ?,
                    tipoPerfil = ?,
                    telefone = ?,
                    setor = ?,
                    cpf = ?,
                    dataNascimento = ?,
                    funcao = ?,
                    cnpj = ?
                WHERE id = ?`,
                [
                    nome, email, tipo, tipoPerfil, telefone, setor,
                    cpf || null, dataNascimento || null, funcao, cnpj || null,
                    id
                ]
            );

            return resultado.affectedRows > 0;
        },

        atualizarSenha: async (id, novaSenha) =>
        {
            const senhaCriptografada = await bcrypt.hash(novaSenha, 10);

            const [resultado] = await conexao.query(
                'UPDATE Usuario SET senha = ? WHERE id = ?',
                [senhaCriptografada, id]
            );

            return resultado.affectedRows > 0;
        },

        compararSenha: async (senhaDigitada, senhaSalva) =>
        {
            return await bcrypt.compare(senhaDigitada, senhaSalva);
        },

        buscarParaConvite: async (termo, usuarioIdLogado) =>
        {
            const termoLimpo = (termo == null ? '' : String(termo)).trim();
            if (!termoLimpo) return [];

            const codigoNumerico = /^\d{1,10}$/.test(termoLimpo) ? Number(termoLimpo) : null;

            const [linhas] = await conexao.query(
                `SELECT id, nome, nomeUser, codigo, funcao, tipoPerfil
                 FROM Usuario
                 WHERE id <> ?
                   AND (
                        codigo = ?
                        OR (tipoPerfil = 'publico' AND nomeUser LIKE ?)
                   )
                 LIMIT 10`,
                [usuarioIdLogado, codigoNumerico, `%${termoLimpo}%`]
            );
            return linhas;
        },

        buscarPorCodigo: async (codigo) =>
        {
            const [linhas] = await conexao.query(
                'SELECT id, nome, nomeUser, codigo, funcao, tipoPerfil FROM Usuario WHERE codigo = ?',
                [codigo]
            );
            return linhas[0];
        },

};

module.exports = modeloUsuario;
