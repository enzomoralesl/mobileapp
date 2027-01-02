# FindParty (app de celular)

App de iPhone e Android do FindParty, feito em React Native com Expo. Usa a API do repositório
[`findparty`](https://github.com/enzomoralesl/findparty).

## Rodar no celular

1. Suba o backend: `./mvnw spring-boot:run` no repositório `findparty` (precisa de Docker e JDK 25).
2. Aqui: `npm install` e `npm start`.
3. Instale o Expo Go no celular, na mesma rede Wi-Fi do computador, e leia o QR code.

O app encontra o backend sozinho, no IP do computador e na porta 8080. Para usar outro endereço, copie
`.env.example` para `.env.local` e preencha `EXPO_PUBLIC_API_URL`.

`npm run web` abre no navegador, só para desenvolver: o mapa não existe lá, e o CORS do backend aceita a porta 8081.

## Conferir

```bash
npm run typecheck && npm run lint && npm test
```

## O que tem

- **Visitante:** festas de hoje, do fim de semana e em alta; busca com filtros, por perto e no mapa; festa, local e perfil.
- **Com conta:** "Vou" e "Fui", curtir, favoritar, avaliar, comentar, responder, mencionar, postar com fotos, seguir,
  conta privada, bloquear, denunciar, feed, avisos e as configurações da conta.
- **Organizador:** criar, editar, publicar, adiar, remarcar, repetir e cancelar festas; locais; responder avaliações;
  reivindicar festa importada.
- **Administrador:** pedidos de organizador e de festas, denúncias e contas. A importação e a auditoria não estão no app.

## Organização

| Pasta | Conteúdo |
|---|---|
| `src/app` | Telas; o caminho do arquivo é a rota (Expo Router) |
| `src/api` | Cliente HTTP com a sessão, uma função por operação da API e os tipos |
| `src/auth` | Sessão e usuário atual |
| `src/components` | Peças de interface e tema |
| `src/lib` | Datas, textos, upload, localização e consultas |
| `tests` | Testes de sessão, datas, textos e links |

## Publicar nas lojas

- Defina `EXPO_PUBLIC_API_URL` com `https`: o app instalado não acessa `http`.
- Para o mapa no Android, defina `GOOGLE_MAPS_ANDROID_KEY`. Sem a chave, o app esconde o mapa.
- Confira `com.findparty.app` em `app.json`; o identificador não muda depois da primeira publicação.
- Defina `EXPO_PUBLIC_TERMS_URL` com a página dos termos de uso, que o cadastro abre.
- Os e-mails trazem o link do app web, o link `findparty://` que abre este app e o código para colar nele. Alguns
  programas de e-mail não deixam tocar em links `findparty://`; aí vale o código.
