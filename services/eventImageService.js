const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');

const imageDirectory = path.join(__dirname, '..', 'public', 'uploads', 'events');

function getEventImageExtension(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    return null;
  }

  const { buffer, mimetype } = file;
  if (
    mimetype === 'image/png'
    && buffer.length >= 8
    && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return 'png';
  }
  if (
    mimetype === 'image/jpeg'
    && buffer.length >= 3
    && buffer[0] === 255
    && buffer[1] === 216
    && buffer[2] === 255
  ) {
    return 'jpg';
  }
  if (
    mimetype === 'image/webp'
    && buffer.length >= 12
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

async function storeEventImage(file) {
  if (!file) {
    return '';
  }

  const extension = getEventImageExtension(file);
  if (!extension) {
    throw new Error('Cannot store an invalid event image.');
  }

  const filename = `${crypto.randomUUID()}.${extension}`;
  await fs.mkdir(imageDirectory, { recursive: true });
  await fs.writeFile(path.join(imageDirectory, filename), file.buffer, { flag: 'wx' });
  return `/uploads/events/${filename}`;
}

async function deleteEventImage(imagePath) {
  if (typeof imagePath !== 'string') {
    return;
  }

  const match = /^\/uploads\/events\/([0-9a-f-]{36}\.(?:png|jpg|webp))$/i.exec(imagePath);
  if (!match) {
    return;
  }

  try {
    await fs.unlink(path.join(imageDirectory, match[1]));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

module.exports = {
  getEventImageExtension,
  storeEventImage,
  deleteEventImage,
};
