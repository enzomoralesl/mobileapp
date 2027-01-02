# FindParty mobile

App Expo (React Native, TypeScript) que consome a API do repositório `findparty`. Visão geral no `README.md`.

- As regras de negócio são do backend. O app mostra a mensagem de erro da API (`ApiError`) e não reimplementa permissões;
  só esconde ações que o estado atual não permite.
- Toda chamada passa por `src/api/index.ts`. Mudou um DTO no backend, mude `src/api/types.ts`.
- O refresh token é de uso único e reapresentá-lo derruba a sessão: renovação só em `ApiClient.refresh`.
- URLs de imagem da API passam por `reachableUrl`. Uploads passam por `src/lib/upload.ts`, que converte para JPEG.
- Cores e fontes vêm de `src/components/theme.ts`, com tema claro e escuro.
- Data de festa é sempre no fuso da festa: mostre com `timezone` e, nos campos de data, use `toWallClock`/`fromWallClock`.
- `Alert` e o seletor de data nativo não existem na web: use `useOverlay` e `DateField`.
- Instale pacotes com `npx expo install`. As pastas `ios/` e `android/` são geradas; configure em `app.json`.
- Antes de terminar: `npm run typecheck && npm run lint && npm test`.
