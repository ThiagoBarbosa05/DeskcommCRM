---
impacto: capacidade_nova
secao: corrigido
titulo: Números do WhatsApp que caem com "Connection Failure" voltam sem trocar a imagem do WAHA
---

Quando o WhatsApp passa a recusar a versão do WhatsApp Web embutida na imagem do WAHA, todo número cai logo depois do login com `Connection Failure`, fica preso em "Conectando…", e ler o QR Code de novo não resolve.

O `.env` aceita agora `WAHA_NOWEB_WA_VERSION` (ex.: `2.3000.1056685290`), repassado ao contêiner do WAHA. Para aplicar, preencha a variável e recrie só o WAHA. As sessões pareadas ficam no volume e voltam sozinhas. O WAHA ignora um valor mais velho que o da imagem, e vazio mantém o comportamento de antes.
