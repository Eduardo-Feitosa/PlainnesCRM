import React, { Component, lazy, Suspense, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Relatorio } from '../../types/relatorio';

interface Props
{
    relatorio: Relatorio;
}

interface LimiteErroPDFProps
{
    children: ReactNode;
    onTentarNovamente: () => void;
}

interface LimiteErroPDFState
{
    comErro: boolean;
}

class LimiteErroPDF extends Component<LimiteErroPDFProps, LimiteErroPDFState>
{
    state: LimiteErroPDFState = { comErro: false };

    static getDerivedStateFromError(): LimiteErroPDFState
    {
        return { comErro: true };
    }

    tentarNovamente = () =>
    {
        this.setState({ comErro: false });
        this.props.onTentarNovamente();
    };

    render()
    {
        if (this.state.comErro)
        {
            return (
                <span>
                    Não foi possível carregar o gerador de PDF.{' '}
                    <button type="button" onClick={this.tentarNovamente}>
                        Tentar novamente
                    </button>
                </span>
            );
        }

        return this.props.children;
    }
}

const BotaoExportarPDF: React.FC<Props> = ({ relatorio }) =>
{
    const [ pedido, setPedido ] = useState(false);

    const [ tentativa, setTentativa ] = useState(0);
    const LinkDownloadPDF = useMemo(() => lazy(() => import('./LinkDownloadPDF')), [ tentativa ]);

    if (!pedido)
    {
        return (
            <button type="button" onClick={() => setPedido(true)}>
                Exportar PDF
            </button>
        );
    }

    return (
        <LimiteErroPDF onTentarNovamente={() => setTentativa((t) => t + 1)}>
            <Suspense fallback={<button type="button" disabled>Preparando…</button>}>
                <LinkDownloadPDF relatorio={relatorio} />
            </Suspense>
        </LimiteErroPDF>
    );
};

export default BotaoExportarPDF;
