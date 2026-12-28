import type { EqPresetId, Language, ThemeGroupId, ThemeId } from '../types/music';

export interface Translations {
  appName: string;
  selectFolder: string;
  addFiles: string;
  loadSamples: string;
  library: string;
  favorites: string;
  queue: string;
  playlists: string;
  newPlaylist: string;
  searchPlaceholder: string;
  clearSearch: string;
  track: string;
  folder: string;
  duration: string;
  actions: string;
  equalizer: string;
  equalizerOff: string;
  equalizerOn: string;
  reset: string;
  presetsLabel: string;
  eqRangeLabel: string;
  presets: Record<EqPresetId, string>;
  theme: string;
  themeGroups: Record<ThemeGroupId, string>;
  themes: Record<ThemeId, string>;
  backgroundMotion: string;
  glassBlur: string;
  savedFoldersLabel: string;
  removeFolder: string;
  unavailableBadge: string;
  unavailableNotice: (n: number) => string;
  splashLoadingPrefs: string;
  splashScanning: string;
  splashRestoring: string;
  splashReady: string;
  splashSubtitle: string;
  noTracksTitle: string;
  noTracksSubtitle: string;
  noResultsTitle: string;
  noResultsSubtitle: string;
  emptyPlaylistTitle: string;
  emptyPlaylistSubtitle: string;
  emptyFavoritesTitle: string;
  emptyFavoritesSubtitle: string;
  emptyQueueTitle: string;
  emptyQueueSubtitle: string;
  dropHint: string;
  scanningFolder: string;
  tracksCount: (n: number) => string;
  missingFilesNotice: (n: number) => string;
  play: string;
  pause: string;
  next: string;
  previous: string;
  shuffle: string;
  repeatOff: string;
  repeatAll: string;
  repeatOne: string;
  mute: string;
  unmute: string;
  volume: string;
  seek: string;
  favorite: string;
  unfavorite: string;
  expandPlayer: string;
  collapsePlayer: string;
  addToPlaylist: string;
  removeFromPlaylist: string;
  removeFromQueue: string;
  noPlaylistsYet: string;
  createPlaylistTitle: string;
  renamePlaylistTitle: string;
  deletePlaylistTitle: string;
  deletePlaylistConfirm: (name: string) => string;
  playlistNameLabel: string;
  playlistNamePlaceholder: string;
  playlistCoverLabel: string;
  uploadCover: string;
  removeCover: string;
  coverTooLargeError: string;
  create: string;
  save: string;
  cancel: string;
  delete: string;
  rename: string;
  lyrics: string;
  syncedLyrics: string;
  noLyricsTitle: string;
  noLyricsSubtitle: string;
  pasteLyrics: string;
  loadLyricFile: string;
  editLyrics: string;
  saveLyrics: string;
  clearLyrics: string;
  lyricsPlaceholder: string;
  errors: {
    empty: string;
    tooLong: string;
    duplicate: string;
  };
  toast: {
    addedTracks: (n: number) => string;
    noAudioFound: string;
    folderError: string;
    folderRemoved: string;
    trackUnavailable: string;
    playbackError: string;
    addedToPlaylist: (playlist: string) => string;
    alreadyInPlaylist: (playlist: string) => string;
    removedFromPlaylist: string;
    playlistCreated: (name: string) => string;
    playlistUpdated: (name: string) => string;
    playlistDeleted: (name: string) => string;
    samplesLoaded: string;
    addedFavorite: string;
    removedFavorite: string;
    lyricsSaved: string;
    lyricsCleared: string;
  };
  shortcutsHint: string;
  close: string;
  openMenu: string;
  nowPlaying: string;
  nothingPlaying: string;
  selectTrackHint: string;
  visualizer: string;
}

const en: Translations = {
  appName: 'Epic Music',
  selectFolder: 'انتخاب پوشه (Select Folder)',
  addFiles: 'انتخاب فایل (Add Files)',
  loadSamples: 'Try Sample Audio',
  library: 'Folder Tracks',
  favorites: 'Favorites',
  queue: 'Queue',
  playlists: 'Playlists',
  newPlaylist: 'New Playlist',
  searchPlaceholder: 'Search tracks, artists, albums...',
  clearSearch: 'Clear search',
  track: 'Track',
  folder: 'Folder',
  duration: 'Time',
  actions: 'Actions',
  equalizer: 'Equalizer',
  equalizerOff: 'Off',
  equalizerOn: 'On',
  reset: 'Reset',
  presetsLabel: 'Presets',
  eqRangeLabel: 'Gain range',
  presets: {
    flat: 'Flat',
    'bass-boost': 'Bass Boost',
    vocal: 'Vocal',
    rock: 'Rock',
    electronic: 'Electronic',
    custom: 'Custom',
  },
  theme: 'Theme',
  themeGroups: {
    glass: 'Glass & Light',
    neon: 'Neon & Gaming',
    chill: 'Chill',
  },
  themes: {
    'liquid-glass': 'Liquid Glass',
    'midnight-aurora': 'Midnight Aurora',
    'frost-white': 'Frost White Glass',
    matrix: 'Matrix Green',
    cyberpunk: 'Cyberpunk',
    synthwave: 'Synthwave Sunset',
    'crimson-viper': 'Crimson Viper',
    'gold-obsidian': 'Gold & Obsidian',
    'lofi-matcha': 'Lofi Matcha',
  },
  backgroundMotion: 'Background Motion',
  glassBlur: 'Glass Blur',
  savedFoldersLabel: 'Saved Folders',
  removeFolder: 'Remove folder',
  unavailableBadge: 'Unavailable',
  unavailableNotice: (n) =>
    n === 1
      ? '1 track file is currently unavailable or moved.'
      : `${n} track files are currently unavailable or moved.`,
  splashLoadingPrefs: 'Loading preferences...',
  splashScanning: 'Scanning music library...',
  splashRestoring: 'Restoring playlists & tracks...',
  splashReady: 'Ready',
  splashSubtitle: 'Offline Hi-Fi Audio Player',
  noTracksTitle: 'Your offline library is empty',
  noTracksSubtitle:
    'Pick a music folder to scan MP3, WAV, OGG, FLAC, M4A, and matching .lrc/.txt lyrics recursively, drop files here, or load sample tracks.',
  noResultsTitle: 'No matching tracks',
  noResultsSubtitle: 'Try a different keyword or clear the search filter.',
  emptyPlaylistTitle: 'This playlist is empty',
  emptyPlaylistSubtitle: 'Open Folder Tracks and use the + button on any song to add it here.',
  emptyFavoritesTitle: 'No favorite tracks yet',
  emptyFavoritesSubtitle: 'Tap the heart icon on any track or inside Now Playing to save it here.',
  emptyQueueTitle: 'Queue is empty',
  emptyQueueSubtitle: 'Select any track from your library to start listening.',
  dropHint: 'Drop audio or .lrc lyric files to load',
  scanningFolder: 'Scanning audio files & metadata...',
  tracksCount: (n) => (n === 1 ? '1 track' : `${n} tracks`),
  missingFilesNotice: (n) =>
    n === 1
      ? '1 saved track is not in the currently loaded folder.'
      : `${n} saved tracks are not in the currently loaded folder.`,
  play: 'Play',
  pause: 'Pause',
  next: 'Next track',
  previous: 'Previous track',
  shuffle: 'Shuffle',
  repeatOff: 'Repeat off',
  repeatAll: 'Repeat all',
  repeatOne: 'Repeat one',
  mute: 'Mute',
  unmute: 'Unmute',
  volume: 'Volume',
  seek: 'Seek position',
  favorite: 'Add to Favorites',
  unfavorite: 'Remove from Favorites',
  expandPlayer: 'Expand Now Playing view',
  collapsePlayer: 'Close Now Playing view',
  addToPlaylist: 'Add to playlist',
  removeFromPlaylist: 'Remove from playlist',
  removeFromQueue: 'Remove from queue',
  noPlaylistsYet: 'No custom playlists yet',
  createPlaylistTitle: 'Create Playlist',
  renamePlaylistTitle: 'Edit Playlist',
  deletePlaylistTitle: 'Delete Playlist',
  deletePlaylistConfirm: (name) => `Delete "${name}"? Your audio files on disk will not be touched.`,
  playlistNameLabel: 'Playlist name',
  playlistNamePlaceholder: 'e.g. Night Drive or شب‌های آرام',
  playlistCoverLabel: 'Playlist cover',
  uploadCover: 'Upload image',
  removeCover: 'Clear image',
  coverTooLargeError: 'Could not read this image. Please choose a JPG, PNG, or WebP image.',
  create: 'Create',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  rename: 'Edit',
  lyrics: 'Lyrics',
  syncedLyrics: 'Synced',
  noLyricsTitle: 'No lyrics found',
  noLyricsSubtitle: 'Load a .lrc or .txt file from your computer, or paste lyrics for this song.',
  pasteLyrics: 'Paste lyrics',
  loadLyricFile: 'Load .lrc / .txt',
  editLyrics: 'Edit',
  saveLyrics: 'Save lyrics',
  clearLyrics: 'Clear',
  lyricsPlaceholder: 'Paste plain lyrics or [mm:ss.xx] synced LRC timestamps here...',
  errors: {
    empty: 'Please enter a playlist name.',
    tooLong: 'Playlist name must be 48 characters or fewer.',
    duplicate: 'A playlist with this name already exists.',
  },
  toast: {
    addedTracks: (n) => (n === 1 ? 'Loaded 1 audio track' : `Loaded ${n} audio tracks`),
    noAudioFound: 'No supported audio files (.mp3, .wav, .ogg, .flac, .m4a) found.',
    folderError: 'Could not read the selected folder. Try Add Files instead.',
    folderRemoved: 'Folder removed from library',
    trackUnavailable: 'This file is missing or moved. Re-select its folder to relink.',
    playbackError: 'Could not play this audio file. The format may be unsupported.',
    addedToPlaylist: (playlist) => `Added to "${playlist}"`,
    alreadyInPlaylist: (playlist) => `Already in "${playlist}"`,
    removedFromPlaylist: 'Removed from playlist',
    playlistCreated: (name) => `Created "${name}"`,
    playlistUpdated: (name) => `Updated "${name}"`,
    playlistDeleted: (name) => `Deleted "${name}"`,
    samplesLoaded: 'Loaded 4 offline sample tracks with synced lyrics',
    addedFavorite: 'Added to Favorites',
    removedFavorite: 'Removed from Favorites',
    lyricsSaved: 'Lyrics saved offline',
    lyricsCleared: 'Custom lyrics cleared',
  },
  shortcutsHint: 'Space Play/Pause · ←/→ Seek 5s',
  close: 'Close',
  openMenu: 'Open library menu',
  nowPlaying: 'Now Playing',
  nothingPlaying: 'No track selected',
  selectTrackHint: 'Choose a song to begin playback',
  visualizer: 'Audio Visualizer',
};

const fa: Translations = {
  appName: 'Epic Music',
  selectFolder: 'انتخاب پوشه (Select Folder)',
  addFiles: 'انتخاب فایل (Add Files)',
  loadSamples: 'پخش نمونه صوتی آفلاین',
  library: 'آهنگ‌های پوشه',
  favorites: 'علاقه‌مندی‌ها',
  queue: 'صف پخش',
  playlists: 'لیست‌های پخش',
  newPlaylist: 'لیست جدید',
  searchPlaceholder: 'جستجو در نام آهنگ، خواننده، آلبوم...',
  clearSearch: 'پاک کردن جستجو',
  track: 'نام آهنگ',
  folder: 'پوشه',
  duration: 'زمان',
  actions: 'عملیات',
  equalizer: 'اکولایزر',
  equalizerOff: 'خاموش',
  equalizerOn: 'روشن',
  reset: 'بازنشانی',
  presetsLabel: 'پیش‌تنظیم‌ها',
  eqRangeLabel: 'محدوده تقویت',
  presets: {
    flat: 'عادی',
    'bass-boost': 'باس قوی',
    vocal: 'خواننده',
    rock: 'راک',
    electronic: 'الکترونیک',
    custom: 'سفارشی',
  },
  theme: 'پوسته',
  themeGroups: {
    glass: 'شیشه‌ای و روشن',
    neon: 'نئون و گیمینگ',
    chill: 'آرامش‌بخش',
  },
  themes: {
    'liquid-glass': 'شیشه‌ای',
    'midnight-aurora': 'شفق نیمه‌شب',
    'frost-white': 'شیشه سفید یخی',
    matrix: 'ماتریکس',
    cyberpunk: 'سایبرپانک',
    synthwave: 'غروب سینث‌ویو',
    'crimson-viper': 'افعی زرشکی',
    'gold-obsidian': 'طلایی و آبسیدین',
    'lofi-matcha': 'لو-فای ماچا',
  },
  backgroundMotion: 'حرکت پس‌زمینه',
  glassBlur: 'تاری شیشه (Blur)',
  savedFoldersLabel: 'پوشه‌های ذخیره‌شده',
  removeFolder: 'حذف پوشه',
  unavailableBadge: 'ناموجود',
  unavailableNotice: (n) => `${n} فایل صوتی جابه‌جا یا ناموجود شده است.`,
  splashLoadingPrefs: 'در حال بارگذاری تنظیمات...',
  splashScanning: 'در حال اسکن کتابخانه موسیقی...',
  splashRestoring: 'در حال بازیابی لیست‌های پخش و آهنگ‌ها...',
  splashReady: 'آماده پخش',
  splashSubtitle: 'پخش‌کننده موسیقی آفلاین',
  noTracksTitle: 'کتابخانه آفلاین شما خالی است',
  noTracksSubtitle:
    'یک پوشه موسیقی انتخاب کنید تا فایل‌های MP3، WAV، OGG، FLAC، M4A و فایل‌های متن .lrc/.txt بارگذاری شوند، فایل‌ها را اینجا رها کنید یا نمونه‌ها را امتحان کنید.',
  noResultsTitle: 'آهنگی پیدا نشد',
  noResultsSubtitle: 'عبارت دیگری جستجو کنید یا فیلتر جستجو را پاک نمایید.',
  emptyPlaylistTitle: 'این لیست پخش خالی است',
  emptyPlaylistSubtitle: 'از بخش آهنگ‌های پوشه با دکمه + آهنگ دلخواه خود را اضافه کنید.',
  emptyFavoritesTitle: 'هنوز آهنگی در علاقه‌مندی‌ها نیست',
  emptyFavoritesSubtitle: 'با کلیک روی آیکون قلب روی هر آهنگ آن را اینجا ذخیره کنید.',
  emptyQueueTitle: 'صف پخش خالی است',
  emptyQueueSubtitle: 'برای شروع پخش یکی از آهنگ‌ها را انتخاب کنید.',
  dropHint: 'فایل‌های صوتی یا متن .lrc را اینجا رها کنید',
  scanningFolder: 'در حال اسکن فایل‌ها و متادیتا...',
  tracksCount: (n) => `${n} آهنگ`,
  missingFilesNotice: (n) => `${n} آهنگ ذخیره‌شده در پوشه فعلی موجود نیست.`,
  play: 'پخش',
  pause: 'توقف',
  next: 'آهنگ بعدی',
  previous: 'آهنگ قبلی',
  shuffle: 'پخش تصادفی',
  repeatOff: 'تکرار خاموش',
  repeatAll: 'تکرار همه',
  repeatOne: 'تکرار یک آهنگ',
  mute: 'قطع صدا',
  unmute: 'وصل صدا',
  volume: 'صدا',
  seek: 'جستجو در زمان آهنگ',
  favorite: 'افزودن به علاقه‌مندی‌ها',
  unfavorite: 'حذف از علاقه‌مندی‌ها',
  expandPlayer: 'باز کردن نمای کامل در حال پخش',
  collapsePlayer: 'بستن نمای کامل',
  addToPlaylist: 'افزودن به لیست پخش',
  removeFromPlaylist: 'حذف از لیست پخش',
  removeFromQueue: 'حذف از صف',
  noPlaylistsYet: 'هنوز لیست پخشی ساخته نشده',
  createPlaylistTitle: 'ساخت لیست پخش جدید',
  renamePlaylistTitle: 'ویرایش لیست پخش',
  deletePlaylistTitle: 'حذف لیست پخش',
  deletePlaylistConfirm: (name) => `آیا لیست «${name}» حذف شود؟ فایل‌های اصلی روی سیستم شما حذف نمی‌شوند.`,
  playlistNameLabel: 'نام لیست پخش',
  playlistNamePlaceholder: 'مثلاً: شب‌های آرام یا Night Drive',
  playlistCoverLabel: 'تصویر کاور لیست پخش',
  uploadCover: 'آپلود تصویر',
  removeCover: 'حذف تصویر',
  coverTooLargeError: 'خواندن تصویر ممکن نبود. لطفاً تصویر JPG، PNG یا WebP انتخاب کنید.',
  create: 'ایجاد',
  save: 'ذخیره',
  cancel: 'انصراف',
  delete: 'حذف',
  rename: 'ویرایش',
  lyrics: 'متن آهنگ',
  syncedLyrics: 'همگام‌سازی‌شده',
  noLyricsTitle: 'متن آهنگی پیدا نشد',
  noLyricsSubtitle: 'فایل .lrc یا .txt را بارگذاری کنید یا متن آهنگ را دستی وارد نمایید.',
  pasteLyrics: 'وارد کردن متن',
  loadLyricFile: 'بارگذاری .lrc / .txt',
  editLyrics: 'ویرایش',
  saveLyrics: 'ذخیره متن',
  clearLyrics: 'پاک کردن',
  lyricsPlaceholder: 'متن ساده یا زمان‌بندی [mm:ss.xx] را اینجا بچسبانید...',
  errors: {
    empty: 'لطفاً یک نام وارد کنید.',
    tooLong: 'نام لیست پخش نباید بیشتر از ۴۸ کاراکتر باشد.',
    duplicate: 'لیست پخشی با این نام وجود دارد.',
  },
  toast: {
    addedTracks: (n) => `${n} فایل صوتی بارگذاری شد`,
    noAudioFound: 'هیچ فایل صوتی پشتیبانی‌شده (.mp3, .wav, .ogg, .flac, .m4a) پیدا نشد.',
    folderError: 'دسترسی به پوشه امکان‌پذیر نبود. لطفاً از «انتخاب فایل» استفاده کنید.',
    folderRemoved: 'پوشه از کتابخانه حذف شد',
    trackUnavailable: 'این فایل جابه‌جا یا حذف شده است. پوشه آن را دوباره انتخاب کنید.',
    playbackError: 'پخش این فایل ممکن نیست. ممکن است فرمت پشتیبانی نشود.',
    addedToPlaylist: (playlist) => `به لیست «${playlist}» اضافه شد`,
    alreadyInPlaylist: (playlist) => `قبلاً در لیست «${playlist}» موجود است`,
    removedFromPlaylist: 'از لیست پخش حذف شد',
    playlistCreated: (name) => `لیست «${name}» ساخته شد`,
    playlistUpdated: (name) => `لیست «${name}» به‌روزرسانی شد`,
    playlistDeleted: (name) => `لیست «${name}» حذف شد`,
    samplesLoaded: '۴ آهنگ نمونه آفلاین با متن همگام‌سازی‌شده بارگذاری شد',
    addedFavorite: 'به علاقه‌مندی‌ها اضافه شد',
    removedFavorite: 'از علاقه‌مندی‌ها حذف شد',
    lyricsSaved: 'متن آهنگ ذخیره شد',
    lyricsCleared: 'متن سفارشی پاک شد',
  },
  shortcutsHint: 'Space پخش/توقف · ←/→ جابه‌جایی ۵ ثانیه',
  close: 'بستن',
  openMenu: 'باز کردن منو',
  nowPlaying: 'در حال پخش',
  nothingPlaying: 'آهنگی انتخاب نشده',
  selectTrackHint: 'یک آهنگ را برای پخش انتخاب کنید',
  visualizer: 'نمایشگر طیف صدا',
};

export const DICT: Record<Language, Translations> = { en, fa };
