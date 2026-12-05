import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { FormField } from '../forms/FormField';
import { FormSelect } from '../forms/FormSelect';
import { TextAreaField } from '../forms/TextAreaField';
import { listarMembros } from '../../services/equipes';
import type { Equipe, MembroEquipe } from '../../types/equipe';
import type { TarefaDetalhe, TarefaFormValues } from '../../types/tarefa';

const FormRoot = styled.form`
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  width: 100%;
  min-width: 0;
`;

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  align-items: flex-start;
  width: 100%;
  min-width: 0;

  & > * { flex: 1 1 0; min-width: 0; }
`;

const BlocoMembros = styled.div`
  width: 100%;
  min-width: 0;
`;

const RotuloBloco = styled.div`
  font-weight: 600;
  font-size: 0.875rem;
  margin-bottom: 0.3rem;
  color: var(--pl-navy);
  font-family: 'Inter', sans-serif;
`;

const ListaMembros = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
`;

const ItemMembro = styled.label<{ $ativo: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.45rem 0.75rem;
  border-radius: 999px;
  cursor: pointer;
  font-size: 0.85rem;
  font-family: 'Inter', sans-serif;
  border: 1px solid ${({ $ativo }) => ($ativo ? 'var(--pl-blue)' : 'var(--pl-line)')};
  background: ${({ $ativo }) => ($ativo ? '#eee9ff' : '#fff')};
  color: ${({ $ativo }) => ($ativo ? 'var(--pl-blue)' : 'var(--pl-navy)')};

  & input { accent-color: var(--pl-blue); }
`;

const TextoAuxiliar = styled.div`
  color: var(--pl-muted);
  font-size: 0.8rem;
  font-family: 'Inter', sans-serif;
`;

const ButtonsRow = styled.div`
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding-top: 0.25rem;
`;

const SubmitButton = styled.button`
  min-width: 200px;
  max-width: 100%;
  height: 46px;
  padding: 0 1.25rem;
  background-color: var(--pl-blue);
  color: #fff;
  border: 1px solid var(--pl-blue);
  border-radius: 0.75rem;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  font-family: 'Inter', sans-serif;

  &:hover:not(:disabled) { background-color: var(--pl-blue-dark); border-color: var(--pl-blue-dark); }
  &:disabled { opacity: 0.75; cursor: not-allowed; }

  @media (max-width: 575.98px) { min-width: 0; width: 100%; }
`;

const GhostButton = styled.button`
  height: 46px;
  padding: 0 1.25rem;
  background: transparent;
  color: var(--pl-navy);
  border: 1px solid #c6c3da;
  border-radius: 0.75rem;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  font-family: 'Inter', sans-serif;

  &:hover { background: var(--pl-canvas); border-color: var(--pl-blue); color: var(--pl-blue); }
  &:disabled { opacity: 0.75; cursor: not-allowed; }

  @media (max-width: 575.98px) { width: 100%; }
`;

const valoresVazios: TarefaFormValues = { nome: '', descricao: '', prazo: '', equipeId: null, atribuidos: [] };

type Erros = Partial<Record<'nome' | 'descricao' | 'equipeId', string>>;

const paraInputDatetime = (iso: string | null): string =>
{
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const validar = (values: TarefaFormValues): Erros =>
{
    const erros: Erros = {};
    const nome = values.nome.trim();
    if (!nome) erros.nome = 'campo nome não pode ser vazio';
    else if (nome.length < 3) erros.nome = 'campo nome precisa ter pelo menos 3 caracteres';
    else if (nome.length > 70) erros.nome = 'campo nome pode ter no máximo 70 caracteres';

    if ((values.descricao ?? '').length > 255) erros.descricao = 'campo descrição pode ter no máximo 255 caracteres';
    if (!values.equipeId) erros.equipeId = 'campo equipe não pode ser vazio';

    return erros;
};

export interface TarefaFormProps
{
    equipes: Equipe[];
    initialValue?: TarefaDetalhe | null;
    onSubmit: (values: TarefaFormValues) => Promise<void> | void;
    onCancel?: () => void;
    submitting?: boolean;
}

export const TarefaForm: React.FC<TarefaFormProps> = ({ equipes, initialValue, onSubmit, onCancel, submitting }) =>
{
    const [values, setValues] = useState<TarefaFormValues>(valoresVazios);
    const [errors, setErrors] = useState<Erros>({});
    const [membros, setMembros] = useState<MembroEquipe[]>([]);
    const [carregandoMembros, setCarregandoMembros] = useState(false);
    const [erroMembros, setErroMembros] = useState(false);

    const equipesDisponiveis = equipes.filter((e) => e.souCriador);

    useEffect(() =>
    {
        if (initialValue)
        {
            setValues({
                nome: initialValue.nome,
                descricao: initialValue.descricao ?? '',
                prazo: paraInputDatetime(initialValue.prazo),
                equipeId: initialValue.equipeId,
                atribuidos: initialValue.atribuidos.map((a) => a.usuarioId),
            });
        }
        else
        {
            setValues(valoresVazios);
        }
        setErrors({});
    }, [initialValue]);

    const equipeSolicitadaRef = useRef<number | null>(null);

    const carregarMembros = useCallback(async (equipeId: number | null) =>
    {
        equipeSolicitadaRef.current = equipeId;
        setErroMembros(false);
        if (!equipeId) { setMembros([]); return; }
        setCarregandoMembros(true);
        try
        {
            const lista = await listarMembros(equipeId);
            if (equipeSolicitadaRef.current !== equipeId) return;
            setMembros(lista.filter((m) => m.status === 'ativo'));
        }
        catch
        {
            if (equipeSolicitadaRef.current !== equipeId) return;
            setMembros([]);
            setErroMembros(true);
        }
        finally
        {
            if (equipeSolicitadaRef.current === equipeId) setCarregandoMembros(false);
        }
    }, []);

    useEffect(() => { carregarMembros(values.equipeId); }, [values.equipeId, carregarMembros]);

    const trocarEquipe = (valor: string) =>
    {
        const equipeId = valor ? Number(valor) : null;
        setValues((prev) => ({ ...prev, equipeId, atribuidos: [] }));
        setErrors((prev) => ({ ...prev, equipeId: undefined }));
    };

    const alternarAtribuido = (usuarioId: number) =>
    {
        setValues((prev) => ({
            ...prev,
            atribuidos: prev.atribuidos.includes(usuarioId)
                ? prev.atribuidos.filter((id) => id !== usuarioId)
                : [...prev.atribuidos, usuarioId],
        }));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) =>
    {
        e.preventDefault();
        const proxErros = validar(values);
        setErrors(proxErros);
        if (Object.keys(proxErros).length > 0) return;

        await onSubmit({
            nome: values.nome.trim(),
            descricao: (values.descricao ?? '').trim() || null,
            prazo: values.prazo || null,
            equipeId: values.equipeId,
            atribuidos: values.atribuidos,
        });
    };

    return (
        <FormRoot noValidate onSubmit={handleSubmit}>
            <FormField
                name="nome"
                label="Nome da tarefa"
                required
                placeholder="Ex.: Ligar para o cliente"
                value={values.nome}
                maxLength={70}
                error={errors.nome}
                fullWidth
                onChange={(e) => { setValues((p) => ({ ...p, nome: e.target.value })); setErrors((p) => ({ ...p, nome: undefined })); }}
            />

            <Row>
                <FormSelect
                    name="equipeId"
                    label="Equipe"
                    required
                    placeholder="Selecione a equipe"
                    value={values.equipeId ? String(values.equipeId) : ''}
                    error={errors.equipeId}
                    fullWidth
                    disabled={!!initialValue}
                    options={equipesDisponiveis.map((e) => ({ value: String(e.id), label: e.nome }))}
                    onChange={(e) => trocarEquipe(e.target.value)}
                />
                <FormField
                    name="prazo"
                    label="Prazo"
                    type="datetime-local"
                    value={values.prazo ?? ''}
                    fullWidth
                    onChange={(e) => setValues((p) => ({ ...p, prazo: e.target.value }))}
                />
            </Row>

            <TextAreaField
                name="descricao"
                label="Descrição"
                placeholder="Detalhe o que precisa ser feito..."
                value={values.descricao ?? ''}
                maxLength={255}
                error={errors.descricao}
                fullWidth
                onChange={(e) => { setValues((p) => ({ ...p, descricao: e.target.value })); setErrors((p) => ({ ...p, descricao: undefined })); }}
            />

            <BlocoMembros>
                <RotuloBloco>Atribuir a</RotuloBloco>
                {!values.equipeId ? (
                    <TextoAuxiliar>Selecione uma equipe para escolher os responsáveis.</TextoAuxiliar>
                ) : carregandoMembros ? (
                    <TextoAuxiliar>Carregando membros...</TextoAuxiliar>
                ) : erroMembros ? (
                    <TextoAuxiliar>Não foi possível carregar os membros desta equipe.</TextoAuxiliar>
                ) : membros.length === 0 ? (
                    <TextoAuxiliar>Esta equipe ainda não tem membros ativos.</TextoAuxiliar>
                ) : (
                    <ListaMembros>
                        {membros.map((m) => (
                            <ItemMembro key={m.usuarioId} $ativo={values.atribuidos.includes(m.usuarioId)}>
                                <input
                                    type="checkbox"
                                    checked={values.atribuidos.includes(m.usuarioId)}
                                    onChange={() => alternarAtribuido(m.usuarioId)}
                                />
                                {m.nome}
                            </ItemMembro>
                        ))}
                    </ListaMembros>
                )}
            </BlocoMembros>

            <ButtonsRow>
                <SubmitButton type="submit" disabled={submitting}>
                    {submitting ? 'Salvando...' : initialValue ? 'Salvar alterações' : 'Criar tarefa'}
                </SubmitButton>
                {onCancel && (
                    <GhostButton type="button" onClick={onCancel} disabled={submitting}>Cancelar</GhostButton>
                )}
            </ButtonsRow>
        </FormRoot>
    );
};

export default TarefaForm;
