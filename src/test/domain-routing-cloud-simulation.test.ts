// @vitest-environment node
// Executa todo o roteiro da cadeia de domínio (desafio DNS, chaves, recibo assinado, ativação, descoberta do
// paciente, JORNADA e hidratação) sobre o estado simulado do Cloud com os pacotes D–H aplicados.
process.env["TM_DOMAIN_DB_MODE"] = "cloud";
await import("./domain-routing-persistence.test");
export {};
