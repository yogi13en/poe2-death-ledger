import { esc, icon, sigil, formatTime, toast } from './ui.js';

const FALLBACK_TRACKS = [
  {
    id: 'ogham-ashes',
    title: 'Ogham Ashes',
    artist: 'Death Ledger Sessions',
    file: 'ogham-ashes.wav',
    duration: 46,
    mood: 'Пепел Огама',
    palette: ['#1a1113', '#7e2f35', '#d8a75f']
  },
  {
    id: 'vastiri-sands',
    title: 'Vastiri Sands',
    artist: 'Death Ledger Sessions',
    file: 'vastiri-sands.wav',
    duration: 44,
    mood: 'Шёпот пустыни',
    palette: ['#1c1610', '#8a6234', '#e0b878']
  },
  {
    id: 'azak-rot',
    title: 'Azak Rot',
    artist: 'Death Ledger Sessions',
    file: 'azak-rot.wav',
    duration: 45,
    mood: 'Гниль болота',
    palette: ['#12170e', '#4f6b3a', '#b9a95c']
  },
  {
    id: 'black-chambers',
    title: 'Black Chambers',
    artist: 'Death Ledger Sessions',
    file: 'black-chambers.wav',
    duration: 47,
    mood: 'Чертоги Дориани',
    palette: ['#0e1218', '#43536e', '#9db4d6']
  }
];

async function loadPlaylist() {
  try {
    const response = await fetch('/audio/playlist.json', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('no playlist');
    const data = await response.json();
    if (!Array.isArray(data.tracks) || !data.tracks.length) throw new Error('empty playlist');
    return data.tracks;
  } catch {
    return FALLBACK_TRACKS;
  }
}

export async function initPlayer() {
  const root = document.getElementById('player-root');
  if (!root) return;
  const tracks = await loadPlaylist();
  root.classList.add('player-root');

  root.innerHTML = `
    <div class="vk-player" aria-label="Музыкальный плеер VK Music">
      <div class="player-inner">
        <button class="player-cover" id="player-cover" type="button" aria-label="Воспроизвести или поставить на паузу">
          <span id="cover-art">${sigil(tracks[0].id, tracks[0].palette[2])}</span>
          <span class="cover-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        </button>

        <div class="player-meta">
          <div class="player-brand">${icon('vk')} VK Music <span>· exile radio</span></div>
          <div class="track-title" id="track-title">${esc(tracks[0].title)}</div>
          <div class="track-artist" id="track-artist">${esc(tracks[0].artist)}</div>
        </div>

        <div class="player-controls">
          <button class="ctrl-btn" id="prev-btn" type="button" aria-label="Предыдущий трек">${icon('prev')}</button>
          <button class="play-btn" id="play-btn" type="button" aria-label="Воспроизвести">${icon('play')}</button>
          <button class="ctrl-btn" id="next-btn" type="button" aria-label="Следующий трек">${icon('next')}</button>
        </div>

        <div class="player-seek">
          <span class="time" id="time-current">0:00</span>
          <input class="range" id="seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Позиция трека" />
          <span class="time" id="time-total">${formatTime(tracks[0].duration)}</span>
        </div>

        <div class="player-volume">
          <button class="ctrl-btn" id="mute-btn" type="button" aria-label="Выключить звук">${icon('volume')}</button>
          <input class="range" id="volume" type="range" min="0" max="100" value="55" step="1" aria-label="Громкость" />
        </div>

        <div class="player-extra">
          <button class="ctrl-btn list-btn" id="playlist-toggle" type="button" aria-label="Открыть плейлист" aria-expanded="false">${icon('list')}</button>
          <a class="vk-link" href="https://vk.com/music" target="_blank" rel="noopener noreferrer" title="Открыть VK Музыка">${icon('vk')} VK</a>
        </div>
      </div>

      <div class="playlist-panel" id="playlist-panel" aria-label="Плейлист">
        <div class="playlist-head">
          <div>
            <h3>Exile Radio</h3>
            <div class="sub">${tracks.length} трека · ambient для долгих забегов</div>
          </div>
          <button class="modal-close" type="button" id="playlist-close" aria-label="Закрыть плейлист">${icon('close')}</button>
        </div>
        <div class="playlist-list" id="playlist-list">
          ${tracks
            .map(
              (track, index) => `<button class="playlist-item ${index === 0 ? 'is-active' : ''}" type="button" data-index="${index}">
                <span class="playlist-index">${String(index + 1).padStart(2, '0')}</span>
                <span>
                  <span class="playlist-item-name">${esc(track.title)}</span>
                  <span class="playlist-item-artist">${esc(track.mood || track.artist)}</span>
                </span>
                <span class="playlist-item-time">${formatTime(track.duration)}</span>
              </button>`
            )
            .join('')}
        </div>
        <div class="playlist-volume">
          <span class="playlist-volume-label">Громкость</span>
          <input class="range" id="volume-mobile" type="range" min="0" max="100" value="55" step="1" aria-label="Громкость" />
          <span class="playlist-volume-value" id="volume-mobile-value">55%</span>
        </div>
        <div class="playlist-foot">
          Треки Death Ledger Sessions — fan-made ambient. Официальный плеер и миллионы треков — в
          <a href="https://vk.com/music" target="_blank" rel="noopener noreferrer">VK Музыке</a>.
        </div>
      </div>

      <audio id="player-audio" preload="metadata"></audio>
    </div>
  `;

  const audio = root.querySelector('#player-audio');
  const cover = root.querySelector('#player-cover');
  const coverArt = root.querySelector('#cover-art');
  const titleEl = root.querySelector('#track-title');
  const artistEl = root.querySelector('#track-artist');
  const playBtn = root.querySelector('#play-btn');
  const prevBtn = root.querySelector('#prev-btn');
  const nextBtn = root.querySelector('#next-btn');
  const seek = root.querySelector('#seek');
  const timeCurrent = root.querySelector('#time-current');
  const timeTotal = root.querySelector('#time-total');
  const volume = root.querySelector('#volume');
  const volumeMobile = root.querySelector('#volume-mobile');
  const volumeMobileValue = root.querySelector('#volume-mobile-value');
  const muteBtn = root.querySelector('#mute-btn');
  const playlistToggle = root.querySelector('#playlist-toggle');
  const playlistPanel = root.querySelector('#playlist-panel');
  const playlistClose = root.querySelector('#playlist-close');
  const playlistList = root.querySelector('#playlist-list');
  if ('inert' in playlistPanel) playlistPanel.inert = true;

  const storedVolumeRaw = localStorage.getItem('poe2-volume');
  const storedVolume = storedVolumeRaw === null ? NaN : Number(storedVolumeRaw);
  let vol = Number.isFinite(storedVolume) ? Math.min(100, Math.max(0, storedVolume)) : 55;
  let lastVolume = vol || 55;
  let index = 0;
  let isPlaying = false;
  let isSeeking = false;

  audio.volume = vol / 100;
  volume.value = String(vol);
  volume.style.setProperty('--progress', `${vol}%`);

  function updateVolumeUI() {
    volume.value = String(vol);
    volume.style.setProperty('--progress', `${vol}%`);
    volumeMobile.value = String(vol);
    volumeMobile.style.setProperty('--progress', `${vol}%`);
    volumeMobileValue.textContent = `${vol}%`;
    audio.volume = vol / 100;
    audio.muted = vol === 0;
    muteBtn.innerHTML = icon(vol === 0 ? 'mute' : 'volume');
    muteBtn.setAttribute('aria-label', vol === 0 ? 'Включить звук' : 'Выключить звук');
    localStorage.setItem('poe2-volume', String(vol));
  }

  function updatePlayUI() {
    const playing = !audio.paused;
    isPlaying = playing;
    playBtn.innerHTML = icon(playing ? 'pause' : 'play');
    playBtn.classList.toggle('is-playing', playing);
    playBtn.setAttribute('aria-label', playing ? 'Пауза' : 'Воспроизвести');
    cover.classList.toggle('is-playing', playing);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    }
  }

  function setTrack(nextIndex, autoplay = false) {
    index = (nextIndex + tracks.length) % tracks.length;
    const track = tracks[index];
    audio.src = `/audio/${track.file}`;
    audio.load();
    titleEl.textContent = track.title;
    artistEl.textContent = track.artist;
    cover.style.setProperty('--cover-a', track.palette[0]);
    cover.style.setProperty('--cover-b', track.palette[1]);
    cover.style.setProperty('--cover-c', track.palette[2]);
    coverArt.innerHTML = sigil(track.id, track.palette[2]);
    timeCurrent.textContent = '0:00';
    timeTotal.textContent = formatTime(track.duration);
    seek.value = '0';
    seek.style.setProperty('--progress', '0%');
    playlistList.querySelectorAll('.playlist-item').forEach((item, itemIndex) => {
      item.classList.toggle('is-active', itemIndex === index);
    });

    if ('mediaSession' in navigator && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: 'Death Ledger — Exile Radio',
        artwork: [{ src: '/img/favicon.svg', sizes: '64x64', type: 'image/svg+xml' }]
      });
    }

    if (autoplay) {
      audio.play().catch(() => {
        toast('Браузер не разрешил автозапуск. Нажмите Play.', 'info');
      });
    }
  }

  async function togglePlay() {
    if (!audio.src) return;
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        toast('Не удалось запустить трек. Проверьте звук браузера.', 'error');
      }
    } else {
      audio.pause();
    }
  }

  function nextTrack(autoplay = !audio.paused) {
    setTrack(index + 1, autoplay);
  }

  function prevTrack() {
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    setTrack(index - 1, !audio.paused);
  }

  function togglePlaylist(force) {
    const open = typeof force === 'boolean' ? force : !playlistPanel.classList.contains('is-open');
    playlistPanel.classList.toggle('is-open', open);
    playlistToggle.classList.toggle('is-active', open);
    playlistToggle.setAttribute('aria-expanded', String(open));
    if ('inert' in playlistPanel) playlistPanel.inert = !open;
  }

  function updateProgress() {
    if (isSeeking) return;
    const duration = Number.isFinite(audio.duration) ? audio.duration : tracks[index].duration;
    const ratio = duration ? Math.min(1, audio.currentTime / duration) : 0;
    seek.value = String(Math.round(ratio * 1000));
    seek.style.setProperty('--progress', `${(ratio * 100).toFixed(2)}%`);
    timeCurrent.textContent = formatTime(audio.currentTime);
    if (duration) timeTotal.textContent = formatTime(duration);
  }

  playBtn.addEventListener('click', togglePlay);
  cover.addEventListener('click', togglePlay);
  nextBtn.addEventListener('click', () => nextTrack());
  prevBtn.addEventListener('click', prevTrack);

  seek.addEventListener('input', () => {
    isSeeking = true;
    const duration = Number.isFinite(audio.duration) ? audio.duration : tracks[index].duration;
    const ratio = Number(seek.value) / 1000;
    seek.style.setProperty('--progress', `${(ratio * 100).toFixed(2)}%`);
    timeCurrent.textContent = formatTime(ratio * duration);
    if (duration) audio.currentTime = ratio * duration;
  });
  seek.addEventListener('change', () => {
    isSeeking = false;
  });

  volume.addEventListener('input', () => {
    vol = Number(volume.value);
    if (vol > 0) lastVolume = vol;
    updateVolumeUI();
  });

  volumeMobile.addEventListener('input', () => {
    vol = Number(volumeMobile.value);
    if (vol > 0) lastVolume = vol;
    updateVolumeUI();
  });

  muteBtn.addEventListener('click', () => {
    if (vol === 0) {
      vol = lastVolume || 55;
    } else {
      lastVolume = vol;
      vol = 0;
    }
    updateVolumeUI();
  });

  playlistToggle.addEventListener('click', () => togglePlaylist());
  playlistClose.addEventListener('click', () => togglePlaylist(false));
  playlistList.addEventListener('click', (event) => {
    const item = event.target.closest('[data-index]');
    if (!item) return;
    const nextIndex = Number(item.dataset.index);
    setTrack(nextIndex, true);
  });

  document.addEventListener('click', (event) => {
    if (root.contains(event.target)) return;
    togglePlaylist(false);
  });

  audio.addEventListener('play', updatePlayUI);
  audio.addEventListener('pause', updatePlayUI);
  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration)) timeTotal.textContent = formatTime(audio.duration);
    updateProgress();
  });
  audio.addEventListener('ended', () => nextTrack(true));
  audio.addEventListener('error', () => {
    updatePlayUI();
    toast('Аудиофайл недоступен. Проверьте, что треки сгенерированы (npm run audio).', 'error');
  });

  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
    navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack(true));
  }

  setTrack(0, false);
  updatePlayUI();
  updateVolumeUI();
  updateProgress();
}
