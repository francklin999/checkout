"use strict";

const form = document.querySelector("#checkout-form");
const cepStatus = document.querySelector("#cep-status");
const dialog = document.querySelector("#success-dialog");
const submitButton = form.querySelector(".submit-button");
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
let cepRequest;

const digits = (value) => value.replace(/\D/g, "");
const masks = {
  cpf: (value) => digits(value).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"),
  phone: (value) => digits(value).slice(0, 11).replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2"),
  cep: (value) => digits(value).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2"),
  card: (value) => digits(value).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 "),
  expiry: (value) => digits(value).slice(0, 4).replace(/(\d{2})(\d)/, "$1/$2"),
};

function isValidCPF(value) {
  const cpf = digits(value);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  const calculateDigit = (length) => {
    const sum = cpf.slice(0, length).split("").reduce((total, digit, index) => total + Number(digit) * (length + 1 - index), 0);
    const result = (sum * 10) % 11;
    return result === 10 ? 0 : result;
  };
  return calculateDigit(9) === Number(cpf[9]) && calculateDigit(10) === Number(cpf[10]);
}

function isValidCard(value) {
  const card = digits(value);
  if (card.length < 13) return false;
  let sum = 0;
  let doubleDigit = false;
  for (let index = card.length - 1; index >= 0; index -= 1) {
    let number = Number(card[index]);
    if (doubleDigit) { number *= 2; if (number > 9) number -= 9; }
    sum += number;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

function isValidExpiry(value) {
  const [month, year] = value.split("/").map(Number);
  if (!month || month > 12 || !year) return false;
  const now = new Date();
  const expiry = new Date(2000 + year, month);
  return expiry > new Date(now.getFullYear(), now.getMonth());
}

function fieldMessage(input) {
  if (input.validity.valueMissing) return "Este campo é obrigatório.";
  if (input.validity.typeMismatch) return "Informe um e-mail válido.";
  if (input.validity.tooShort) return `Use pelo menos ${input.minLength} caracteres.`;
  if (["cpf", "cpfTitular"].includes(input.id) && !isValidCPF(input.value)) return "Informe um CPF válido.";
  if (input.id === "telefone" && digits(input.value).length < 10) return "Informe um telefone válido.";
  if (input.id === "cep" && digits(input.value).length !== 8) return "Informe um CEP válido.";
  if (input.id === "senhaConf" && input.value !== form.senha.value) return "As senhas precisam ser iguais.";
  if (input.id === "numeroCartao" && !isValidCard(input.value)) return "Confira o número do cartão.";
  if (input.id === "dataValidade" && !isValidExpiry(input.value)) return "Informe uma validade futura.";
  if (input.id === "codigoSeguranca" && digits(input.value).length < 3) return "Use 3 ou 4 números.";
  return "";
}

function validateField(input) {
  const field = input.closest(".field");
  if (!field) return true;
  const message = fieldMessage(input);
  field.classList.toggle("invalid", Boolean(message));
  field.classList.toggle("valid", !message && Boolean(input.value));
  field.querySelector(".field-error").textContent = message;
  input.setAttribute("aria-invalid", String(Boolean(message)));
  return !message;
}

async function findAddress() {
  const cep = digits(form.cep.value);
  if (cep.length !== 8) return;
  cepRequest?.abort();
  cepRequest = new AbortController();
  cepStatus.textContent = "Buscando…";
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: cepRequest.signal });
    if (!response.ok) throw new Error("Serviço indisponível");
    const address = await response.json();
    if (address.erro) throw new Error("CEP não encontrado");
    const values = { endereco: address.logradouro, bairro: address.bairro, cidade: address.localidade, estado: address.uf, complemento: address.complemento };
    Object.entries(values).forEach(([name, value]) => { if (value) form.elements[name].value = value; });
    cepStatus.textContent = "Encontrado ✓";
    validateField(form.cep);
    form.numero.focus();
  } catch (error) {
    if (error.name === "AbortError") return;
    cepStatus.textContent = "Não encontrado";
    const errorNode = form.cep.closest(".field").querySelector(".field-error");
    errorNode.textContent = "Não encontramos esse CEP. Preencha o endereço manualmente.";
    form.cep.closest(".field").classList.add("invalid");
  }
}

function updateSummary() {
  const selected = form.querySelector('input[name="frete"]:checked');
  const shipping = Number(selected.value);
  document.querySelector("#shipping-name").textContent = selected.dataset.label;
  document.querySelector("#shipping-price").textContent = money.format(shipping);
  document.querySelector("#order-total").textContent = money.format(32.87 + shipping);
}

const maskById = { cpf: masks.cpf, cpfTitular: masks.cpf, telefone: masks.phone, cep: masks.cep, numeroCartao: masks.card, dataValidade: masks.expiry };
Object.entries(maskById).forEach(([id, mask]) => {
  form.elements[id].addEventListener("input", (event) => { event.target.value = mask(event.target.value); });
});
form.codigoSeguranca.addEventListener("input", (event) => { event.target.value = digits(event.target.value).slice(0, 4); });
form.cep.addEventListener("input", () => { if (digits(form.cep.value).length === 8) findAddress(); });
form.addEventListener("change", (event) => { if (event.target.name === "frete") updateSummary(); });
form.addEventListener("focusout", (event) => { if (event.target.matches("input, select")) validateField(event.target); });

form.numeroCartao.addEventListener("input", () => { document.querySelector("#card-preview-number").textContent = form.numeroCartao.value || "•••• •••• •••• ••••"; });
form.nomeTitular.addEventListener("input", () => { document.querySelector("#card-preview-name").textContent = form.nomeTitular.value.toUpperCase() || "NOME DO TITULAR"; });
document.querySelectorAll(".toggle-password").forEach((button) => button.addEventListener("click", () => {
  const input = document.querySelector(`#${button.dataset.target}`);
  const reveal = input.type === "password";
  input.type = reveal ? "text" : "password";
  button.textContent = reveal ? "Ocultar" : "Exibir";
  button.setAttribute("aria-label", reveal ? "Ocultar senha" : "Mostrar senha");
}));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = [...form.querySelectorAll("input[required], select[required]")];
  const invalid = fields.filter((input) => !validateField(input));
  if (invalid.length) { invalid[0].focus(); invalid[0].scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  submitButton.disabled = true;
  submitButton.querySelector("span").textContent = "Processando…";
  window.setTimeout(() => {
    document.querySelector("#customer-name").textContent = form.nomeUsuario.value.trim().split(" ")[0];
    dialog.showModal();
    submitButton.disabled = false;
    submitButton.querySelector("span").textContent = "Finalizar compra";
  }, 650);
});

document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
updateSummary();
