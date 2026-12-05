const modeloPreferencia = require('../models/PreferenciaRelatorio');
const RelatorioService = require('./RelatorioService');
const RelatorioEmailService = require('./RelatorioEmailService');

const INTERVALO_PADRAO_MIN = 15;

const diaIso = (data) => (data.getDay() === 0 ? 7 : data.getDay());

const mesmaData = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

const deveEnviar = (preferencia, agora) =>
{
    if (!preferencia || !preferencia.ativo) return false;

    const momento = agora instanceof Date ? agora : new Date();

    if (momento.getHours() < Number(preferencia.horaEnvio)) return false;

    if (preferencia.ultimoEnvioEm)
    {
        const ultimo = preferencia.ultimoEnvioEm instanceof Date
            ? preferencia.ultimoEnvioEm
            : new Date(preferencia.ultimoEnvioEm);
        if (mesmaData(ultimo, momento)) return false;
    }

    if (preferencia.frequencia === 'semanal')
    {
        return diaIso(momento) === Number(preferencia.diaSemana);
    }

    if (preferencia.frequencia === 'mensal')
    {
        return momento.getDate() === Number(preferencia.diaMes);
    }

    return true;
};

const executarCiclo = async (agora) =>
{
    const momento = agora instanceof Date ? agora : new Date();
    const ativas = await modeloPreferencia.listarAtivas();

    const resultados = [];
    let entregues = 0;

    for (const preferencia of ativas)
    {
        if (!deveEnviar(preferencia, momento)) continue;

        try
        {
            const relatorio = await RelatorioService.montarRelatorio(preferencia.usuarioId, {
                nome: preferencia.usuarioNome,
                email: preferencia.usuarioEmail,
            });

            const resultado = await RelatorioEmailService.entregar(
                preferencia.usuarioEmail,
                relatorio
            );

            if (resultado.modo !== 'nenhum')
            {
                await modeloPreferencia.marcarEnvio(preferencia.usuarioId, momento);
                entregues += 1;
            }

            resultados.push({
                usuarioId: preferencia.usuarioId,
                modo: resultado.modo,
                caminho: resultado.caminho,
            });
        }
        catch (erro)
        {
            console.error(
                `❌ agendador: falha ao gerar relatório do usuário ${preferencia.usuarioId}:`,
                erro.message
            );
            resultados.push({ usuarioId: preferencia.usuarioId, modo: 'erro' });
        }
    }

    return { avaliados: ativas.length, entregues, resultados };
};

const iniciar = () =>
{
    if (process.env.RELATORIO_AGENDADOR_ATIVO !== 'true')
    {
        console.log('⏸️  Agendador de relatórios desligado (RELATORIO_AGENDADOR_ATIVO != true)');
        return null;
    }

    const minutos = Number(process.env.RELATORIO_AGENDADOR_INTERVALO_MIN) || INTERVALO_PADRAO_MIN;
    const modo = RelatorioEmailService.envioAtivo() ? 'SMTP' : 'dry-run (outbox)';
    console.log(`⏰ Agendador de relatórios ligado: ciclo a cada ${minutos} min, modo ${modo}`);

    const rodar = () =>
    {
        executarCiclo(new Date())
            .then(({ avaliados, entregues }) =>
            {
                if (entregues > 0)
                {
                    console.log(`📬 agendador: ${entregues} de ${avaliados} relatório(s) gerado(s)`);
                }
            })
            .catch((e) => console.error('❌ agendador: ciclo falhou:', e.message));
    };

    rodar();
    const temporizador = setInterval(rodar, minutos * 60 * 1000);
    if (typeof temporizador.unref === 'function') temporizador.unref();
    return temporizador;
};

module.exports = { deveEnviar, executarCiclo, iniciar, INTERVALO_PADRAO_MIN };
