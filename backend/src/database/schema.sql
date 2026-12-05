CREATE DATABASE IF NOT EXISTS `plainness_crm`
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `plainness_crm`;

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `cliente` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuarioId` int NOT NULL,
  `nome` varchar(70) NOT NULL,
  `telefone` varchar(15) NOT NULL,
  `email` varchar(70) NOT NULL,
  `instagram` varchar(50) DEFAULT NULL,
  `sexo` varchar(20) NOT NULL,
  `estado` varchar(30) DEFAULT NULL,
  `dataNascimento` date DEFAULT NULL,
  `descricao` text,
  `statusCliente` varchar(20) NOT NULL DEFAULT 'Ativo',
  `dataCadastramento` date NOT NULL,
  `ultimaInteracao` date NOT NULL DEFAULT (curdate()),
  PRIMARY KEY (`id`),
  KEY `usuarioId` (`usuarioId`),
  CONSTRAINT `cliente_ibfk_1` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`) ON DELETE CASCADE,
  CONSTRAINT `cliente_chk_1` CHECK ((`sexo` in (_utf8mb4'Masculino',_utf8mb4'Feminino',_utf8mb4'Outro'))),
  CONSTRAINT `cliente_chk_2` CHECK ((`statusCliente` in (_utf8mb4'Ativo',_utf8mb4'Inativo',_utf8mb4'Bloqueado')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `colaborador` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuarioId` int NOT NULL,
  `colaboradorId` int NOT NULL,
  `status` enum('pendente','aceito','recusado') NOT NULL DEFAULT 'pendente',
  `dataSolicitacao` datetime NOT NULL,
  `dataResposta` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_colaborador_par` (`usuarioId`,`colaboradorId`),
  KEY `fk_colaborador_colaborador` (`colaboradorId`),
  CONSTRAINT `fk_colaborador_colaborador` FOREIGN KEY (`colaboradorId`) REFERENCES `usuario` (`id`),
  CONSTRAINT `fk_colaborador_usuario` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `equipe` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(70) NOT NULL,
  `descricao` text,
  `criadoPor` int NOT NULL,
  `dataCriacao` datetime DEFAULT CURRENT_TIMESTAMP,
  `setor` varchar(45) DEFAULT NULL,
  `objetivo` varchar(45) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `criadoPor` (`criadoPor`),
  CONSTRAINT `equipe_ibfk_1` FOREIGN KEY (`criadoPor`) REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `equipemembro` (
  `id` int NOT NULL AUTO_INCREMENT,
  `equipeId` int NOT NULL,
  `usuarioId` int NOT NULL,
  `status` enum('pendente','ativo','recusado') NOT NULL DEFAULT 'pendente',
  `dataConvite` datetime DEFAULT CURRENT_TIMESTAMP,
  `dataResposta` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_membro` (`equipeId`,`usuarioId`),
  KEY `usuarioId` (`usuarioId`),
  CONSTRAINT `equipemembro_ibfk_1` FOREIGN KEY (`equipeId`) REFERENCES `equipe` (`id`) ON DELETE CASCADE,
  CONSTRAINT `equipemembro_ibfk_2` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `itemvenda` (
  `id` int NOT NULL AUTO_INCREMENT,
  `vendaId` int NOT NULL,
  `produtoId` int NOT NULL,
  `quantidade` int NOT NULL DEFAULT '1',
  `precoUnitario` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `vendaId` (`vendaId`),
  KEY `produtoId` (`produtoId`),
  CONSTRAINT `itemvenda_ibfk_1` FOREIGN KEY (`vendaId`) REFERENCES `venda` (`id`) ON DELETE CASCADE,
  CONSTRAINT `itemvenda_ibfk_2` FOREIGN KEY (`produtoId`) REFERENCES `produto` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `itemvenda_chk_1` CHECK ((`precoUnitario` >= 0)),
  CONSTRAINT `itemvenda_chk_quantidade` CHECK ((`quantidade` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `notificacao` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuarioId` int NOT NULL,
  `tipo` enum('convite_equipe','tarefa_atribuida','lead_dia','solicitacao_colaborador','aviso_admin') NOT NULL,
  `mensagem` text NOT NULL,
  `link` varchar(255) DEFAULT NULL,
  `referenciaId` int DEFAULT NULL,
  `lida` tinyint(1) DEFAULT '0',
  `dataCriacao` datetime DEFAULT CURRENT_TIMESTAMP,
  `assunto` varchar(120) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuarioId` (`usuarioId`),
  CONSTRAINT `notificacao_ibfk_1` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `preferenciarelatorio` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuarioId` int NOT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '0',
  `frequencia` enum('diario','semanal','mensal') NOT NULL DEFAULT 'diario',
  `horaEnvio` tinyint NOT NULL DEFAULT '8',
  `diaSemana` tinyint DEFAULT NULL,
  `diaMes` tinyint DEFAULT NULL,
  `ultimoEnvioEm` datetime DEFAULT NULL,
  `dataCriacao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `dataAtualizacao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_preferenciarelatorio_usuario` (`usuarioId`),
  CONSTRAINT `fk_preferenciarelatorio_usuario` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `produto` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuarioId` int NOT NULL,
  `nome` varchar(70) NOT NULL,
  `descricao` text,
  `nicho` varchar(50) DEFAULT NULL,
  `valor` decimal(10,2) NOT NULL,
  `investimento` decimal(10,2) DEFAULT NULL,
  `classificacaoPorPreco` enum('baixo','medio','alto') DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuarioId` (`usuarioId`),
  CONSTRAINT `produto_ibfk_1` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`) ON DELETE CASCADE,
  CONSTRAINT `produto_chk_1` CHECK ((`valor` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `senhatemporaria` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuarioId` int NOT NULL,
  `senhaHash` varchar(255) NOT NULL,
  `dataExpiracao` datetime NOT NULL,
  `tentativas` int NOT NULL DEFAULT '0',
  `usadaEm` datetime DEFAULT NULL,
  `dataCriacao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_senhatemp_usuario` (`usuarioId`),
  CONSTRAINT `fk_senhatemp_usuario` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `tarefamembro` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tarefaId` int NOT NULL,
  `usuarioId` int NOT NULL,
  `statusAtribuicao` enum('pendente','aceito','concluido') DEFAULT 'pendente',
  `dataAtribuicao` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_tarefa_membro` (`tarefaId`,`usuarioId`),
  KEY `fk_membro_usuario` (`usuarioId`),
  CONSTRAINT `fk_membro_tarefa` FOREIGN KEY (`tarefaId`) REFERENCES `tarefas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_membro_usuario` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `tarefas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(70) NOT NULL,
  `descricao` varchar(255) DEFAULT NULL,
  `prazo` datetime DEFAULT NULL,
  `status` enum('pendente','em andamento','concluida') NOT NULL DEFAULT 'pendente',
  `equipeId` int NOT NULL,
  `criadoPor` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_tarefa_criador` (`criadoPor`),
  KEY `fk_tarefa_equipe` (`equipeId`),
  CONSTRAINT `fk_tarefa_criador` FOREIGN KEY (`criadoPor`) REFERENCES `usuario` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tarefa_equipe` FOREIGN KEY (`equipeId`) REFERENCES `equipe` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `usuario` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(70) NOT NULL,
  `email` varchar(70) NOT NULL,
  `senha` varchar(100) NOT NULL,
  `tipo` varchar(20) NOT NULL,
  `telefone` varchar(15) NOT NULL,
  `setor` varchar(70) NOT NULL,
  `cpf` char(11) DEFAULT NULL,
  `dataNascimento` date DEFAULT NULL,
  `funcao` varchar(70) DEFAULT NULL,
  `cnpj` char(14) DEFAULT NULL,
  `dataCadastro` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `role` varchar(45) NOT NULL,
  `codigo` int NOT NULL,
  `tipoPerfil` varchar(45) NOT NULL,
  `nomeUser` varchar(45) NOT NULL,
  `estadoBloqueio` enum('desbloqueado','bloqueado') NOT NULL DEFAULT 'desbloqueado',
  `motivoBloqueio` varchar(255) DEFAULT NULL,
  `dataBloqueio` datetime DEFAULT NULL,
  `bloqueadoPorId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `cpf` (`cpf`),
  UNIQUE KEY `cnpj` (`cnpj`),
  KEY `fk_usuario_bloqueadopor` (`bloqueadoPorId`),
  KEY `idx_usuario_estadobloqueio` (`estadoBloqueio`),
  CONSTRAINT `fk_usuario_bloqueadopor` FOREIGN KEY (`bloqueadoPorId`) REFERENCES `usuario` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_cpf_ou_cnpj` CHECK ((((`tipo` = _utf8mb4'PF') and (`cpf` is not null) and (`cnpj` is null)) or ((`tipo` = _utf8mb4'PJ') and (`cnpj` is not null) and (`cpf` is null)))),
  CONSTRAINT `usuario_chk_1` CHECK ((`tipo` in (_utf8mb4'PF',_utf8mb4'PJ')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `venda` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuarioId` int NOT NULL,
  `clienteId` int NOT NULL,
  `dataVenda` date NOT NULL,
  `avaliacao` int DEFAULT NULL,
  `valorTotal` decimal(10,2) NOT NULL,
  `canal` varchar(50) DEFAULT NULL,
  `statusVenda` enum('Pendente','Em Andamento','Concluída','Cancelada') NOT NULL DEFAULT 'Pendente',
  `observacao` varchar(255) DEFAULT NULL,
  `quantidade` int NOT NULL DEFAULT '0' COMMENT 'Número total de itens (INTEGER persistido para relatórios)',
  PRIMARY KEY (`id`),
  KEY `usuarioId` (`usuarioId`),
  KEY `clienteId` (`clienteId`),
  CONSTRAINT `venda_ibfk_1` FOREIGN KEY (`usuarioId`) REFERENCES `usuario` (`id`) ON DELETE CASCADE,
  CONSTRAINT `venda_ibfk_2` FOREIGN KEY (`clienteId`) REFERENCES `cliente` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `venda_chk_1` CHECK ((`avaliacao` between 1 and 5)),
  CONSTRAINT `venda_chk_2` CHECK ((`valorTotal` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

