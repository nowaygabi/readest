# Google Drive — plano de recuperação segura da biblioteca antiga

> **Branch:** `ultimate-dev`  
> **Status:** investigação e desenho; nenhum dado do usuário foi acessado ou alterado.  
> **Objetivo:** recuperar os livros da pasta antiga criada pelo Readest GMod sem apagar, renomear ou sobrescrever a origem.

## 1. Diagnóstico atual

A build atual usa o OAuth Client ID nativo padrão do Readest (`209390247301-ctpmep68ppfa56r1b8tr35e4qi4p60kq.apps.googleusercontent.com`). O patcher público do Readest GMod usa por padrão outro Client ID (`433627266031-77n0mfpr6e88vv80luhiafp9h07kh8lb.apps.googleusercontent.com`), mas permite override. Os dois usam `drive.file`.

Com `drive.file`, a autorização é granular: o app pode criar arquivos e acessar arquivos que o usuário abre/seleciona com o app via Google Picker. Portanto, o fato de a conta Google ser a mesma não significa que o novo OAuth client enxergará automaticamente arquivos que o cliente antigo criou.

## 2. Limite importante do Google Picker

Para desktop/mobile, o fluxo documentado usa:
- `scope=https://www.googleapis.com/auth/drive.file`
- `prompt=consent`
- `trigger_onepick=true`
- `allow_folder_selection=true` para permitir escolher pastas
- `allow_multiple=true` para permitir múltiplos itens
- callback com `picked_file_ids` e código OAuth

**Não assumir que selecionar uma pasta autoriza todos os arquivos descendentes.** O escopo é por arquivo e há relatos técnicos de que escolher uma pasta pode autorizar apenas o objeto pasta. A documentação do Drive expõe `capabilities.canListChildren`, que deve ser consultado e confirmado por uma chamada real de listagem. A permissão herdada da pasta no ACL do Drive e a autorização granular do escopo `drive.file` são conceitos distintos.

Referências:
- [Google Picker para desktop e mobile](https://developers.google.com/workspace/drive/picker/guides/desktop-mobile-picker)
- [Escopos da API Google Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [Listar conteúdo de pastas com acesso limitado](https://developers.google.com/workspace/drive/api/guides/limited-expansive-access)

## 3. Experimento obrigatório antes de qualquer migração

Criar uma pasta descartável com:
- um arquivo JSON de índice de teste;
- uma subpasta;
- dois arquivos de amostra dentro da subpasta.

Executar dois cenários com a conta de teste:

### Cenário A — selecionar apenas a pasta

1. Executar Picker com seleção de pasta habilitada.
2. Capturar o ID retornado.
3. Consultar os metadados da pasta, incluindo `capabilities.canListChildren`.
4. Tentar listar seus filhos via `files.list`.
5. Tentar ler um arquivo de amostra por ID, se o ID estiver disponível.

Resultado esperado a registrar: se a pasta é acessível, se seus filhos aparecem e se os bytes dos arquivos podem ser lidos.

### Cenário B — selecionar itens individualmente

1. Executar Picker com seleção múltipla.
2. Selecionar o índice e os arquivos de amostra, além das pastas necessárias para reconstruir a hierarquia.
3. Capturar todos os `picked_file_ids`.
4. Consultar metadados e ler cada arquivo selecionado por ID.

Não prosseguir enquanto não houver prova de leitura dos bytes de cada item necessário.

## 4. Desenho da implementação

### Etapa 1 — OAuth Picker isolado

- Reutilizar PKCE, state, deep-link e Custom Tab existentes.
- Adicionar parâmetros do Picker apenas a uma ação explícita de recuperação; não alterar o login/sync normal.
- Estender o parser de redirect para extrair `picked_file_ids` sem expor código OAuth, tokens ou IDs em logs.
- Preservar o fluxo OAuth atual quando o Picker não for solicitado.
- Adicionar testes unitários para seleção vazia, múltiplos IDs, cancelamento, state inválido e redirect incorreto.

### Etapa 2 — verificação de acesso

- Fazer `files.get` dos IDs selecionados pedindo somente metadados necessários.
- Para pastas, consultar `capabilities.canListChildren` e testar `files.list`.
- Para arquivos, testar leitura de metadados e download de bytes.
- Apresentar um relatório local: itens selecionados, itens legíveis, itens sem permissão e estrutura que pode ser reconstruída.
- Nunca considerar uma pasta acessível apenas porque seu nome aparece no Picker.

### Etapa 3 — importação sem destruição

- Ler o índice original (`library.json`) se estiver autorizado.
- Reconstruir a estrutura usando IDs e metadados de pais selecionados.
- Copiar os arquivos autorizados para a nova área de sync do Readest Ultimate; não mover.
- Preservar os nomes e os metadados originais.
- Não fazer merge automático de índices até validar conflitos e duplicatas.

### Etapa 4 — verificação da cópia

Antes de ativar a nova biblioteca:
- comparar quantidade de livros e arquivos;
- comparar tamanho e MD5 quando disponível;
- validar abertura de uma amostra de EPUB/PDF;
- validar metadados e progresso de leitura;
- manter a pasta original intacta.

## 5. Critérios de conclusão

A recuperação só estará pronta quando:
1. o OAuth Picker funcionar no APK Android real;
2. os IDs selecionados forem capturados com validação de state/redirect;
3. o app conseguir ler todos os arquivos necessários, não apenas a pasta;
4. a cópia for validada por contagem, tamanho/hash e amostragem;
5. a origem antiga permanecer inalterada;
6. o sync normal do Readest Ultimate continuar funcionando.

## 6. Fora de escopo / proibições

- Não solicitar `drive` ou `drive.readonly` como atalho sem uma decisão explícita de produto e revisão das exigências de verificação do Google.
- Não apagar, renomear ou mover a pasta antiga.
- Não executar sync destrutivo na biblioteca real.
- Não sobrescrever `library.json` antes de validar a cópia.
- Não desconectar nem limpar credenciais da instalação em uso como tentativa especulativa.
- Não afirmar que a seleção de pasta libera seus descendentes sem teste real.

## 7. Estado

### Concluído nesta etapa

- O parser de redirect agora extrai `picked_file_ids` depois de validar o esquema/caminho do callback e o parâmetro OAuth `state`.
- O callback interno recebe somente a lista de IDs selecionados; o código de autorização não é repassado a esse callback.
- Os runners Android, desktop e iOS encaminham os IDs validados sem alterar o comportamento normal quando o Picker não é usado.
- Existe um builder separado de configuração OAuth para o Picker, com `trigger_onepick=true`, `allow_folder_selection=true` e `allow_multiple=true`.
- A tela de integração do Google Drive ganhou a ação **Find old library**, disponível mesmo antes de conectar o sync normal.
- Essa ação usa um token temporário em memória, não salva nem substitui as credenciais de sincronização e consulta apenas os IDs explicitamente selecionados.
- O inspetor consulta metadados, `capabilities.canListChildren` e a quantidade de filhos realmente listados; não faz upload, download, cópia, exclusão ou movimentação.
- A inspeção agora solicita compatibilidade com Shared Drives e pagina a listagem de filhos até esgotar `nextPageToken`.
- O relatório também separa filhos visíveis, subpastas e arquivos com capacidade de download, evitando tratar uma pasta apenas visível como uma biblioteca recuperável.
- A assinatura TypeScript do callback de OAuth foi alinhada ao payload real (`pickedFileIds: string[]`), evitando incompatibilidade de tipos no fluxo Picker.
- Foram adicionados testes unitários para parsing, normalização de IDs, validação CSRF, callback Android, configuração isolada do Picker e inspeção de permissões.
- Foi criado um workflow focado de regressão OAuth/Google Drive, com gatilhos de push e pull request; o workflow Android também contempla alterações da branch e pull requests.

### Ainda não concluído

- O fluxo Picker já está ligado à ação da tela, mas ainda não foi executado com uma conta Google real.
- A chamada real à API Drive está implementada, mas ainda não foi validada em dispositivo.
- Não foi validado se selecionar a pasta permite listar seus descendentes.
- Os testes e o build ainda não foram executados: não houve execução do GitHub Actions para a branch ou PR e o ambiente local não consegue resolver `github.com`. Os testes adicionados são código versionado, não resultados de execução.

A próxima etapa é compilar o APK e executar a inspeção em uma pasta descartável. Somente depois de confirmar o comportamento de acesso aos descendentes, executar o mesmo teste na pasta antiga. A inspeção não deve alterar a sincronização normal nem salvar o token temporário. O usuário deve ser informado de que o consentimento concede acesso ao app somente aos itens selecionados, embora a operação de inspeção em si seja composta apenas por leituras.
