# Readest Ultimate — Auditoria técnica inicial

> **Data:** 2026-12-05  
> **Branch analisada:** `ultimate-dev`  
> **Escopo:** inspeção estática do código, estrutura do repositório, documentação e testes existentes.  
> **Limitação:** nenhum build ou teste foi executado nesta auditoria; os resultados abaixo descrevem o que foi encontrado no código e nos arquivos, não uma validação funcional em dispositivo.

## 1. Resumo executivo

O Readest já é uma aplicação de leitura bastante abrangente. A estratégia correta para o Ultimate é **aprimorar e integrar capacidades existentes**, evitando criar sistemas paralelos para biblioteca, notas, estatísticas, IA ou sincronização.

A aplicação compartilha uma base TypeScript/React entre Web, desktop e mobile, com Tauri v2 para os alvos nativos. O núcleo de domínio e serviços está em `apps/readest-app/src/services`; a interface está principalmente em `src/app`, `src/components` e `src/store`. A renderização de livros usa Foliate, e o armazenamento possui implementações específicas por plataforma.

## 2. Arquitetura encontrada

| Camada | Implementação observada | Implicação para o Ultimate |
|---|---|---|
| Interface | Next.js 16, React 19, TypeScript | Novas telas devem reutilizar padrões e componentes atuais |
| Estado | Stores Zustand separados por domínio | Evitar um store global gigante |
| Leitura | Foliate e componentes em `app/reader` | Alterações no motor exigem testes de regressão de EPUB/PDF |
| Nativo | Tauri v2, Rust e plugins | Recursos Android precisam respeitar limites do WebView e plugins |
| Persistência | Serviços de banco e adaptadores web/nativo/node | Não criar persistência paralela sem necessidade |
| Sincronização | Motor provider-agnostic e adaptadores por provedor | Corrigir o motor ou adaptador existente, não criar outro sync |
| Backend | Rotas Next.js e serviços externos | Distinguir validação no cliente de regras efetivamente aplicadas no servidor |

Documentação de referência:
- `apps/readest-app/docs/architecture.md`
- `apps/readest-app/docs/code-layout.md`
- `apps/readest-app/docs/testing.md`

## 3. Inventário funcional

Os itens abaixo foram encontrados no README e/ou em módulos concretos do código. Isso não substitui testes funcionais de cada recurso.

### 3.1 Biblioteca — existente

- Biblioteca com organização em estantes e grupos.
- Tags em livros e operações em lote.
- Ordenação, agrupamento e filtros.
- Busca na biblioteca e no conteúdo.
- Edição de metadados e busca de capas.
- Importação, pastas monitoradas e fila de transferência.
- OPDS, Calibre e feeds.
- Histórico/estado de leitura e widgets/atalhos Android presentes no projeto.

Arquivos de referência:
- `src/store/libraryStore.ts`
- `src/services/libraryService.ts`
- `src/services/bookshelves/`
- `src/app/library/components/TaggingModal.tsx`
- `src/components/metadata/`

**Oportunidade:** melhorar a experiência e a interoperabilidade da biblioteca, não reimplementar tags, estantes ou metadados do zero. Coleções inteligentes baseadas em regras ainda precisam de uma auditoria específica antes de serem classificadas como ausentes.

### 3.2 Leitor — existente

- Modos de rolagem e paginação.
- Ajustes de fonte, layout e temas.
- Anotações, destaques, marcadores e notas.
- Notebook integrado ao leitor.
- Leitura paralela.
- Busca, dicionário, tradução e recursos de foco/velocidade.
- Suporte a EPUB, PDF, MOBI, KF8/AZW3, FB2, CBZ, TXT, HTML e Markdown declarado no README.
- Audiobooks, TTS e read-along com sincronização de texto/áudio.

**Oportunidade:** foco em qualidade de seleção, estabilidade, acessibilidade, desempenho e consistência entre formatos e plataformas.

### 3.3 Conhecimento e anotações — existente, com espaço de expansão

- Anotações e destaques com ferramentas próprias.
- Notebook por livro e busca.
- Exportação/importação de anotações.
- Utilitários de anotações globais.
- Integrações com Notion, Obsidian e Readwise expostas na interface.

Arquivos de referência:
- `src/app/reader/components/annotator/`
- `src/app/reader/components/notebook/`
- `src/app/reader/utils/globalAnnotations.ts`
- `src/components/settings/integrations/`

**Oportunidade:** unificar pesquisa e gestão global de notas, aprimorar exportação e referências bibliográficas e validar a fidelidade de sincronização. Não assumir que uma integração exibida na interface já oferece sincronização bidirecional completa.

### 3.4 IA — existente

- Serviço de IA com indexação de livros e recuperação de trechos (RAG).
- Chunking e embeddings.
- Provedores identificados: gateway de IA, Ollama e OpenRouter.
- Assistente contextual dentro do Notebook/leitor.
- Código adicional de recuperação e ferramentas no subsistema Reedy.

Arquivos de referência:
- `src/services/ai/`
- `src/services/reedy/`
- `src/app/reader/components/notebook/AIAssistant.tsx`

**Oportunidade:** melhorar citações verificáveis, transparência sobre contexto enviado, controles de privacidade, gestão de indexação e experiência de estudo. Resumos e assistente não devem ser duplicados sem antes auditar o fluxo Reedy atual.

### 3.5 Estatísticas — existente

- Banco e serviços de estatísticas.
- Tempo de leitura, velocidade, sessões e totais.
- Calendário, heatmap, gráficos e estatísticas por livro.
- Sincronização e backup de estatísticas.

Arquivos de referência:
- `src/services/statistics/`
- `src/components/stats/`
- `src/app/reader/components/ReadingStatsTracker.tsx`
- `src/services/backupService.ts`

**Oportunidade:** relatórios, metas e apresentação mais rica, sem criar outro rastreador de tempo.

### 3.6 Sincronização e integrações — existente

Foram encontrados adaptadores para:
- Google Drive
- OneDrive
- iCloud
- S3
- WebDAV
- KOReader Sync
- Além de integrações com ABS, LocalSend, Notion, Obsidian, Readwise, Hardcover, BookOrbit, Grimmory e Pagebound.

O motor de sincronização de arquivos é compartilhado e possui lógica de merge, tombstones, logs, transferências e resultados detalhados.

Arquivos de referência:
- `src/services/sync/file/engine.ts`
- `src/services/sync/file/`
- `src/services/sync/providers/`
- `src/components/settings/integrations/`

**Oportunidade:** robustez, recuperação, diagnóstico, conflitos e compatibilidade de dados entre versões e provedores.

### 3.7 Backup — existente

O serviço de backup já considera biblioteca, arquivos de livros, estatísticas, vocabulário e configurações. Credenciais são explicitamente opcionais, pois o arquivo de backup pode não ser criptografado.

Arquivo de referência:
- `src/services/backupService.ts`

**Oportunidade:** validar restauração, integridade, portabilidade e experiência de recuperação antes de propor outro sistema de backup.

## 3.8 Acesso Premium no fork — alterado, com limites de backend

O fork altera os gates de produto no cliente para disponibilizar os recursos Premium sem depender do plano:
- O gate central `isCustomizationAllowed` permite todos os planos e estados de compra.
- Os gates de cloud sync, cache offline de TTS, downloads offline do Audiobookshelf, Anki e pareamento Nearby ficam desligados.
- O limite de dispositivos no cliente passa a ser ilimitado.
- Tradutores e serviços TTS configurados pelo próprio usuário ficam disponíveis sem paywall.
- O catálogo e os tiers de voz do Readest Voice deixam de ser bloqueados por plano no cliente.
- A comparação de planos/ofertas continua oculta na página de conta.
- Email-in foi liberado nos endpoints do app e o Worker do fork não consulta mais o plano para rejeitar mensagens.

**Auditoria dos gates no servidor:** além dos controles de interface, foram revisadas as rotas de Readest Voice. O endpoint de catálogo/warmup, as rotas de streaming e os jobs passam por `gateReadestVoice`, que usa `isTTSInPlan`; a seleção de motores usa `isVoiceTierInPlan` por meio de `isVoiceInPlan`. No fork, ambas as funções retornam `true` para todos os planos, então Free e Lifetime não recebem mais `PLAN_REQUIRED` nem `VOICE_TIER_REQUIRED` por tier. Os testes de rota correspondentes foram atualizados para cobrir esse comportamento.

**Limite importante:** desbloquear um gate de interface ou de entitlement não cria recursos de backend. Permanecem as cotas de armazenamento, tradução e síntese hospedada (Readest Voice); no estado atual, a cota diária de síntese hospedada para Free e Lifetime é zero, salvo override de configuração no deployment. Pré-visualizações de voz continuam com sua pequena franquia própria; limites de tamanho de janela, concorrência, autenticação, validação de voz e cobrança por caracteres continuam ativos. OAuth, permissões dos provedores, allowlist de remetentes, limites de inbox e disponibilidade dos serviços também continuam valendo. Se a build usar serviços hospedados pelo upstream, o código do fork não altera as regras nem os limites desse serviço remoto.

Os testes unitários que codificavam os gates antigos foram atualizados para a nova regra. Há workflows separados para regressões Premium e Google Drive, além do build Android acionado por alterações de código. Ainda precisam ser executados no CI; a alteração dos testes e a existência dos workflows não são evidência de aprovação.

## 4. Testes e validação existentes

A documentação descreve diferentes níveis de teste:
- Vitest unitário.
- Chromium e WebKit para testes de navegador.
- Testes de integração dentro do Tauri.
- Testes E2E em Android com adb/CDP.
- E2E com WebDriverIO e Playwright.
- Testes Rust.

Na árvore analisada há milhares de arquivos de teste sob `src/__tests__`, incluindo testes de biblioteca, anotações, IA, estatísticas, sincronização e Android. Foram identificados, entre outros:
- 184 arquivos `.browser.test.*`.
- 6 arquivos `.android.test.*`.
- 6 arquivos `.tauri.test.*`.
- 13 arquivos com foco em Google Drive.
- 44 arquivos relacionados a anotações/Notebook.

Essas quantidades são arquivos encontrados na árvore, não quantidade de casos de teste executados. Nenhuma suíte foi executada durante esta inspeção. Os workflows focados já estão versionados na branch, mas o GitHub Actions não gerou uma execução para os commits criados por esta integração.

**Recomendação:** antes de grandes mudanças, estabelecer um baseline reproduzível no CI e executar testes direcionados por domínio. Para a prioridade Android, os testes em dispositivo real continuam essenciais para gestos, seleção e comportamento do WebView.

## 5. Riscos e pendências prioritárias

### P0 — Google Drive e preservação da biblioteca

A causa provável ficou muito mais clara após comparar o código do fork com o patcher público usado para gerar o antigo Readest GMod.

**Evidências encontradas:**
- A build atual do fork usa, por padrão, o OAuth Client ID nativo oficial do Readest, cujo project number é `209390247301`, em `buildGoogleDriveProvider.ts`.
- O patcher Readest GMod publica como client ID padrão `433627266031-77n0mfpr6e88vv80luhiafp9h07kh8lb.apps.googleusercontent.com`, cujo project number é `433627266031`. O patcher também permite que o usuário substitua esse ID por um próprio; portanto, o ID efetivamente usado na instalação antiga ainda precisa ser confirmado.
- Ambas as implementações usam `https://www.googleapis.com/auth/drive.file`. A documentação oficial do Google define esse escopo como acesso apenas a arquivos que o usuário abre com o app ou compartilha com ele por meio do Google Picker/seletor de arquivos.
- O provedor atual procura a pasta `Readest` a partir da raiz do Drive e interpreta a ausência de uma pasta como uma listagem vazia. Em seguida, o fluxo de escrita pode criar uma nova cadeia de pastas. Isso explica tecnicamente o comportamento observado sem exigir que os 23 livros tenham sido apagados.

**Conclusão provisória:** se a instalação antiga usou o client ID padrão do GMod, ela e a build atual estão em projetos OAuth distintos. Como o acesso é limitado por arquivo e por aplicativo, a build atual provavelmente não recebeu autorização para os arquivos que o GMod criou. A diferença entre os IDs, combinada ao escopo `drive.file`, é uma explicação forte para a pasta antiga ficar invisível. Não é possível afirmar que o ID antigo foi esse sem confirmar se houve override de credenciais no patcher.

**Caminho técnico preferido:** manter `drive.file` — não pedir acesso amplo a todo o Drive — e avaliar uma ação explícita de **Localizar biblioteca existente** usando o fluxo oficial Google Picker para desktop/mobile. A documentação do Google prevê `trigger_onepick=true`, `allow_folder_selection=true` e o retorno `picked_file_ids` no callback OAuth.

**Ressalva de autorização:** selecionar uma pasta não deve ser tratado como autorização automática de todos os descendentes. O escopo `drive.file` é descrito pelo Google como autorização por arquivo selecionado/criado. Relatos técnicos indicam que a seleção de uma pasta pode expor apenas a pasta, não seus documentos internos. A implementação precisa consultar `capabilities.canListChildren` e testar a listagem real em uma pasta descartável. Se os filhos não estiverem acessíveis, o fluxo terá de permitir selecionar os arquivos necessários individualmente (incluindo `library.json` e os arquivos dos livros) e construir uma importação baseada nos IDs explicitamente autorizados.

Arquivos do fork:
- `src/services/sync/providers/gdrive/GoogleDriveProvider.ts`
- `src/services/sync/providers/gdrive/connectGoogleDrive.ts`
- `src/services/sync/providers/gdrive/buildGoogleDriveProvider.ts`
- `src/services/sync/providers/gdrive/googleOAuthConfig.ts`
- `src/services/sync/providers/oauth/oauthFlow.ts`
- `src/services/sync/providers/oauth/parseRedirect.ts`

Referências externas:
- [Escopos da API Google Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [Google Picker para desktop e mobile](https://developers.google.com/workspace/drive/picker/guides/desktop-mobile-picker)

Regras para investigação:
1. Não excluir nem renomear a pasta antiga.
2. Não executar sincronização destrutiva sobre a biblioteca real.
3. Confirmar se a instalação antiga usou o client ID padrão do GMod ou um ID próprio.
4. Implementar e testar o fluxo de seleção com uma pasta descartável contendo arquivos de amostra.
5. Confirmar leitura dos arquivos descendentes antes de oferecer migração.
6. Na migração real, copiar primeiro e validar contagem, hashes/metadados e amostras; só depois considerar qualquer alteração na pasta antiga.

### P0 — Assinatura de APK de release

O workflow do fork possui build Android ARM64, mas a assinatura precisa ser persistente para que uma instalação futura seja atualizável sem desinstalar o aplicativo. Uma chave de debug efêmera do runner não serve como identidade de assinatura permanente.

Pendente:
- Configurar keystore persistente.
- Guardar arquivo e senhas em GitHub Actions Secrets.
- Validar assinatura e atualização sobre a versão anterior.
- Nunca versionar credenciais no repositório.

### P1 — Compatibilidade com upstream

- Revisar periodicamente mudanças upstream nos arquivos modificados pelo fork.
- Preservar package ID, identidade visual e configurações Android customizadas.
- Manter os patches de acesso Premium isolados e testados.
- Não assumir que uma alteração local de interface também remove validações do servidor; auditar cada fluxo separadamente.

### P1 — Matriz de funcionalidades

O README é útil para inventário, mas não prova qualidade, disponibilidade em todas as plataformas ou completude de integrações. Cada domínio deve receber uma auditoria de implementação e critérios de aceitação antes de receber novas funcionalidades.

## 6. Sequência recomendada

1. **Estabilização Android:** assinatura persistente, build e atualização testáveis.
2. **Google Drive:** reproduzir o problema em ambiente descartável e documentar solução segura.
3. **Baseline de qualidade:** mapear testes obrigatórios e regressões do fork.
4. **Biblioteca:** auditar smart shelves, filtros, tags, metadados e duplicatas para encontrar lacunas reais.
5. **Knowledge Hub:** auditar exportação, pesquisa global e relações entre notas.
6. **IA:** avaliar qualidade de RAG, citações, privacidade e indexação.
7. **Polimento:** desempenho, acessibilidade, UX Android e consistência de formatos.

## 7. Decisões que esta auditoria recomenda

- Não criar um segundo motor de biblioteca.
- Não criar um segundo banco de estatísticas.
- Não criar um segundo mecanismo de anotações.
- Não substituir o motor de sincronização antes de entender seus contratos e testes.
- Priorizar confiabilidade e recuperação de dados antes de recursos experimentais.
- Manter o trabalho de produto na branch `ultimate-dev` e promover para `main` somente após validação.

## 8. Próxima tarefa técnica

**Prototipar a autorização granular e a recuperação segura da biblioteca antiga do Google Drive.**

O primeiro experimento deve selecionar uma pasta descartável, inspecionar `picked_file_ids`, consultar `capabilities.canListChildren` e tentar listar/ler arquivos. Não assumir autorização herdada. Se necessário, repetir com seleção múltipla dos arquivos individuais. Só depois implementar a migração dos 23 livros.
