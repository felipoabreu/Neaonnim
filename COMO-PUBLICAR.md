# Publicar site e painel juntos (www.neaonnim.com.br)

Este pacote tem **tudo** o que o repositório precisa: o site completo, o painel, as imagens, as fontes
e os arquivos que ligam o domínio. É só enviar a pasta inteira de uma vez.

Tempo: uns 10 minutos, tudo pelo navegador.

O resultado:

- **https://www.neaonnim.com.br** · o site Nea Onnim
- **https://www.neaonnim.com.br/painel/** · o painel de economia criativa (o botão "Acessar o painel ↗" do site abre ele em nova aba)
- quem digitar **neaonnim.com.br**, sem o www, é levado para o endereço com www

## 1. Extrair o pacote

Extraia `Nea Onnim Site e Painel GitHub.zip`. Abra a pasta **`nea-onnim-completo`**. Dentro dela estão:

```
index.html          ← o site
assets/             ← imagens, logos e fontes do site
painel/             ← o painel e as bases de dados
CNAME               ← o domínio (não apagar)
.nojekyll           ← (não apagar; pode estar oculto no Windows)
README.md
COMO-PUBLICAR.md    ← este guia
```

## 2. Enviar para o GitHub

1. Entre em https://github.com e abra o repositório onde o painel já está publicado.
2. Clique em **Add file › Upload files**.
3. Dentro da pasta `nea-onnim-completo`, selecione **tudo** (Ctrl+A) e arraste para a página.
   - Arquivos com o mesmo nome **substituem** os antigos. É o esperado: o `index.html` provisório vira o site completo.
   - As pastas `assets` e `painel` precisam subir **como pastas**. Use o Chrome ou o Edge, que aceitam arrastar pastas.
   - Espere a barra de envio terminar antes de continuar (são cerca de 50 arquivos).
4. Em **Commit changes**, escreva `Site completo e painel Nea Onnim` e clique no botão verde **Commit changes**.

**Se o `.nojekyll` não subir** (no Windows ele pode ficar oculto): ele já existe no repositório desde a
publicação do painel, então não precisa fazer nada. Se não existir, crie pelo GitHub em
**Add file › Create new file**, com o nome `.nojekyll`, sem conteúdo, e **Commit changes**.

**Limpeza opcional:** os guias antigos `PUBLICAR-NO-GITHUB.md` e `INTEGRAR-AO-SITE.md` podem ser apagados do
repositório (clique no arquivo › menu `…` › **Delete file**). Eles não atrapalham o site.

## 3. Conferir

Espere 1 a 2 minutos e abra **https://www.neaonnim.com.br**. Se ainda aparecer a página antiga, aperte **Ctrl + F5**.

- [ ] O site abre com "Todo território é único, e são as pessoas que lhe dão alma!"
- [ ] Aparecem o símbolo, sua foto, os ícones e os 12 logos
- [ ] A linha do tempo muda de marco ao clicar
- [ ] O botão **Acessar o painel ↗** abre o painel em nova aba
- [ ] No painel, a assinatura Nea Onnim no topo leva de volta ao site
- [ ] No celular, as duas páginas se ajustam à tela

Se algo não aparecer, confira no repositório se `index.html`, `assets`, `painel` e `CNAME` estão **na raiz**,
lado a lado, e não dentro de outra pasta (por exemplo, `nea-onnim-completo/index.html` está errado).

## Se o domínio parar de responder

Normalmente não é preciso mexer em nada, porque o domínio já está configurado. Para conferir:

**GitHub:** **Settings › Pages** · Source: **Deploy from a branch**, branch `main`, pasta `/ (root)` ·
Custom domain: `www.neaonnim.com.br` · **Enforce HTTPS** marcado.

**Registro.br** (zona do domínio `neaonnim.com.br`):

| Tipo | Nome | Valor |
|---|---|---|
| CNAME | `www` | `SEU-USUARIO.github.io` |
| A | (vazio) | `185.199.108.153` |
| A | (vazio) | `185.199.109.153` |
| A | (vazio) | `185.199.110.153` |
| A | (vazio) | `185.199.111.153` |

## Como atualizar depois

- **Texto do site:** abra `index.html` no GitHub › lápis (**Edit this file**) › **Ctrl + F** para achar a frase ›
  altere só o texto, sem apagar os sinais `<` e `>` › **Commit changes**.
- **Imagem ou logo:** envie para `assets/img` ou `assets/logos` com **o mesmo nome do arquivo antigo**.
- **Dados do painel:** troque os arquivos em `painel/dados/`, mantendo os mesmos nomes.

## Como os formulários funcionam

O site não tem servidor, então os formulários de contato e de "receber os aprendimentos" abrem o programa de
e-mail de quem preenche, com a mensagem pronta para felipo.abreu@gmail.com.

## Pendências de conteúdo

- **Manifesto:** texto em rascunho, para sua revisão.
- **Material aberto** e **vídeo "Tecnologia que enraíza"**: aparecem como "Em breve".
- **Agenda de palestras:** aparece como "Agenda: sob consulta".
- **Instagram:** entra no rodapé quando o perfil estiver no ar.
