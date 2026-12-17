# Pulseira H59 — sessão prática nº 1 (sem o aplicativo do fabricante)

Objetivo: descobrir **o que a pulseira expõe por Bluetooth por conta própria**. Nada é presumido: bateria, frequência cardíaca e outras medidas só contam se aparecerem neste teste.

Duração estimada: 30 a 40 minutos.

## O que a ferramenta faz e não faz

- Lê e lista. Não envia comandos, não grava características, não altera firmware e não acessa a internet.
- Único efeito na pulseira: quando você clica em "Ouvir notificações", o navegador liga as notificações daquela característica, o mecanismo padrão do Bluetooth. Desligar a pulseira ou desconectar desfaz isso.
- O número de série aparece mascarado na tela e no relatório.

## 0. Antes de começar

1. Pulseira **carregada**.
2. Use um **computador** (Windows 10/11, macOS ou Chromebook) com Bluetooth e o **Google Chrome** (ou Microsoft Edge) atualizado.
   - macOS: em Ajustes do Sistema → Privacidade e Segurança → Bluetooth, permita o Chrome.
   - Linux: em `chrome://flags`, ative "Experimental Web Platform features" e reinicie o Chrome.
   - iPhone/Safari **não** funcionam com esta ferramenta.
3. **No celular onde está o aplicativo do fabricante:** feche o aplicativo e **desligue o Bluetooth do celular** durante o teste. A maioria das pulseiras aceita uma conexão por vez e some da busca enquanto está conectada ao celular. **Não** desvincule nem restaure a pulseira no aplicativo.
4. **Não** emparelhe a pulseira nas configurações de Bluetooth do Windows/macOS. A conexão é feita pelo Chrome.

## 1. Abrir a ferramenta

### Opção A — sem instalar nada (recomendada)

1. No GitHub, abra o repositório `neoligdev/techmedicina`, branch **develop**, arquivo `tools/h59-diagnostico/h59-diagnostico-arquivo-unico.html`.
2. Clique no botão de download ("Download raw file") e salve.
3. Arraste o arquivo para uma janela do Chrome (ou abra pelo menu do Chrome: Ctrl+O no Windows, Cmd+O no macOS).
4. Deve aparecer: "Web Bluetooth disponível". Se aparecer "Este navegador não oferece Web Bluetooth", você não está no Chrome/Edge ou o sistema não é compatível. Nesse caso, use a opção B.

### Opção B — pelo terminal (exige Git e Node.js)

```bash
git clone https://github.com/neoligdev/techmedicina.git   # só na primeira vez
cd techmedicina
git checkout develop && git pull
npx --yes serve tools/h59-diagnostico -l 8080
```

Abra **http://localhost:8080** no Chrome. Use `localhost`, não o IP da máquina: o Bluetooth só funciona em `localhost` ou `https`. Para encerrar o servidor, pressione Ctrl+C no terminal.

Alternativa ao `npx` (com Python): `python3 -m http.server 8080 -d tools/h59-diagnostico`.

## 2. Rodada 1: serviços padrão

1. Deixe o campo de UUIDs **vazio** e a caixa "Filtrar pelo prefixo do nome" **desmarcada**.
2. Clique em **Procurar e conectar**. O Chrome abre uma janela com os dispositivos próximos.
3. Para localizar a pulseira:
   - procure um nome parecido com o do modelo (pode ou não conter "H59");
   - se houver dúvida, cancele, afaste a pulseira, procure de novo e veja qual nome sumiu;
   - "Dispositivo desconhecido" também pode ser a pulseira.

   **Anote o nome exatamente como aparece.**

4. Selecione e clique em **Parear/Conectar**. Se a pulseira pedir um código PIN ou confirmação na tela, **anote o que apareceu**, aceite apenas se for uma confirmação simples, e registre em "Anotações".
5. Confira o **Resumo**. Para cada serviço padrão, ele mostra ENCONTRADO ou não encontrado:
   - Informações do dispositivo (0x180A);
   - Bateria (0x180F);
   - Frequência cardíaca padrão (0x180D).
6. Se a frequência cardíaca padrão aparecer:
   1. coloque a pulseira no pulso;
   2. clique em **Ouvir notificações** na característica `00002a37-...`;
   3. aguarde 2 minutos parado;
   4. anote "repouso, pulseira no pulso".
7. Clique em **Exportar registro (JSON)**. O arquivo vai para Downloads.

## 3. Rodada 2: listar todos os serviços (só leitura)

Por segurança, o Chrome só deixa a ferramenta ver os serviços que forem declarados antes da conexão. Para descobrir os demais **sem o aplicativo do fabricante**:

1. Clique em **Desconectar** na ferramenta.
2. Em uma nova aba, abra `chrome://bluetooth-internals`. Clique em **Devices** e depois em **Start Scan**.
3. Na linha da pulseira, clique em **Inspect**. Aparece a lista de serviços (UUIDs) e, ao expandir, as características e propriedades (read, notify, write…).
4. **Copie os UUIDs de todos os serviços.** Não use os botões de escrita ("Write") nesta página.
5. Feche a aba `bluetooth-internals`.

Se a pulseira não aparecer em `bluetooth-internals`, use o **nRF Connect** no celular apenas para ver a lista: aba Scanner, toque em Connect e copie os UUIDs. Não toque nas setas de envio (seta para cima = escrita). Depois desligue o Bluetooth do celular de novo.

## 4. Rodada 3: observar serviços não padrão

1. Na ferramenta, cole os UUIDs no campo de serviços adicionais.
2. **Procurar e conectar** de novo. O Resumo passa a listar os "Outros serviços".
3. Em cada característica com o botão **Ouvir notificações**, clique uma vez.
4. Com a pulseira, faça uma ação de cada vez, **anotando cada uma** antes de fazê-la:
   - abrir a tela de frequência cardíaca e esperar a medição;
   - abrir a tela de passos e caminhar 20 passos;
   - abrir a tela de oxigenação ou outra medida, se existir.
5. Em características com **Ler (hex)**, pode clicar: é apenas leitura.
6. Exporte o registro de novo.

Se nada chegar pelas notificações, isso também é um resultado: provavelmente a pulseira só envia dados quando o aplicativo do fabricante pede, ou seja, depende de **protocolo proprietário**. Não tentaremos enviar comandos.

## 5. Enviar para análise

Anexe aqui na conversa os arquivos `h59-diagnostico-*.json` (ou cole o conteúdo). Diga também:

- modelo exato e versão de firmware, se o aplicativo do fabricante mostrar (consulte depois do teste);
- sistema e navegador usados;
- o que aconteceu na tela da pulseira durante o teste.

Não é necessário enviar print do aplicativo do fabricante.

## 6. Como o resultado será classificado

| Resultado | Significado                                                     | Próximo passo                                                                                       |
| --------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **A**     | Frequência cardíaca e/ou bateria disponíveis por serviço padrão | Integração no PWA (Chrome/Android) só com padrões                                                   |
| **B**     | Dados só em serviços proprietários (hex sem especificação)      | Decisão do proprietário: documentação do fabricante, SDK oficial ou análise de protocolo autorizada |
| **C**     | Não conecta sem o aplicativo do fabricante                      | Avaliar parceria/SDK ou outro dispositivo                                                           |

Nenhuma medida será usada no aplicativo, nem pela IA, antes dessa classificação e da validação clínica.

## Problemas comuns

| Sintoma                                       | O que fazer                                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| A pulseira não aparece                        | Desligue o Bluetooth do celular, aproxime a pulseira e acenda a tela dela.                       |
| "GATT operation failed" ou desconecta sozinho | Aproxime a pulseira, desconecte, aguarde 10 s e tente de novo.                                   |
| "SecurityError … blocklisted"                 | O Chrome bloqueia alguns serviços por segurança. Isso fica registrado e é esperado.              |
| Pede emparelhamento repetidamente             | Remova a pulseira de Bluetooth nas configurações do computador (não do celular) e tente de novo. |
