const { 
    Client, 
    GatewayIntentBits, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    EmbedBuilder, 
    ModalBuilder, 
    TextInputBuilder, 
    TextInputStyle,
    REST,
    Routes
} = require('discord.js');

const express = require("express");
const app = express();

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] });

// Configuração de Preço base: 100 Robux custam R$ 4,50 (ou seja, cada 1 Robux custa R$ 0,045)
const TAXA_ROBUX = 0.045; 

// CONFIGURAÇÃO DO BOT VIA PROCESSO SEGURO (O token real fica configurado na Dashboard da Discloud)
const TOKEN = process.env.TOKEN; 
const CLIENT_ID = '1509366108660957266';

client.once('ready', async () => {
    console.log(`🤖 Bot online como ${client.user.tag}!`);
    
    const rest = new REST({ version: '10' }).setToken(TOKEN);
    try {
        console.log('Atualizando comandos de barra (/) globais...');
        await rest.put(
            Routes.applicationCommands(CLIENT_ID),
            { body: [{ name: 'painel', description: 'Abre a calculadora de conversão' }] },
        );
        console.log('Comandos registrados com sucesso!');
    } catch (error) {
        console.error('Erro ao registrar comandos: ', error);
    }
});

// ESCUTANDO O COMANDO /PAINEL
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'painel') {
        const embed = new EmbedBuilder()
            .setColor('#ffedf0') 
            .setTitle('Calculadora Lyz Store <:emoji_47:1495095690135732335>')
            .setDescription(
                '**COMO FUNCIONA?**\n' +
                'Nosso sistema calcula automaticamente o valor da gamepass necessária,\n' +
                'considerando a taxa de 30% que o Roblox cobra!\n\n' +
                '**ROBUX ➔ REAIS** Descubra quanto custa X Robux em Reais Veja o valor exato da gamepass necessária\n\n' +
                '**REAIS ➔ ROBUX** Veja quantos Robux você compra com X Reais Veja o valor exato da gamepass necessária'
            );

        const botao1 = new ButtonBuilder()
            .setCustomId('btn_reais_robux')
            .setLabel('Reais ➔ Robux')
            .setEmoji('<:robux:1329000852773404675>') 
            .setStyle(ButtonStyle.Secondary); 

        const botao2 = new ButtonBuilder()
            .setCustomId('btn_robux_reais')
            .setLabel('Robux ➔ Reais')
            .setEmoji('<:robux:1329000852773404675>') 
            .setStyle(ButtonStyle.Secondary); 

        const row = new ActionRowBuilder().addComponents(botao1, botao2);

        await interaction.reply({ embeds: [embed], components: [row] });
    }
});

// GERENCIAMENTO DOS BOTÕES E MODAIS
client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton()) {
        
        // BOTÃO 1: REAIS -> ROBUX
        if (interaction.customId === 'btn_reais_robux') {
            const modal = new ModalBuilder()
                .setCustomId('modal_reais_para_robux')
                .setTitle('Converter Reais para Robux');

            const txtInput = new TextInputBuilder()
                .setCustomId('qtd_reais_inseridos')
                .setLabel('Quantos Reais (R$) você tem?')
                .setPlaceholder('Ex: 4,50 ou 9 ou 18')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            modal.addComponents(new ActionRowBuilder().addComponents(txtInput));
            await interaction.showModal(modal);
        }

        // BOTÃO 2: ROBUX -> REAIS
        if (interaction.customId === 'btn_robux_reais') {
            const modal = new ModalBuilder()
                .setCustomId('modal_robux_para_reais')
                .setTitle('Converter Robux para Reais');

            const txtInput = new TextInputBuilder()
                .setCustomId('qtd_robux_inseridos')
                .setLabel('Quantos Robux você quer converter?')
                .setPlaceholder('Ex: 100, 200, 500 (Apenas de 100 em 100)')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            modal.addComponents(new ActionRowBuilder().addComponents(txtInput));
            await interaction.showModal(modal);
        }
    }

    if (interaction.isModalSubmit()) {
        
        // RESPOSTA DO BOTÃO 1: REAIS -> ROBUX
        if (interaction.customId === 'modal_reais_para_robux') {
            const valorInput = interaction.fields.getTextInputValue('qtd_reais_inseridos').replace(',', '.');
            const reais = parseFloat(valorInput);

            if (isNaN(reais) || reais <= 0) {
                return interaction.reply({ 
                    content: '❌ Por favor, insira um valor em Reais válido.', 
                    ephemeral: true 
                });
            }

            // Descobre o máximo de Robux brutos que esse dinheiro compra
            const robuxBrutos = Math.floor(reais / TAXA_ROBUX);
            // Arredonda para baixo para o múltiplo de 100 mais próximo
            const robuxCalculados = Math.floor(robuxBrutos / 100) * 100;

            // Se o dinheiro não pagar nem o mínimo de 100 Robux (R$ 4,50)
            if (robuxCalculados < 100) {
                return interaction.reply({ 
                    content: '❌ O valor mínimo para compra é de **R$ 4,50** (equivalente a 100 Robux).', 
                    ephemeral: true 
                });
            }

            // Calcula o custo exato apenas da quantidade arredondada em múltiplos de 100
            const custoExato = (robuxCalculados * TAXA_ROBUX).toFixed(2).replace('.', ',');
            const gamepassNecessaria = Math.ceil(robuxCalculados / 0.7);

            const embedResposta = new EmbedBuilder()
                .setColor('#ffedf0')
                .setTitle('📊 Conversão Concluída!')
                .setDescription(
                    `Com o valor inserido, você consegue comprar:\n` +
                    `### 🪙 **${robuxCalculados} Robux**\n\n` +
                    `➔ **Custo exato:** R$ ${custoExato}\n` +
                    `➔ **Valor exato da Gamepass a ser criada:** \`${gamepassNecessaria} Robux\`\n` +
                    `*(O sistema já calculou os 30% da taxa do Roblox para você receber o valor certinho!)*`
                );

            await interaction.reply({ embeds: [embedResposta], ephemeral: true });
        }

        // RESPOSTA DO BOTÃO 2: ROBUX -> REAIS
        if (interaction.customId === 'modal_robux_para_reais') {
            const valorInput = interaction.fields.getTextInputValue('qtd_robux_inseridos');
            const robux = parseInt(valorInput);

            if (isNaN(robux) || robux <= 0 || robux % 100 !== 0) {
                return interaction.reply({ 
                    content: '❌ Por favor, insira uma quantidade de Robux válida e que seja **múltipla de 100** (ex: 100, 200, 300...).', 
                    ephemeral: true 
                });
            }

            const precoReais = (robux * TAXA_ROBUX).toFixed(2).replace('.', ',');
            const gamepassNecessaria = Math.ceil(robux / 0.7);

            const embedResposta = new EmbedBuilder()
                .setColor('#ffedf0')
                .setTitle('📊 Conversão Concluída!')
                .setDescription(
                    `A quantidade de **${robux} Robux** equivale a:\n` +
                    `### 💵 **R$ ${precoReais}**\n\n` +
                    `➔ **Valor exato da Gamepass necessária:** \`${gamepassNecessaria} Robux\``
                );

            await interaction.reply({ embeds: [embedResposta], ephemeral: true });
        }
    }
});

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
    res.send("Bot online!");
});

app.listen(PORT, () => {
    console.log(`Servidor HTTP iniciado na porta ${PORT}`);
});

client.login(TOKEN);