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

Essas quantidades são arquivos encontrados na árvore, não quantidade de casos de teste executados. Nenhuma suíte foi executada durante esta inspeção.

**Recomendação:** antes de grandes mudanças, estabelecer um baseline reproduzível no CI e executar testes direcionados por domínio. Para a prioridade Android, os testes em dispositivo real continuam essenciais para gestos, seleção e comportamento do WebView.

## 5. Riscos e pendências prioritárias

### P0 — Google Drive e preservação da biblioteca

O código atual documenta explicitamente o uso do escopo OAuth `drive.file`, que limita a visibilidade aos arquivos criados ou disponibilizados ao aplicativo. O provedor trata o Drive como um namespace privado da aplicação, começando em `root`.

Isso é compatível com o sintoma observado de uma pasta antiga criada por outro cliente/aplicativo não aparecer, enquanto uma pasta nova `Readest` é criada. **É uma hipótese técnica forte, não uma causa definitivamente comprovada**: ainda precisamos confirmar qual OAuth client ID foi usado na instalação antiga e na build atual, e testar a visibilidade da pasta com uma cópia descartável.

Arquivos de referência:
- `src/services/sync/providers/gdrive/GoogleDriveProvider.ts`
- `src/services/sync/providers/gdrive/connectGoogleDrive.ts`
- `src/services/sync/providers/gdrive/buildGoogleDriveProvider.ts`
- `src/services/sync/providers/gdrive/googleOAuthConfig.ts`

Regras para investigação:
1. Não excluir nem renomear a pasta antiga.
2. Não executar sincronização destrutiva sobre a biblioteca real.
3. Identificar os client IDs e escopos efetivos das duas instalações.
4. Testar com pasta e livros de cópia.
5. Definir estratégia de migração/importação somente depois de comprovar acesso e recuperação.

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

**Investigar o acesso à biblioteca antiga do Google Drive sem alterar dados reais.**

Entrega esperada:
- Identidade OAuth da build atual e, se possível, da instalação antiga.
- Escopos efetivos e limites de visibilidade.
- Teste controlado de listagem de pastas.
- Plano de migração que preserve os 23 livros e seus metadados.
