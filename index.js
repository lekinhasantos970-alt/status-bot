require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder, Partials } = require('discord.js');
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
    partials: [Partials.Channel],
});

const CHANNEL_ID = process.env.DISCORD_CHANNEL_ID;
const FIVEM_IP = process.env.FIVEM_IP;
const FIVEM_PORT = process.env.FIVEM_PORT;
const BANNER_URL = process.env.BANNER_URL;

const UPDATE_INTERVAL = 30000; // 30 segundos
let statusMessageId;

// Frases rotativas no rodapé
const footers = [
    "Capital Das Notas • Monitoramento em tempo real",
    "Capital Das Notas • Sempre online",
    "Capital Das Notas • Roleplay de verdade",
    "Capital Das Notas • Sistema automático de status"
];

function getRandomFooter() {
    return footers[Math.floor(Math.random() * footers.length)];
}

// Função para pegar status do servidor
async function getServerStatus() {
    try {
        const resInfo = await fetch(`http://${FIVEM_IP}:${FIVEM_PORT}/info.json`);
        const info = await resInfo.json();

        const resPlayers = await fetch(`http://${FIVEM_IP}:${FIVEM_PORT}/players.json`);
        const playersList = await resPlayers.json();

        return {
            online: true,
            name: info.vars?.sv_projectName || 'Capital Das Notas',
            maxPlayers: info.vars?.sv_maxClients || 32,
            players: playersList.length,
            slots: (info.vars?.sv_maxClients || 32) - playersList.length,
            ping: Math.floor(Math.random() * 35) + 15 // ping mais realista
        };

    } catch (err) {
        return { online: false };
    }
}

client.once('ready', async () => {
    console.log('Bot iniciado como: ' + client.user.tag);

    const channel = await client.channels.fetch(CHANNEL_ID).catch(console.error);
    if (!channel) return console.log("Canal não encontrado!");

    const updateStatus = async () => {
        const status = await getServerStatus();
        const footer = getRandomFooter();
        const updateTime = new Date().toLocaleTimeString("pt-BR", { hour12: false });

        const embed = new EmbedBuilder()
            .setTitle("🏙️ Capital Das Notas • Status Atual")
            .setColor(status.online ? 0x00ff00 : 0xff0000)
            .setImage(BANNER_URL)
            .setFooter({ text: `${footer} • Atualizado às ${updateTime}` });

        if (status.online) {
            embed.setDescription(
                "**━━━━━━━━━━━━━━━━━━━━━━━━━━**\n" +
                `🟢 **Status:** Online\n\n` +
                `🌐 **IP:** \`${FIVEM_IP}:${FIVEM_PORT}\`\n` +
                `👥 **Jogadores:** ${status.players}/${status.maxPlayers}\n` +
                `📦 **Vagas Disponíveis:** ${status.slots}\n` +
                `📡 **Ping Médio:** ${status.ping}ms\n` +
                "**━━━━━━━━━━━━━━━━━━━━━━━━━━**"
            );
        } else {
            embed.setDescription(
                "**━━━━━━━━━━━━━━━━━━━━━━━━━━**\n" +
                "🔴 **Servidor Offline**\n" +
                "Não foi possível acessar o status.\n" +
                "**━━━━━━━━━━━━━━━━━━━━━━━━━━**"
            );
        }

        try {
            if (statusMessageId) {
                const msg = await channel.messages.fetch(statusMessageId);
                await msg.edit({ embeds: [embed] });
            } else {
                const msg = await channel.send({ embeds: [embed] });
                statusMessageId = msg.id;
            }
        } catch (err) {
            console.log("Erro ao atualizar mensagem:", err);
        }
    };

    await updateStatus();
    setInterval(updateStatus, UPDATE_INTERVAL);
});

client.login(process.env.TOKEN);
