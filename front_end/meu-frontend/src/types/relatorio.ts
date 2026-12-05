export type TipoAlerta =
    | 'reconquista'
    | 'venda_parada'
    | 'insatisfacao'
    | 'sem_comprar'
    | 'tarefa_prazo';

export type FrequenciaRelatorio = 'diario' | 'semanal' | 'mensal';

export interface AlertaRelatorio
{
    prioridade: number;
    tipo: TipoAlerta;
    titulo: string;
    mensagem: string;
    clienteId: number | null;
    clienteNome: string | null;
    email: string | null;
    telefone: string | null;
}

export interface ClienteDestaque
{
    clienteId: number;
    clienteNome: string;
    clienteEmail: string | null;
    clienteTelefone: string | null;
    statusCliente: string | null;
    totalCompras: number;
    valorTotal: number;
    mediaAvaliacao: number | null;
    ultimaCompra: string | null;
    diasSemComprar: number | null;
    score: number;
    scorePercentual: number;
    segmento: string;
}

export interface ProdutoDestaque
{
    produtoId: number;
    produtoNome: string;
    nicho: string | null;
    classificacaoPorPreco: string | null;
    unidadesVendidas: number;
    receita: number;
    mediaAvaliacao: number | null;
}

export interface VendaDestaque
{
    vendaId: number;
    dataVenda: string | null;
    valorTotal: number;
    avaliacao: number | null;
    canal: string | null;
    clienteId: number | null;
    clienteNome: string | null;
    totalItens: number;
}

export interface ResumoNegocio
{
    totalClientes: number;
    clientesAtivos: number;
    vendasConcluidas: number;
    faturamentoTotal: number;
    faturamentoMes: number;
    ticketMedio: number;
}

export interface TarefaAberta
{
    id: number;
    nome: string;
    descricao: string | null;
    prazo: string | null;
    equipeNome: string;
    statusAtribuicao: 'pendente' | 'aceito';
    diasParaPrazo: number | null;
}

export interface VendaEmAberto
{
    id: number;
    clienteId: number;
    clienteNome: string;
    clienteEmail: string | null;
    clienteTelefone: string | null;
    dataVenda: string | null;
    valorTotal: number;
    statusVenda: string;
    canal: string | null;
    diasParado: number | null;
}

export interface ContatoCliente
{
    clienteId: number;
    clienteNome: string;
    email: string | null;
    telefone: string | null;
    ultimaCompra: string | null;
    valorTotal: number;
    totalCompras: number;
    diasSemComprar: number | null;
}

export interface Relatorio
{
    geradoEm: string;
    usuario: { nome: string; email: string };
    criterioNota: 'quintil' | 'faixa';
    resumo: ResumoNegocio;
    destaques: {
        melhorCliente: ClienteDestaque | null;
        produtoMaisComprado: ProdutoDestaque | null;
        melhorVenda: VendaDestaque | null;
    };
    alertas: AlertaRelatorio[];
    tarefasAbertas: TarefaAberta[];
    vendasEmAberto: VendaEmAberto[];
    clientesInativos: ContatoCliente[];
    clientesSemComprar: ContatoCliente[];
}

export interface PreferenciaRelatorio
{
    ativo: boolean;
    frequencia: FrequenciaRelatorio;
    horaEnvio: number;
    diaSemana: number | null;
    diaMes: number | null;
    ultimoEnvioEm: string | null;
}

export interface PreviaEmail
{
    temAlertas: boolean;
    envioAtivo: boolean;
    html: string;
    texto: string;
}
