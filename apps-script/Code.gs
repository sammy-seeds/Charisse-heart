// Heart NFC Puck - photo picker for Charisse
// Picks a random photo or video from the Drive folder.
// The 3-per-day limit is counted on each phone by the web page, not here.

const FOLDER_ID = '1tZ7eT6vRshiSWd4wCtx9zuUMULvFA-37';
const AVOID_RECENT = 15; // don't repeat any of the last 15 things shown (if the folder is big enough)

function doGet(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();

    const media = listMedia();
    const ids = media.map(m => m.id);
    if (ids.length === 0) {
      return json({ ok: false, reason: 'empty' });
    }

    let recent = JSON.parse(props.getProperty('recent') || '[]');
    const keep = Math.min(AVOID_RECENT, ids.length - 1);
    recent = recent.slice(-keep);
    const fresh = ids.filter(id => recent.indexOf(id) === -1);
    const pool = fresh.length ? fresh : ids;
    const pick = pool[Math.floor(Math.random() * pool.length)];

    recent.push(pick);
    props.setProperty('recent', JSON.stringify(recent.slice(-AVOID_RECENT)));

    const isVideo = media.find(m => m.id === pick).type === 'video';

    return json({
      ok: true,
      id: pick,
      type: isVideo ? 'video' : 'photo',
      url: isVideo
        ? 'https://drive.google.com/file/d/' + pick + '/preview'
        : 'https://drive.google.com/thumbnail?id=' + pick + '&sz=w1600'
    });
  } finally {
    lock.releaseLock();
  }
}

function listMedia() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  const files = folder.getFiles();
  const items = [];
  while (files.hasNext()) {
    const f = files.next();
    const mime = f.getMimeType();
    if (mime.indexOf('image/') === 0) {
      items.push({ id: f.getId(), type: 'photo' });
    } else if (mime.indexOf('video/') === 0) {
      items.push({ id: f.getId(), type: 'video' });
    }
  }
  return items;
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Run this from the editor to check the script can see the photos and videos.
function testListPhotos() {
  const media = listMedia();
  const videos = media.filter(m => m.type === 'video').length;
  Logger.log((media.length - videos) + ' photos and ' + videos + ' videos found');
}
