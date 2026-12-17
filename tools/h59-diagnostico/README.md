# Diagnóstico BLE — pulseira H59

Ferramenta local de bancada para descobrir, **sem o aplicativo do fabricante**, o que a pulseira expõe por Bluetooth Low Energy. Não faz parte do aplicativo publicado.

- Somente leitura: não chama `writeValue`, não envia comandos e não altera firmware.
- Interpreta só características padrão do Bluetooth SIG: Device Information (0x180A), Battery (0x180F/0x2A19), Heart Rate (0x180D/0x2A37/0x2A38). Todo o resto é listado e registrado em hexadecimal, sem interpretação.
- O número de série é mascarado na tela e no arquivo exportado.
- A página não acessa a rede (CSP `connect-src 'none'`).

## Como usar

1. Sirva a pasta localmente: `npx serve tools/h59-diagnostico` ou `python3 -m http.server -d tools/h59-diagnostico 8080`.
2. Abra `http://localhost:<porta>` no Chrome ou Edge (Android, Windows, macOS ou Linux). iOS/Safari não oferece Web Bluetooth.
3. Opcional: cole os UUIDs de serviços vistos no **nRF Connect**. O Web Bluetooth só libera serviços declarados antes da conexão.
4. "Procurar e conectar", escolha a pulseira, confira os serviços e exporte o registro em JSON.

Testes dos parsers: `npx vitest run src/lib/devices/ble`. Arquivo único (abre com duplo clique): `node scripts/build-h59-standalone.mjs` gera `h59-diagnostico-arquivo-unico.html`. Teste da interface com dispositivo simulado: `node scripts/check-h59-tool-mock.cjs file://$PWD/tools/h59-diagnostico/h59-diagnostico-arquivo-unico.html`.

Roteiro da primeira sessão física: `docs/H59_SESSAO_TESTE_FISICO_1.md`.

Plano completo: `docs/PLANO_PULSEIRA_H59_BLE_20261217.md`.
