
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState
} from '@whiskeysockets/baileys';

import pino from 'pino';
import qrcode from 'qrcode-terminal';

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState('./auth_info');

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    markOnlineOnConnect: false,
    syncFullHistory: false
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log('SCAN QR ZERO NITZ:');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      console.log('ZERO NITZ BOT ONLINE!');
    }

    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode;

      if (status !== DisconnectReason.loggedOut) {
        startBot();
      } else {
        console.log('Login ulang diperlukan.');
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

      const jid = msg.key.remoteJid;
      const text =
        msg.message.conversation ||
        msg.message.extendedTextMessage?.text ||
        '';

      if (text === '.ping') {
        await sock.sendMessage(jid, { text: 'Pong! Zero Nitz aktif.' });
      }

      if (text === '.menu') {
        await sock.sendMessage(jid, {
          text: `╭━━━「 ZERO NITZ 」━━━╮
┃
┃  .menu
┃  .ping
┃  .groupinfo
┃
╰━━━━━━━━━━━━━━━━━━╯`
        });
      }

      if (text === '.groupinfo' && jid.endsWith('@g.us')) {
        const group = await sock.groupMetadata(jid);

        await sock.sendMessage(jid, {
          text: `Nama grup: ${group.subject}
Jumlah anggota: ${group.participants.length}`
        });
      }
    }
  });
}

startBot().catch(console.error);
          
