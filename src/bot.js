require("dotenv").config();
const { Telegraf } = require("telegraf");

const axios = require('axios');

const fs = require('fs');
const path = require('path');

const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');

const bot = new Telegraf(process.env.BOT_TOKEN);

bot.catch((error) => {
  console.error(error, "BOT.JS");
});


bot.on('text', async (ctx) => {
  await ctx.reply("Audio to Voice");
})



bot.on('audio', async (ctx) => {
//   console.log(ctx.message);
  try {
    const audioFile = ctx.message.audio;
    const fileId = audioFile.file_id;

    // Получение ссылки на файл
    const fileLink = await ctx.telegram.getFileLink(fileId);
    // console.log('Ссылка на аудиофайл:', fileLink);

    // Создаём папку temp, если её нет
    const tempDir = path.resolve(__dirname, '..', 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }

    // Скачивание файла
    const response = await axios.get(fileLink.href, { responseType: 'stream' });
    const tempFileName = path.join(tempDir, `audio_${Date.now()}.mp3`);

    // Сохранение файла
    const writeStream = fs.createWriteStream(tempFileName);
    response.data.pipe(writeStream);

    writeStream.on('finish', () => {
    //   console.log('Файл сохранён:', tempFileName);

      // Конвертируем файл в формат .opus
      const outputFileName = path.join(tempDir, `audio_${Date.now()}.opus`);

      ffmpeg.setFfmpegPath(ffmpegStatic);

      ffmpeg(tempFileName)
        .inputOptions('-t 60') // Ограничение длительности
        .output(outputFileName)
        .audioCodec('libopus')
        .on('end', async () => {
        //   console.log('Конвертация завершена:', outputFileName);

          // Отправка файла как голосовое сообщение
          await ctx.replyWithVoice({ source: outputFileName });
        //   console.log('Голосовое сообщение отправлено.');

          // Удаление временных файлов
          fs.unlinkSync(tempFileName);
          fs.unlinkSync(outputFileName);
        //   console.log('Временные файлы удалены.');
        })
        .on('error', (err) => {
        //   console.error('Ошибка конвертации:', err);
          ctx.reply('Произошла ошибка при конвертации аудиофайла.');
        })
        .run();
    });

    writeStream.on('error', (err) => {
    //   console.error('Ошибка сохранения файла:', err);
      ctx.reply('Произошла ошибка при сохранении аудиофайла.');
    });

  } catch (error) {
    // console.error('Ошибка обработки аудиофайла:', error);
    await ctx.reply('Произошла ошибка при обработке аудиофайла.');
  }
});


bot.launch();

// Enable graceful stop
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
