<div align="center">

<img src="../public/icon.svg" alt="My Expense" width="96" height="96" />

# My Expense

**Para onde foi meu dinheiro este mês?** Um controle de gastos rápido e privado que funciona offline, no celular ou no navegador.

[**Abrir o app**](https://expense-bill.vercel.app) · [Relatar um problema](https://github.com/Ssuppanut/My-Expense/issues) · [Privacidade](https://expense-bill.vercel.app/privacy)

[English](../README.md) · [ไทย](README.th.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Bahasa Indonesia](README.id.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Português** · [中文](README.zh.md)

</div>

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="Resumo mensal" width="19%" />
  <img src="screenshots/quick-add.png" alt="Adição rápida com calculadora" width="19%" />
  <img src="screenshots/transactions.png" alt="Itens agrupados por dia" width="19%" />
  <img src="screenshots/bills.png" alt="Contas e assinaturas" width="19%" />
  <img src="screenshots/dashboard-dark.png" alt="Tema escuro" width="19%" />
</p>

## O que é

O My Expense é um app pequeno para quem quer saber para onde o dinheiro vai, sem planilhas, conta ou anúncios. Você digita o valor, toca numa categoria e pronto. O resumo mostra o mês num relance.

Tudo fica guardado **no seu dispositivo**. Não há cadastro nem servidor com os seus dados. Os backups são opcionais e ficam sob o seu controle.

## Recursos

- **Registre um gasto em segundos.** Digite o valor num teclado próprio e toque numa categoria para salvar. O teclado também é uma calculadora (`+ - × ÷`), por exemplo `65 + 35 × 2`. Um nome opcional sugere nomes anteriores e a categoria deles.
- **Resumo mensal.** Um gráfico de rosca com o total do mês no centro, a variação em relação ao mês passado, uma lista de categorias ordenada, um gráfico do ritmo de gastos, destaques e itens recentes. Troque de mês com as setas.
- **Lista de itens.** Agrupada por dia, com busca, filtros por categoria, edição, exclusão com Desfazer e "Limpar este mês" com Desfazer.
- **Contas e assinaturas.** Mensais ou anuais, com data final opcional, pausa e retomada, uma lista de vencimentos e um resumo dos custos fixos. Cada conta é lançada sozinha como gasto na data de vencimento, e "Completar cobranças passadas" repara meses antigos.
- **Suas próprias categorias.** Edite as padrão ou crie novas com ícone e cor.
- **Backup e mudança.** Exporte e importe um backup JSON (no celular abre a folha de compartilhamento), importe e exporte CSV e receba um lembrete suave após 30 dias. Você também pode conectar o **Google Drive** para guardar uma cópia numa pasta oculta que só este app consegue ler.
- **Para o mundo todo.** 10 idiomas e 20 moedas de exibição que seguem o seu dispositivo por padrão, tema claro, escuro ou automático, folhas inferiores no celular e menus com um calendário grande no computador.
- **Funciona offline.** É um PWA: depois da primeira visita tudo funciona sem conexão, e dá para instalar como um app comum.

## Como usar

### No navegador

Abra **<https://expense-bill.vercel.app>**. Para dar uma olhada antes, toque em "Carregar dados de exemplo" no resumo vazio.

### Instalar no celular ou no computador

- **iPhone ou iPad (Safari):** Compartilhar e depois **Adicionar à Tela de Início**
- **Android (Chrome):** menu e depois **Instalar app** (ou **Adicionar à tela inicial**)
- **Computador (Chrome ou Edge):** o ícone de instalar na barra de endereço

### Rodar a sua própria cópia

Você pode clonar e usar na hora. É preciso ter Node.js 20.19+ ou 22.12+ e npm.

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

Abra <http://localhost:5173>. Para publicar a sua cópia, rode `npm run build` e envie a pasta `dist/` para qualquer hospedagem estática (Vercel, Netlify, Cloudflare Pages, GitHub Pages e outras). Faça todas as rotas voltarem para `index.html`, como o `vercel.json` faz na Vercel.

### Google Drive no seu próprio domínio

O login do Google está ligado aos endereços registrados no Google Cloud, então o botão do Drive em outro domínio precisa do seu próprio client ID. Todo o resto funciona sem ele.

1. No Google Cloud, ative a **Google Drive API** e crie um **ID do cliente OAuth** do tipo "Aplicativo da Web".
2. Adicione o endereço do seu site (e `http://localhost:5173` para desenvolvimento) em **Origens JavaScript autorizadas**.
3. Na tela de consentimento, adicione o escopo `https://www.googleapis.com/auth/drive.appdata`.
4. Coloque o client ID num arquivo `.env.local`: `VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## Seus dados e a privacidade

- Os dados ficam no IndexedDB do navegador neste dispositivo. Limpar os dados do navegador ou trocar de celular os apaga, então faça backup.
- O app não tem análise, anúncios nem conta. Nada é enviado a lugar nenhum, a menos que você conecte o Google Drive.
- Com o Drive, o app pede só a permissão `drive.appdata`: um arquivo de backup numa pasta oculta. Ele não vê seus outros arquivos do Drive. Você pode desconectar quando quiser.
- Os dados ficam guardados por endereço, então uma cópia em outro domínio começa vazia até você restaurar um backup.

A política completa está em [/privacy](https://expense-bill.vercel.app/privacy).

## Para desenvolvedores

A estrutura do código, o modelo de dados, os scripts, os testes e como adicionar um idioma estão no [README em inglês](../README.md#for-developers) e no [DECISIONS.md](../DECISIONS.md).

## Traduções

O app e esta página existem em 10 idiomas. Todas as traduções foram escritas por um assistente de IA e precisam de revisão por falantes nativos. Pull requests que melhorem uma tradução são muito bem-vindos.
