# Readest Ultimate — Roadmap mestre

> **Status:** roadmap vivo. As caixas marcadas refletem alterações presentes em `ultimate-dev`; itens que dependem de CI, dispositivo ou serviços externos permanecem pendentes.
>
> **Repositório:** [nowaygabi/readest](https://github.com/nowaygabi/readest)  
> **Upstream:** [readest/readest](https://github.com/readest/readest)  
> **Branch de desenvolvimento:** `ultimate-dev`  
> **Plataforma prioritária de validação:** Android ARM64

## 1. Visão e princípios

Evoluir o Readest em um leitor digital completo para leitura, organização de bibliotecas, estudo e gestão de conhecimento, preservando a identidade original do Readest.

Princípios:

- Preservar nome, ícone, package ID, identidade visual e créditos do Readest.
- Aproveitar e aprimorar recursos existentes antes de criar duplicatas.
- Priorizar integridade dos livros, progresso, notas e metadados.
- Adotar abordagem offline-first sempre que tecnicamente possível.
- Manter compatibilidade com o upstream e reduzir divergências desnecessárias.
- Não introduzir telemetria, serviços pagos ou dependências externas sem justificativa e transparência.
- Toda funcionalidade precisa de critérios de aceitação e testes.
- Não declarar uma tarefa concluída apenas porque o código foi escrito.

## 2. Legenda de status

- **[EXISTENTE — verificar]** recurso anunciado ou presente no upstream; auditar implementação e limitações antes de alterar.
- **[MELHORIA]** capacidade existente que pode ser refinada.
- **[NOVO]** proposta que precisa de investigação e implementação.
- **[CRÍTICO]** segurança, integridade de dados, build ou estabilidade.
- **[EXPERIMENTAL]** ideia sujeita a prova de conceito e avaliação de viabilidade.

Os status são indicativos e devem ser atualizados após auditoria do código da branch de trabalho.

---

## 3. Fase 0 — Fundação, governança e segurança

### 3.1 Git e fluxo de desenvolvimento

- [x] Manter `main` como linha estável.
- [x] Usar `ultimate-dev` como branch de integração das melhorias Ultimate.
- [ ] Criar branches curtas `feature/*`, `fix/*`, `docs/*` e `chore/*`.
- [ ] Definir convenção de commits.
- [x] Registrar decisões arquiteturais relevantes.
- [x] Documentar patches exclusivos do fork.
- [x] Definir processo de atualização a partir de `readest/readest`.
- [ ] Revisar conflitos e alterações upstream antes de integrar.
- [ ] Manter changelog das alterações Ultimate.
- [x] Exigir revisão e testes antes de promover alterações para `main`.

### 3.2 Android e distribuição

- [ ] [CRÍTICO] Configurar uma keystore de release persistente e protegida.
- [ ] [CRÍTICO] Guardar keystore e senhas em GitHub Actions Secrets.
- [ ] [CRÍTICO] Garantir que versões futuras mantenham assinatura compatível.
- [ ] Separar builds Debug e Release.
- [ ] Separar artefatos de desenvolvimento e produção.
- [ ] Validar package ID `com.bilingify.readest` e branding original.
- [ ] Validar instalação limpa e atualização sobre versão anterior.
- [ ] Verificar assinatura, arquitetura e integridade dos APKs no CI.
- [ ] Documentar recuperação e rotação de credenciais.
- [ ] Avaliar geração de checksums e notas de release.

### 3.3 CI, testes e manutenção

- [ ] Executar lint, typecheck e testes relevantes no CI.
- [x] Criar testes de regressão para funcionalidades customizadas.
- [x] Criar workflows focados para regressões Premium e Google Drive.
- [ ] Executar os workflows e obter resultados verdes antes de promover a branch.
- [ ] Criar testes de migração e persistência.
- [ ] Criar matriz de testes para Android ARM64.
- [ ] Automatizar changelog e versionamento quando apropriado.
- [ ] Auditar dependências e vulnerabilidades.
- [ ] Documentar processo de build sem depender de computador local da usuária.

### 3.4 Política de acesso Premium do fork

- [x] Remover paywalls de entitlement no cliente para recursos Premium locais e integrações.
- [x] Ocultar a comparação de planos e ofertas de assinatura na página de conta.
- [x] Liberar email-in nos endpoints do app e no Worker do fork.
- [x] Preservar autenticação, permissões dos provedores, allowlists e controles antiabuso.
- [x] Manter cotas de armazenamento, tradução e serviços hospedados; o fork não deve fingir que desbloquear a interface cria capacidade de backend.
- [ ] Auditar limites restantes de APIs e dependências de serviços hospedados/upstream.
- [ ] Validar as regressões Premium em CI.


---

## 4. Fase 1 — Biblioteca Ultimate

### 4.1 Organização

- [ ] [MELHORIA] Auditar estantes, coleções e filtros já existentes.
- [ ] [NOVO] Tags personalizadas com cores.
- [ ] [NOVO] Coleções inteligentes baseadas em regras.
- [ ] [MELHORIA] Ordenação por múltiplos critérios.
- [ ] [NOVO] Ordenação manual por arrastar e soltar, se compatível com as plataformas.
- [ ] [NOVO] Agrupamento por série, autor, idioma e gênero.
- [ ] [NOVO] Lista de desejos e listas personalizadas.
- [ ] [MELHORIA] Histórico de leitura e estados de leitura.
- [ ] [NOVO] Detecção de registros e arquivos duplicados.
- [ ] [NOVO] Mesclagem segura de metadados duplicados.
- [ ] [NOVO] Identificação de arquivos órfãos e gerenciamento de armazenamento.

### 4.2 Metadados

- [ ] [MELHORIA] Revisar edição manual de metadados.
- [ ] [NOVO] Busca de ISBN e metadados em fontes configuráveis.
- [ ] [NOVO] Busca e atualização de capas.
- [ ] [NOVO] Edição de metadados em lote.
- [ ] [NOVO] Identificação de séries e número do volume.
- [ ] [NOVO] Detecção de metadados incompletos ou inconsistentes.
- [ ] Preservar metadados locais quando uma fonte externa retornar dados conflitantes.

### 4.3 Pesquisa

- [ ] [MELHORIA] Auditar pesquisa atual na biblioteca e no conteúdo.
- [ ] [NOVO] Busca global por título, autor, ISBN, tags e coleção.
- [ ] [NOVO] Filtros combináveis e operadores de pesquisa.
- [ ] [NOVO] Histórico de pesquisas.
- [ ] [NOVO] Pesquisa por frase exata.
- [ ] [EXPERIMENTAL] Pesquisa semântica local ou por provedor opcional.

---

## 5. Fase 2 — Experiência de leitura

### 5.1 Tipografia e layout

- [ ] [MELHORIA] Auditar configurações de fonte, margens e espaçamento existentes.
- [ ] [NOVO] Importação e gerenciamento de fontes personalizadas.
- [ ] [NOVO] Perfis de leitura reutilizáveis.
- [ ] [NOVO] Configurações por livro e configurações globais.
- [ ] [MELHORIA] Controle de altura de linha, recuo, largura e margens.
- [ ] [NOVO] Pré-visualização das configurações.
- [ ] [MELHORIA] Temas, contraste e leitura noturna.
- [ ] [NOVO] Paletas personalizadas e compartilháveis, se viável.

### 5.2 Navegação e interação

- [ ] [MELHORIA] Auditar paginação, rolagem, marcadores e navegação por capítulos.
- [ ] [NOVO] Gestos configuráveis.
- [ ] [NOVO] Ações personalizáveis para zonas de toque.
- [ ] [NOVO] Histórico de posições anteriores.
- [ ] [MELHORIA] Melhorar seleção e compartilhamento de texto.
- [ ] [MELHORIA] Melhorar experiência de leitura com uma mão.
- [ ] [MELHORIA] Melhorar navegação em telas grandes e dobráveis.

### 5.3 Acessibilidade

- [ ] [MELHORIA] Auditar TalkBack e semântica dos controles.
- [ ] Melhorar contraste e suporte a fontes grandes.
- [ ] Revisar alvos de toque.
- [ ] Melhorar navegação por teclado.
- [ ] Avaliar régua de leitura e modos de foco.
- [ ] Testar diferentes escalas de tela e preferências do sistema.

---

## 6. Fase 3 — Formatos e compatibilidade

- [ ] Criar corpus de arquivos de teste representativos.
- [ ] Auditar EPUB 2 e EPUB 3.
- [ ] Testar fontes incorporadas, tabelas, imagens e notas de rodapé.
- [ ] Testar EPUBs de layout fixo e conteúdo complexo.
- [ ] Auditar PDF, documentos grandes e seleção de texto.
- [ ] Investigar OCR para PDFs digitalizados.
- [ ] Auditar MOBI/KF8/AZW3, FB2, CBZ/CBR, TXT, HTML e Markdown conforme suporte upstream.
- [ ] Melhorar mensagens para arquivos inválidos ou não suportados.
- [ ] [EXPERIMENTAL] Avaliar DOCX, RTF, DjVu e XPS.
- [ ] Só adicionar novos formatos após avaliar bibliotecas, licenças, manutenção e desempenho.

---

## 7. Fase 4 — Highlights, notas e Knowledge Hub

### 7.1 Anotações

- [ ] [MELHORIA] Auditar seleção, destaques e notas atuais.
- [ ] [NOVO] Cores e categorias personalizadas.
- [ ] [NOVO] Tags para destaques.
- [ ] [NOVO] Busca global de highlights e notas.
- [ ] [NOVO] Filtros por livro, capítulo, data, autor e tag.
- [ ] [NOVO] Exportação em lote.
- [ ] [NOVO] Citações com referência bibliográfica e localização.
- [ ] [NOVO] Notas independentes de livros.
- [ ] [NOVO] Cadernos por livro e caderno global.

### 7.2 Central de conhecimento

- [ ] [NOVO] Painel unificado de notas, citações e destaques.
- [ ] [NOVO] Relações e referências cruzadas entre notas.
- [ ] [NOVO] Coleções de conhecimento.
- [ ] [NOVO] Pesquisa em todo o conteúdo anotado.
- [ ] [EXPERIMENTAL] Grafo de conhecimento.
- [ ] [EXPERIMENTAL] Relações entre conceitos, autores e livros.

### 7.3 Exportação e bibliografia

- [ ] [MELHORIA] Revisar exportação Markdown e templates existentes.
- [ ] [NOVO] Exportação HTML, CSV e JSON.
- [ ] [NOVO] Modelos de exportação configuráveis.
- [ ] [NOVO] Integração aprimorada com Notion.
- [ ] [NOVO] Integração com Obsidian.
- [ ] [EXPERIMENTAL] Integração com Zotero e Readwise.
- [ ] [NOVO] Referências APA, MLA e ABNT.
- [ ] [NOVO] Exportação BibTeX e RIS.

---

## 8. Fase 5 — Sincronização, backup e armazenamento

> **Regra de segurança:** não executar migração, exclusão ou sincronização destrutiva na biblioteca real sem backup validado. Os testes devem usar cópias.

### 8.1 Google Drive — investigação prioritária

- [ ] [CRÍTICO] Reproduzir o problema da biblioteca preexistente com 23 livros.
- [x] [CRÍTICO] Identificar identidade OAuth padrão, client IDs publicados e escopo `drive.file`; confirmar o ID efetivamente usado na instalação antiga ainda depende de evidência do dispositivo.
- [x] [CRÍTICO] Verificar na documentação do Google as limitações do escopo `drive.file` e acesso por seleção explícita.
- [x] [CRÍTICO] Mapear estaticamente como o Readest encontra a pasta raiz e resolve diretórios.
- [x] [CRÍTICO] Implementar um probe inicial Google Picker sem escrita, com token temporário e inspeção de permissões.
- [ ] [CRÍTICO] Definir e implementar estratégia segura para importar a biblioteca antiga após validar o acesso real.
- [ ] Evitar criação automática de pastas duplicadas.
- [ ] Melhorar diagnóstico e logs de sincronização.
- [ ] Testar leitura, escrita, renomeação e exclusão em ambiente descartável.
- [ ] Testar conflitos e recuperação de interrupções.
- [ ] Validar persistência de autenticação entre atualizações.

### 8.2 Sincronização geral

- [ ] [MELHORIA] Auditar sincronização de livros, progresso e biblioteca.
- [ ] Sincronizar seletivamente progresso, marcadores, notas, metadados e configurações.
- [ ] Detectar alterações concorrentes.
- [ ] Resolver conflitos sem sobrescrever dados silenciosamente.
- [ ] Preservar alterações feitas offline.
- [ ] Registrar operações e resultados.
- [ ] Permitir reprocessar operações que falharam.

### 8.3 Provedores e backup

- [ ] [MELHORIA] Auditar Google Drive e provedores já existentes.
- [ ] [EXPERIMENTAL] Avaliar Dropbox, OneDrive e WebDAV.
- [ ] [EXPERIMENTAL] Avaliar armazenamento S3 compatível e servidor próprio.
- [ ] [EXPERIMENTAL] Avaliar Syncthing por meio de integração suportável.
- [ ] [NOVO] Backup manual e automático.
- [ ] [NOVO] Histórico de versões.
- [ ] [NOVO] Restauração seletiva e completa.
- [ ] [NOVO] Verificação de integridade de backups.
- [ ] [NOVO] Exportação portátil de todos os dados do usuário.
- [ ] [NOVO] Criptografia opcional de backups.

---

## 9. Fase 6 — IA, dicionário e aprendizagem

### 9.1 Assistente de leitura

- [ ] [MELHORIA] Auditar integrações de IA existentes antes de adicionar provedores.
- [ ] Perguntas sobre livro, capítulo ou trecho.
- [ ] Resumos de capítulos e livros.
- [ ] Explicação de conceitos e referências.
- [ ] Análise de personagens e temas.
- [ ] Comparação de trechos.
- [ ] Glossários e linhas do tempo.
- [ ] Perguntas de revisão e fichamentos.
- [ ] Exibir trechos e localizações que fundamentam as respostas.
- [ ] Indicar quando a informação não está no texto.

### 9.2 Provedores e privacidade

- [ ] Configuração de provedores e modelos.
- [ ] Endpoints personalizados quando suportados.
- [ ] Gerenciamento seguro de chaves.
- [ ] Controle de consumo e custos.
- [ ] Opção de desativar IA.
- [ ] [EXPERIMENTAL] Modelos locais, condicionados a desempenho e memória.
- [ ] Informar claramente quais dados são enviados a serviços externos.

### 9.3 Dicionário e idiomas

- [ ] [MELHORIA] Auditar dicionários e tradutores existentes.
- [ ] Histórico e favoritos de palavras.
- [ ] Pronúncia e etimologia quando disponíveis.
- [ ] Glossário pessoal.
- [ ] Tradução contextual de trechos.
- [ ] Visualização lado a lado do original e tradução.
- [ ] [EXPERIMENTAL] Modo de leitura bilíngue.
- [ ] Vocabulário salvo e exercícios de revisão.
- [ ] Dicionários offline quando houver fontes licenciadas adequadas.

---

## 10. Fase 7 — Áudio e audiobooks

- [ ] [MELHORIA] Auditar TTS, audiobooks e Media Session.
- [ ] Melhorar destaque de palavra e frase durante TTS.
- [ ] Melhorar controles de reprodução em segundo plano.
- [ ] Melhorar retomada de posição.
- [ ] Temporizador de sono.
- [ ] Fila de leitura.
- [ ] Perfis de voz e velocidade por idioma.
- [ ] Marcadores vinculados a posições de áudio.
- [ ] Notas vinculadas ao tempo do áudio.
- [ ] Melhorar sincronização entre texto e narração.
- [ ] Testar interrupções, chamadas e retomada no Android.

---

## 11. Fase 8 — Estatísticas e produtividade

- [ ] [MELHORIA] Auditar estatísticas existentes.
- [ ] Tempo de leitura por livro e período.
- [ ] Sessões e histórico de leitura.
- [ ] Velocidade de leitura, com métricas explicadas.
- [ ] Estimativa de conclusão.
- [ ] Metas diárias, semanais e por livro.
- [ ] Calendário e histórico visual.
- [ ] Relatórios mensais e anuais.
- [ ] Estatísticas por autor, gênero e idioma.
- [ ] Exportação dos dados.
- [ ] Lembretes opcionais e sessões focadas.
- [ ] [EXPERIMENTAL] Temporizador Pomodoro.

---

## 12. Fase 9 — Integrações e ecossistema

- [ ] [MELHORIA] Auditar OPDS, Calibre, Readwise, Notion e Hardcover existentes.
- [ ] Melhorar importação de biblioteca do Calibre.
- [ ] Melhorar sincronização de metadados com Calibre.
- [ ] [EXPERIMENTAL] Integração com Zotero.
- [ ] [EXPERIMENTAL] Integração com Obsidian.
- [ ] [EXPERIMENTAL] Integração com outros gerenciadores de leitura.
- [ ] Webhooks para eventos da biblioteca.
- [ ] API local para automações, se segura e compatível com a arquitetura.
- [ ] Compartilhamento de listas, coleções, notas e citações.
- [ ] Exportação em formatos abertos e portáveis.

---

## 13. Fase 10 — Recursos avançados experimentais

- [ ] Comparação de traduções e edições.
- [ ] Leitura paralela de múltiplos documentos.
- [ ] Modo acadêmico.
- [ ] Modo de foco por parágrafo.
- [ ] Pesquisa semântica.
- [ ] Recomendações baseadas em preferências explícitas.
- [ ] Mapas conceituais.
- [ ] Editor Markdown e fichamento estruturado.
- [ ] Anotações manuscritas sobre páginas.
- [ ] Desenho e marcações com caneta.
- [ ] Reconhecimento de escrita manual.
- [ ] OCR e extração de texto aprimorados.

Cada item experimental precisa de prova de conceito, análise de dependências e avaliação de impacto antes de entrar no produto estável.

---

## 14. Fase 11 — Android, desempenho e acessibilidade

- [ ] Melhorar integração com seletor de arquivos e compartilhamento Android.
- [ ] Revisar permissões e acesso a armazenamento.
- [ ] Melhorar navegação por gestos e teclado.
- [ ] Melhorar notificações e reprodução em segundo plano.
- [ ] Avaliar widgets e atalhos.
- [ ] Melhorar suporte a tablets e dobráveis.
- [ ] Reduzir consumo de memória e bateria.
- [ ] Otimizar inicialização, capas, cache e abertura de livros grandes.
- [ ] Testar dispositivos com memória limitada.
- [ ] Revisar TalkBack, contraste, fontes grandes e alvos de toque.

---

## 15. Fase 12 — Segurança e qualidade

- [ ] Auditar armazenamento local e credenciais.
- [ ] Revisar tokens OAuth e escopos.
- [ ] Testar corrupção e recuperação de banco de dados.
- [ ] Testar encerramento inesperado durante leitura e sincronização.
- [ ] Testar importação e exportação em lote.
- [ ] Testar migrações entre versões.
- [ ] Testar instalação limpa e atualização de APK.
- [ ] Testar sincronização simultânea e offline.
- [ ] Testar arquivos malformados e grandes.
- [ ] Criar matriz de compatibilidade por formato.
- [ ] Auditar dependências e licenças.
- [ ] Validar acessibilidade e desempenho.

---

## 16. Critérios de conclusão de tarefas

Uma tarefa só pode ser marcada como concluída quando:

1. O comportamento esperado está descrito.
2. A implementação está na branch apropriada.
3. Os testes relevantes foram executados.
4. Não há regressões conhecidas nas áreas afetadas.
5. O impacto em dados, privacidade e sincronização foi avaliado.
6. A documentação foi atualizada quando necessário.
7. O resultado foi validado no alvo aplicável, especialmente Android ARM64 quando pertinente.

## 17. Ordem macro de execução

| Etapa | Foco | Condição para avançar |
|---|---|---|
| 0 | Fundação, assinatura e CI | Build reproduzível e atualização segura |
| 1 | Biblioteca | Organização e integridade validadas |
| 2 | Leitura | Experiência e regressões testadas |
| 3 | Formatos | Corpus de compatibilidade aprovado |
| 4 | Knowledge Hub | Notas e exportação confiáveis |
| 5 | Sincronização e backup | Recuperação e conflitos validados |
| 6 | IA e aprendizagem | Privacidade e referências verificáveis |
| 7 | Áudio | Reprodução e retomada estáveis |
| 8 | Estatísticas | Métricas consistentes |
| 9 | Integrações | Falhas externas não comprometem dados |
| 10 | Experimentos | Provas de conceito aprovadas |
| 11 | Android | Desempenho e acessibilidade validados |
| 12 | Qualidade | Regressão completa antes da release |

## 18. Registro de execução

As tarefas devem ser convertidas em issues pequenas e rastreáveis. Cada issue deve conter:

- Identificador e título.
- Problema que resolve.
- Estado atual no upstream.
- Resultado esperado.
- Escopo e módulos afetados.
- Dependências.
- Critérios de aceitação.
- Plano de testes.
- Riscos e estratégia de rollback.

**Este roadmap é vivo:** atualizar prioridades e status após auditorias do código, feedback de uso e mudanças no upstream. Não assumir que todos os itens são necessários ou tecnicamente viáveis sem investigação.


---

## 19. Baseline encontrado na auditoria técnica

Antes de abrir tarefas para implementar algo, consultar [`docs/ultimate/TECHNICAL_AUDIT.md`](docs/ultimate/TECHNICAL_AUDIT.md). O código atual já possui, entre outros:

- Biblioteca com estantes/grupos, tags, filtros, ordenação, busca e edição de metadados.
- Leitura paralela, anotações, Notebook, dicionários, tradução, TTS, audiobooks e read-along.
- IA com indexação/RAG, assistente contextual e múltiplos provedores.
- Estatísticas com banco, gráficos, calendário, heatmap e sincronização.
- Integrações com Google Drive, OneDrive, iCloud, S3, WebDAV, KOReader Sync, OPDS/Calibre, Notion, Obsidian e Readwise, além de outros serviços.
- Backup de biblioteca, estatísticas, vocabulário e configurações.

Esses recursos devem ser tratados como **existentes, sujeitos a validação e aprimoramento**, não como tarefas para reconstruir do zero. A lista de funcionalidades novas precisa ser refinada após auditoria por domínio.

**Prioridades técnicas confirmadas para investigação:**
1. Preservação e migração segura da biblioteca antiga do Google Drive.
2. Assinatura persistente do APK Release para permitir atualizações.
3. Baseline automatizado de testes e regressões do fork.
4. Auditoria de lacunas reais na biblioteca, Knowledge Hub e IA.
