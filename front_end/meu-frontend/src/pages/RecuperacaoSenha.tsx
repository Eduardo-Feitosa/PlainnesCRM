import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styled from 'styled-components';

import { API_URL } from '../config/api';
import { SENHA_MAX, validarSenhaNova } from '../utils/regrasSenha';

const PageWrapper = styled.div`
  position: relative;
  width: 100vw;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f5f5f5;
  font-family: 'Inter', sans-serif;
`;

const BackButton = styled(Link)`
  text-decoration: none;
  font-family: 'Inter', sans-serif;
  color: white;
`;

const BackButtonStyled = styled.button`
  background-color: #3a367c;
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 8px;
  font-size: 24px;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  cursor: pointer;
  position: absolute;
  right: 40px;
  top: 50px;
  &:hover {
    background-color: #2d2b61;
  }
`;

const Form = styled.form`
  width: 100%;
  max-width: 400px;
  padding: 40px;
  text-align: center;
`;

const Title = styled.h1<{ $hasError?: boolean }>`
  color: #3a367c;
  font-size: 28px;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  margin-bottom: ${({ $hasError }) => ($hasError ? '16px' : '48px')};
`;

const ErrorMessage = styled.div`
  color: #ff0000;
  font-size: 14px;
  margin-bottom: 24px;
  font-family: 'Inter', sans-serif;
`;

const InfoMessage = styled.div`
  color: #3a367c;
  font-size: 14px;
  margin-bottom: 24px;
  font-family: 'Inter', sans-serif;
`;

const Instrucao = styled.p`
  color: #000000;
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  text-align: left;
  margin: 0 0 8px 0;
`;

const InputWrapper = styled.div`
  margin-bottom: 16px;
  text-align: left;
`;

const StyledInput = styled.input<{ $hasError?: boolean }>`
  width: 100%;
  padding: 16px 20px;
  background-color: #d9d9d9;
  border: ${({ $hasError }) => ($hasError ? '1px solid #ff0000' : 'none')};
  border-radius: 12px;
  font-size: 16px;
  font-family: 'Inter', sans-serif;
  box-sizing: border-box;
  outline: none;

  &:focus {
    border-color: #3f5fff;
  }
`;

const ErrorText = styled.div`
  color: #ff0000;
  font-size: 12px;
  margin-top: 5px;
  font-family: 'Inter', sans-serif;
`;

const SubmitButton = styled.button`
  width: 100%;
  padding: 16px 20px;
  background-color: #2c1df4;
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: #1f14c0;
  }

  &:disabled {
    background-color: #8f88f7;
    cursor: not-allowed;
  }
`;

const Divider = styled.hr`
  margin-top: 32px;
  margin-bottom: 24px;
  border: none;
  height: 2px;
  background-color: #000000;
  width: 100%;
`;

const RegisterText = styled.p`
  color: #000000;
  font-family: 'Verdana', sans-serif;
  font-size: 16px;
  margin: 0;
`;

const StyledLink = styled(Link)`
  font-weight: bold;
  color: #3f5fff;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

const BotaoTexto = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-family: 'Verdana', sans-serif;
  font-size: 16px;
  font-weight: bold;
  color: #3f5fff;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;


const RecuperacaoSenha = () => {
  const navigate = useNavigate();

  const [etapa, setEtapa] = useState<'email' | 'redefinir'>('email');

  const [email, setEmail] = useState('');
  const [senhaTemporaria, setSenhaTemporaria] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacaoNovaSenha, setConfirmacaoNovaSenha] = useState('');

  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [enviando, setEnviando] = useState(false);

  const validarEmail = (): boolean => {
    const novosErros: { [key: string]: string } = {};

    if (!email.trim()) {
      novosErros.email = 'Email é obrigatório';
    } else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)) {
      novosErros.email = 'Email inválido';
    }

    setErrors(novosErros);
    setErro('');
    return Object.keys(novosErros).length === 0;
  };

  const validarRedefinicao = (): boolean => {
    const novosErros: { [key: string]: string } = {};

    if (!senhaTemporaria.trim()) novosErros.senhaTemporaria = 'Senha temporária é obrigatória';

    const erroNova = validarSenhaNova(novaSenha, 'Nova senha');
    if (erroNova) {
      novosErros.novaSenha = erroNova;
    } else if (novaSenha === senhaTemporaria) {
      novosErros.novaSenha = 'A nova senha deve ser diferente da senha temporária';
    }

    if (!confirmacaoNovaSenha.trim()) {
      novosErros.confirmacaoNovaSenha = 'Confirme a nova senha';
    } else if (confirmacaoNovaSenha !== novaSenha) {
      novosErros.confirmacaoNovaSenha = 'A confirmação não confere com a nova senha.';
    }

    setErrors(novosErros);
    setErro('');
    return Object.keys(novosErros).length === 0;
  };

  const handleEnviarEmail = async () => {
    if (!validarEmail()) return;

    setEnviando(true);
    try {
      const resposta = await fetch(`${API_URL}/auth/recuperar-senha`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.erro || 'Erro ao solicitar a recuperação de senha');
      }

      setAviso(dados.mensagem || 'Se o email estiver cadastrado, enviaremos uma senha temporária para ele.');
      setErrors({});
      setEtapa('redefinir');
    } catch (erroRequisicao: any) {
      setErro(erroRequisicao.message);
    } finally {
      setEnviando(false);
    }
  };

  const handleRedefinir = async () => {
    if (!validarRedefinicao()) return;

    setEnviando(true);
    try {
      const resposta = await fetch(`${API_URL}/auth/redefinir-senha`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          senhaTemporaria: senhaTemporaria,
          novaSenha: novaSenha,
          confirmacaoNovaSenha: confirmacaoNovaSenha
        })
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.erro || 'Erro ao redefinir a senha');
      }

      alert(dados.mensagem || 'Senha redefinida com sucesso!');
      navigate('/login', { replace: true });
    } catch (erroRequisicao: any) {
      setErro(erroRequisicao.message);
    } finally {
      setEnviando(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enviando) return;

    if (etapa === 'email') {
      handleEnviarEmail();
    } else {
      handleRedefinir();
    }
  };

  const handleReenviar = () => {
    setEtapa('email');
    setSenhaTemporaria('');
    setNovaSenha('');
    setConfirmacaoNovaSenha('');
    setErrors({});
    setErro('');
    setAviso('');
  };

  const hasError = Object.keys(errors).length > 0 || !!erro;

  return (
    <PageWrapper>
      <BackButton to="/login">
        <BackButtonStyled>Voltar</BackButtonStyled>
      </BackButton>

      <Form onSubmit={handleSubmit}>
        <Title $hasError={hasError}>Recuperação de senha</Title>

        {erro && <ErrorMessage>{erro}</ErrorMessage>}
        {!erro && aviso && <InfoMessage>{aviso}</InfoMessage>}

        {etapa === 'email' ? (
          <InputWrapper>
            <Instrucao>Digite seu email cadastrado aqui:</Instrucao>
            <StyledInput
              type="email"
              placeholder="Email"
              maxLength={70}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              $hasError={!!errors.email}
            />
            {errors.email && <ErrorText>{errors.email}</ErrorText>}
          </InputWrapper>
        ) : (
          <>
            <InputWrapper>
              <Instrucao>Digite a senha temporária enviada para o seu email:</Instrucao>
              <StyledInput
                type="password"
                placeholder="Senha temporária"
                maxLength={8}
                value={senhaTemporaria}
                onChange={(e) => setSenhaTemporaria(e.target.value)}
                $hasError={!!errors.senhaTemporaria}
              />
              {errors.senhaTemporaria && <ErrorText>{errors.senhaTemporaria}</ErrorText>}
            </InputWrapper>

            <InputWrapper>
              <Instrucao>Digite a sua nova senha:</Instrucao>
              <StyledInput
                type="password"
                placeholder="Nova senha (15 a 64 caracteres, letra e número)"
                maxLength={SENHA_MAX}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                $hasError={!!errors.novaSenha}
              />
              {errors.novaSenha && <ErrorText>{errors.novaSenha}</ErrorText>}
            </InputWrapper>

            <InputWrapper>
              <Instrucao>Repita a nova senha:</Instrucao>
              <StyledInput
                type="password"
                placeholder="Confirmar nova senha"
                maxLength={SENHA_MAX}
                value={confirmacaoNovaSenha}
                onChange={(e) => setConfirmacaoNovaSenha(e.target.value)}
                $hasError={!!errors.confirmacaoNovaSenha}
              />
              {errors.confirmacaoNovaSenha && <ErrorText>{errors.confirmacaoNovaSenha}</ErrorText>}
            </InputWrapper>
          </>
        )}

        <SubmitButton type="submit" disabled={enviando}>
          {enviando ? 'Aguarde...' : 'Confirmar'}
        </SubmitButton>

        <Divider />

        {etapa === 'redefinir' && (
          <RegisterText>
            Não recebeu o email? <BotaoTexto type="button" onClick={handleReenviar}>tentar novamente</BotaoTexto>
          </RegisterText>
        )}

        <RegisterText>
          Lembrou sua senha? <StyledLink to="/login">voltar ao login</StyledLink>
        </RegisterText>
      </Form>
    </PageWrapper>
  );
};

export default RecuperacaoSenha;
