import React from 'react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import RelatorioPDF, { nomeArquivoRelatorio } from '../../pdf/Relatorio';
import type { Relatorio } from '../../types/relatorio';

interface Props
{
    relatorio: Relatorio;
}

const LinkDownloadPDF: React.FC<Props> = ({ relatorio }) => (
    <PDFDownloadLink
        document={<RelatorioPDF relatorio={relatorio} />}
        fileName={nomeArquivoRelatorio(relatorio)}
    >
        {({ loading }) => (loading ? 'Gerando PDF…' : 'Exportar PDF')}
    </PDFDownloadLink>
);

export default LinkDownloadPDF;
