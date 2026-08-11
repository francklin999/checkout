# Checkout Loja

Checkout responsivo desenvolvido com HTML, CSS e JavaScript puro. O projeto simula a última etapa de uma compra, com validações no cliente e preenchimento de endereço pelo ViaCEP.

## Recursos

- validação de CPF pelo algoritmo oficial e cartão pelo algoritmo de Luhn;
- máscaras para CPF, telefone, CEP, cartão e validade;
- consulta segura ao ViaCEP com cancelamento de requisições concorrentes;
- cálculo dinâmico do frete e total do pedido;
- feedback acessível por campo e modal nativo de confirmação;
- layout responsivo, sem dependência de Bootstrap ou jQuery.

## Executar localmente

Sirva a pasta por HTTP para permitir a consulta de CEP:

```bash
npx serve .
```

> Este é um projeto demonstrativo. Nenhum dado ou pagamento real é enviado a um servidor.
