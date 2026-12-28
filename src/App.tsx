import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CachedTrackSnapshot,
  EqPresetId,
  PlayerPrefs,
  Playlist,
  SidebarView,
  ThemeId,
  Track,
} from './types/music';
import {
  addTrackToPlaylist,
  clampGain,
  clampSeekTime,
  clampVolume,
  cycleRepeatMode,
  detectMatchingPreset,
  EQ_PRESETS,
  filterTracks,
  getNextTrackIndex,
  getPrevTrackIndex,
  removeTrackFromPlaylist,
} from './utils/musicLogic';
import {
  loadFavorites,
  loadManualLyrics,
  loadPlaylists,
  loadPrefs,
  loadTrackSnapshots,
  saveFavorites,
  saveManualLyrics,
  savePlaylists,
  savePrefs,
  saveTrackSnapshots,
  snapshotToUnavailableTrack,
  trackToSnapshot,
} from './utils/storage';
import {
  dataTransferToTracks,
  fileListToTracks,
  pickFolderTracks,
  revokeTrackUrls,
  supportsDirectoryPicker,
} from './utils/fileScanner';
import {
  desktopRecordToTrack,
  hydrateDesktopTracksMetadata,
  isElectronDesktop,
} from './utils/desktopLibrary';
import { audioEngine } from './utils/audioEngine';
import { generateSampleTracks } from './utils/sampleAudio';
import { getCoverPreset } from './utils/playlistCovers';
import { DICT } from './utils/i18n';
import { ThemeBackground } from './components/ThemeBackground';
import { ThemeSwitcherMenu } from './components/ThemeSwitcherMenu';
import { SplashScreen } from './components/SplashScreen';
import { Sidebar } from './components/Sidebar';
import { TrackList } from './components/TrackList';
import { EqualizerPanel } from './components/EqualizerPanel';
import { PlayerBar } from './components/PlayerBar';
import { PlaylistModal, type PlaylistModalState } from './components/PlaylistModal';
import { NowPlayingModal } from './components/NowPlayingModal';
import { Artwork } from './components/Artwork';
import { VisualizerCanvas } from './components/VisualizerCanvas';
import {
  IconClose,
  IconEdit,
  IconExpand,
  IconFilePlus,
  IconFolder,
  IconHeart,
  IconMenu,
  IconPlaylist,
  IconSearch,
  IconSliders,
} from './components/Icons';

export default function App() {
  const [prefs, setPrefs] = useState<PlayerPrefs>(() => loadPrefs());
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadPlaylists());
  const [favoriteKeyList, setFavoriteKeyList] = useState<string[]>(() => loadFavorites());
  const [manualLyrics, setManualLyrics] = useState<Record<string, string>>(() => loadManualLyrics());
  const [trackSnapshots, setTrackSnapshots] = useState<Record<string, CachedTrackSnapshot>>(() =>
    loadTrackSnapshots()
  );
  const [savedFolders, setSavedFolders] = useState<string[]>([]);
  const [libraryTracks, setLibraryTracks] = useState<Track[]>([]);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [activeView, setActiveView] = useState<SidebarView>({ kind: 'library' });
  const [searchQuery, setSearchQuery] = useState('');
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [eqOpen, setEqOpen] = useState(true);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileEqOpen, setMobileEqOpen] = useState(false);
  const [modalState, setModalState] = useState<PlaylistModalState | null>(null);
  const [pendingTrackForNewPlaylist, setPendingTrackForNewPlaylist] = useState<Track | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);

  // Splash Screen lifecycle state
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashExiting, setSplashExiting] = useState(false);
  const [splashProgress, setSplashProgress] = useState(15);
  const [splashStatusKey, setSplashStatusKey] = useState<
    'splashLoadingPrefs' | 'splashScanning' | 'splashRestoring' | 'splashReady'
  >('splashLoadingPrefs');

  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);
  const libraryRef = useRef<Track[]>([]);
  const hydrationCancelRef = useRef<{ cancelled: boolean }>({ cancelled: false });
  const toastTimerRef = useRef<number | null>(null);
  const prevThemeRef = useRef<ThemeId>(prefs.theme);

  const t = DICT[prefs.language];

  // Sync language, direction, active theme, and performance toggles on document root
  useEffect(() => {
    const root = document.documentElement;
    const themeChanged = prevThemeRef.current !== prefs.theme;
    prevThemeRef.current = prefs.theme;

    root.lang = prefs.language;
    root.dir = prefs.language === 'fa' ? 'rtl' : 'ltr';

    let rafA = 0;
    let rafB = 0;
    let fallbackTimer = 0;
    if (themeChanged) {
      root.setAttribute('data-theme-switching', 'true');
    }

    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-motion', prefs.motionEnabled ? 'on' : 'off');
    root.setAttribute('data-blur', prefs.blurEnabled ? 'on' : 'off');

    if (themeChanged) {
      // Force synchronous style flush so CSS custom properties snap instantaneously
      void root.offsetHeight;
      const clear = () => {
        root.removeAttribute('data-theme-switching');
      };
      rafA = window.requestAnimationFrame(() => {
        rafB = window.requestAnimationFrame(clear);
      });
      fallbackTimer = window.setTimeout(clear, 80);
    }

    return () => {
      if (rafA) window.cancelAnimationFrame(rafA);
      if (rafB) window.cancelAnimationFrame(rafB);
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
    };
  }, [prefs.language, prefs.theme, prefs.motionEnabled, prefs.blurEnabled]);

  // Persist prefs, playlists, favorites, manual lyrics, and browser metadata snapshots locally
  useEffect(() => {
    savePrefs(prefs);
    audioEngine.setVolume(prefs.volume, prefs.muted);
    audioEngine.setEq(prefs.eq.enabled, prefs.eq.gains);
  }, [prefs]);

  useEffect(() => {
    savePlaylists(playlists);
  }, [playlists]);

  useEffect(() => {
    saveFavorites(favoriteKeyList);
  }, [favoriteKeyList]);

  useEffect(() => {
    saveManualLyrics(manualLyrics);
  }, [manualLyrics]);

  useEffect(() => {
    saveTrackSnapshots(trackSnapshots);
  }, [trackSnapshots]);

  useEffect(() => {
    libraryRef.current = libraryTracks;
  }, [libraryTracks]);

  const applyDesktopMetadataPatches = useCallback((patches: Map<string, Partial<Track>>) => {
    setLibraryTracks((prev) =>
      prev.map((tr) => {
        const patch = patches.get(tr.key);
        return patch ? { ...tr, ...patch } : tr;
      })
    );
    setTrackSnapshots((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [key, patch] of patches.entries()) {
        const existing = next[key];
        if (existing) {
          next[key] = {
            ...existing,
            title: patch.title ?? existing.title,
            artist: patch.artist ?? existing.artist,
            album: patch.album ?? existing.album,
          };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const recordSnapshotsForTracks = useCallback((tracks: Track[]) => {
    if (tracks.length === 0) return;
    setTrackSnapshots((prev) => {
      const next = { ...prev };
      for (const tr of tracks) {
        if (!tr.isSample) {
          next[tr.key] = trackToSnapshot(tr);
        }
      }
      return next;
    });
  }, []);

  // Async startup splash + saved folder rescan hydration (with min display time + safety timeout)
  useEffect(() => {
    let active = true;
    const startedAt = Date.now();
    const MIN_SPLASH_MS = 950;
    const SAFETY_TIMEOUT_MS = 6500;
    let exited = false;
    let exitTimer: number | null = null;
    let unmountTimer: number | null = null;

    const finishSplash = () => {
      if (!active || exited) return;
      exited = true;
      setSplashStatusKey('splashReady');
      setSplashProgress(100);
      const elapsed = Date.now() - startedAt;
      const wait = Math.max(0, MIN_SPLASH_MS - elapsed);
      exitTimer = window.setTimeout(() => {
        if (!active) return;
        setSplashExiting(true);
        unmountTimer = window.setTimeout(() => {
          if (active) setSplashVisible(false);
        }, 400);
      }, wait);
    };

    const safetyTimer = window.setTimeout(finishSplash, SAFETY_TIMEOUT_MS);

    const bootstrap = async () => {
      try {
        setSplashStatusKey('splashScanning');
        setSplashProgress(35);

        if (isElectronDesktop() && window.epicDesktop) {
          const scan = await window.epicDesktop.loadLibrary();
          if (!active) return;
          setSplashStatusKey('splashRestoring');
          setSplashProgress(78);
          setSavedFolders(scan.folders || []);
          const tracks = (scan.tracks || []).map(desktopRecordToTrack);
          setLibraryTracks(tracks);
          setQueueIds(tracks.filter((tr) => tr.available !== false).map((tr) => tr.id));
          recordSnapshotsForTracks(tracks);

          // Hydrate newly discovered ID3/FLAC/M4A artwork & tags asynchronously in the background
          hydrationCancelRef.current.cancelled = true;
          const token = { cancelled: false };
          hydrationCancelRef.current = token;
          void hydrateDesktopTracksMetadata(tracks, applyDesktopMetadataPatches, token);
        } else {
          // Safe browser fallback: pause briefly while letting preferences hydrate
          await new Promise((r) => window.setTimeout(r, 120));
          if (!active) return;
          setSplashStatusKey('splashRestoring');
          setSplashProgress(75);
        }
      } catch {
        // Keep app usable even if a saved folder is disconnected or unreadable
      } finally {
        finishSplash();
      }
    };

    void bootstrap();

    return () => {
      active = false;
      hydrationCancelRef.current.cancelled = true;
      window.clearTimeout(safetyTimer);
      if (exitTimer) window.clearTimeout(exitTimer);
      if (unmountTimer) window.clearTimeout(unmountTimer);
    };
  }, [applyDesktopMetadataPatches, recordSnapshotsForTracks]);

  useEffect(() => {
    return () => {
      hydrationCancelRef.current.cancelled = true;
      revokeTrackUrls(libraryRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const favoriteKeys = useMemo(() => new Set(favoriteKeyList), [favoriteKeyList]);

  const trackById = useMemo(() => {
    const map = new Map<string, Track>();
    for (const tr of libraryTracks) map.set(tr.id, tr);
    return map;
  }, [libraryTracks]);

  const trackByKey = useMemo(() => {
    const map = new Map<string, Track>();
    for (const tr of libraryTracks) {
      if (!map.has(tr.key)) map.set(tr.key, tr);
    }
    return map;
  }, [libraryTracks]);

  const queueTracks = useMemo(
    () => queueIds.map((id) => trackById.get(id)).filter((tr): tr is Track => Boolean(tr)),
    [queueIds, trackById]
  );

  const currentTrack = currentTrackId ? trackById.get(currentTrackId) ?? null : null;

  const activePlaylist = useMemo(() => {
    if (activeView.kind !== 'playlist') return null;
    return playlists.find((p) => p.id === activeView.playlistId) ?? null;
  }, [activeView, playlists]);

  useEffect(() => {
    if (activeView.kind === 'playlist' && !activePlaylist) {
      setActiveView({ kind: 'library' });
    }
  }, [activeView, activePlaylist]);

  const { viewTracks, missingCount } = useMemo(() => {
    if (activeView.kind === 'library') {
      const missing = libraryTracks.filter((tr) => tr.available === false).length;
      return { viewTracks: libraryTracks, missingCount: missing };
    }
    if (activeView.kind === 'queue') {
      return { viewTracks: queueTracks, missingCount: 0 };
    }
    if (activeView.kind === 'favorites') {
      const resolved: Track[] = [];
      let missing = 0;
      for (const key of favoriteKeyList) {
        const match = trackByKey.get(key);
        if (match) {
          resolved.push(match);
          if (match.available === false) missing += 1;
        } else if (trackSnapshots[key]) {
          resolved.push(snapshotToUnavailableTrack(trackSnapshots[key]));
          missing += 1;
        } else {
          missing += 1;
        }
      }
      return { viewTracks: resolved, missingCount: missing };
    }
    if (!activePlaylist) {
      return { viewTracks: [], missingCount: 0 };
    }
    const resolved: Track[] = [];
    let missing = 0;
    for (const key of activePlaylist.trackKeys) {
      const match = trackByKey.get(key);
      if (match) {
        resolved.push(match);
        if (match.available === false) missing += 1;
      } else if (trackSnapshots[key]) {
        resolved.push(snapshotToUnavailableTrack(trackSnapshots[key]));
        missing += 1;
      } else {
        missing += 1;
      }
    }
    return { viewTracks: resolved, missingCount: missing };
  }, [activeView, libraryTracks, queueTracks, favoriteKeyList, activePlaylist, trackByKey, trackSnapshots]);

  const displayedTracks = useMemo(
    () => filterTracks(viewTracks, searchQuery),
    [viewTracks, searchQuery]
  );

  const playTrackDirect = useCallback(
    async (track: Track) => {
      if (track.available === false || !track.url) {
        showToast(t.toast.trackUnavailable, 'error');
        return;
      }
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration || 0);
      try {
        await audioEngine.loadAndPlay(track.url);
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
        showToast(t.toast.playbackError, 'error');
      }
    },
    [showToast, t.toast.playbackError, t.toast.trackUnavailable]
  );

  const handlePlayFromView = useCallback(
    async (track: Track) => {
      if (currentTrackId === track.id) {
        if (isPlaying) {
          audioEngine.pause();
          setIsPlaying(false);
        } else {
          try {
            await audioEngine.play();
            setIsPlaying(true);
          } catch {
            showToast(t.toast.playbackError, 'error');
          }
        }
        return;
      }
      if (activeView.kind !== 'queue') {
        setQueueIds(displayedTracks.map((tr) => tr.id));
      }
      await playTrackDirect(track);
    },
    [activeView.kind, currentTrackId, displayedTracks, isPlaying, playTrackDirect, showToast, t.toast.playbackError]
  );

  const handleNext = useCallback(
    (fromTrackEnd = false) => {
      const all = queueTracks.length > 0 ? queueTracks : libraryTracks;
      const activeQueue = all.filter((tr) => tr.available !== false);
      if (activeQueue.length === 0) return;
      const curIdx = activeQueue.findIndex((tr) => tr.id === currentTrackId);
      const nextIdx = getNextTrackIndex(curIdx, activeQueue.length, {
        shuffle: prefs.shuffle,
        repeat: prefs.repeat,
        fromTrackEnd,
      });
      if (nextIdx === null) {
        setIsPlaying(false);
        return;
      }
      const nextTrack = activeQueue[nextIdx];
      if (fromTrackEnd && prefs.repeat === 'one' && nextTrack.id === currentTrackId) {
        audioEngine.seek(0);
        audioEngine.play().catch(() => {});
        return;
      }
      void playTrackDirect(nextTrack);
    },
    [currentTrackId, libraryTracks, playTrackDirect, prefs.repeat, prefs.shuffle, queueTracks]
  );

  const handlePrev = useCallback(() => {
    const all = queueTracks.length > 0 ? queueTracks : libraryTracks;
    const activeQueue = all.filter((tr) => tr.available !== false);
    if (activeQueue.length === 0) return;
    if (currentTime > 3) {
      audioEngine.seek(0);
      setCurrentTime(0);
      return;
    }
    const curIdx = activeQueue.findIndex((tr) => tr.id === currentTrackId);
    const prevIdx = getPrevTrackIndex(curIdx, activeQueue.length, {
      shuffle: prefs.shuffle,
      repeat: prefs.repeat,
    });
    if (prevIdx !== null) {
      void playTrackDirect(activeQueue[prevIdx]);
    }
  }, [currentTime, currentTrackId, libraryTracks, playTrackDirect, prefs.repeat, prefs.shuffle, queueTracks]);

  const handleTogglePlay = useCallback(async () => {
    if (!currentTrack) {
      const first = displayedTracks[0] ?? libraryTracks[0];
      if (first) {
        setQueueIds((displayedTracks.length > 0 ? displayedTracks : libraryTracks).map((tr) => tr.id));
        await playTrackDirect(first);
      }
      return;
    }
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioEngine.play();
        setIsPlaying(true);
      } catch {
        showToast(t.toast.playbackError, 'error');
      }
    }
  }, [currentTrack, displayedTracks, isPlaying, libraryTracks, playTrackDirect, showToast, t.toast.playbackError]);

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = clampSeekTime(time, duration);
      audioEngine.seek(clamped);
      setCurrentTime(clamped);
    },
    [duration]
  );

  // Audio element event listeners
  const handleNextRef = useRef(handleNext);
  handleNextRef.current = handleNext;

  useEffect(() => {
    const audio = audioEngine.element;
    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(dur);
      if (dur > 0 && currentTrackId) {
        setLibraryTracks((prev) => {
          const updated = prev.map((tr) => (tr.id === currentTrackId ? { ...tr, duration: dur } : tr));
          const matched = updated.find((tr) => tr.id === currentTrackId);
          if (matched && isElectronDesktop() && window.epicDesktop && matched.filePath) {
            window.epicDesktop
              .saveTrackMetadata([{ key: matched.key, duration: dur }])
              .catch(() => {});
          }
          if (matched && !matched.isSample) {
            setTrackSnapshots((snapPrev) => ({
              ...snapPrev,
              [matched.key]: trackToSnapshot(matched),
            }));
          }
          return updated;
        });
      }
    };
    const onEnded = () => handleNextRef.current(true);
    const onPause = () => setIsPlaying(false);
    const onPlay = () => setIsPlaying(true);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('durationchange', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('durationchange', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
    };
  }, [currentTrackId]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable ||
        modalState !== null
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        if (currentTrack) {
          e.preventDefault();
          handleSeek(currentTime + 5);
        }
      } else if (e.code === 'ArrowLeft') {
        if (currentTrack) {
          e.preventDefault();
          handleSeek(currentTime - 5);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTime, currentTrack, handleSeek, handleTogglePlay, modalState]);

  const mergeLoadedTracks = useCallback(
    (incoming: Track[], replace: boolean) => {
      if (incoming.length === 0) {
        showToast(t.toast.noAudioFound, 'info');
        return;
      }

      setLibraryTracks((prev) => {
        if (replace) {
          revokeTrackUrls(prev);
          return incoming;
        }
        const existingKeys = new Set(prev.map((tr) => tr.key));
        const fresh: Track[] = [];
        for (const tr of incoming) {
          if (existingKeys.has(tr.key)) {
            revokeTrackUrls([tr]);
          } else {
            fresh.push(tr);
            existingKeys.add(tr.key);
          }
        }
        return [...prev, ...fresh];
      });

      if (replace) {
        setQueueIds(incoming.filter((tr) => tr.available !== false).map((tr) => tr.id));
        setCurrentTrackId(null);
        setCurrentTime(0);
        setDuration(0);
        setNowPlayingOpen(false);
        audioEngine.pause();
        setIsPlaying(false);
        setActiveView({ kind: 'library' });
      } else {
        setQueueIds((prev) => {
          const existing = new Set(prev);
          return [
            ...prev,
            ...incoming
              .filter((tr) => tr.available !== false && !existing.has(tr.id))
              .map((tr) => tr.id),
          ];
        });
      }

      recordSnapshotsForTracks(incoming);
      showToast(t.toast.addedTracks(incoming.length));
    },
    [recordSnapshotsForTracks, showToast, t.toast]
  );

  const handleSelectFolder = useCallback(async () => {
    if (isElectronDesktop() && window.epicDesktop) {
      setIsScanning(true);
      try {
        const res = await window.epicDesktop.selectFolders();
        if (!res.cancelled && res.tracks) {
          setSavedFolders(res.folders || []);
          const nextTracks = res.tracks.map(desktopRecordToTrack);
          setLibraryTracks(nextTracks);
          setQueueIds(nextTracks.filter((tr) => tr.available !== false).map((tr) => tr.id));
          recordSnapshotsForTracks(nextTracks);
          showToast(t.toast.addedTracks(nextTracks.filter((tr) => tr.available !== false).length));

          hydrationCancelRef.current.cancelled = true;
          const token = { cancelled: false };
          hydrationCancelRef.current = token;
          void hydrateDesktopTracksMetadata(nextTracks, applyDesktopMetadataPatches, token);
        }
      } catch {
        showToast(t.toast.folderError, 'error');
      } finally {
        setIsScanning(false);
      }
      return;
    }

    if (supportsDirectoryPicker()) {
      setIsScanning(true);
      try {
        const { tracks, cancelled } = await pickFolderTracks();
        if (!cancelled) {
          mergeLoadedTracks(tracks, true);
        }
      } catch {
        folderInputRef.current?.click();
      } finally {
        setIsScanning(false);
      }
    } else {
      folderInputRef.current?.click();
    }
  }, [applyDesktopMetadataPatches, mergeLoadedTracks, recordSnapshotsForTracks, showToast, t.toast]);

  const handleAddFiles = useCallback(async () => {
    if (isElectronDesktop() && window.epicDesktop) {
      setIsScanning(true);
      try {
        const res = await window.epicDesktop.addFiles();
        if (!res.cancelled && res.tracks) {
          setSavedFolders(res.folders || []);
          const nextTracks = res.tracks.map(desktopRecordToTrack);
          setLibraryTracks(nextTracks);
          setQueueIds((prev) => {
            const existing = new Set(prev);
            return [
              ...prev,
              ...nextTracks
                .filter((tr) => tr.available !== false && !existing.has(tr.id))
                .map((tr) => tr.id),
            ];
          });
          recordSnapshotsForTracks(nextTracks);
          showToast(t.toast.addedTracks(nextTracks.filter((tr) => tr.available !== false).length));

          hydrationCancelRef.current.cancelled = true;
          const token = { cancelled: false };
          hydrationCancelRef.current = token;
          void hydrateDesktopTracksMetadata(nextTracks, applyDesktopMetadataPatches, token);
        }
      } catch {
        showToast(t.toast.folderError, 'error');
      } finally {
        setIsScanning(false);
      }
      return;
    }
    filesInputRef.current?.click();
  }, [applyDesktopMetadataPatches, recordSnapshotsForTracks, showToast, t.toast]);

  const handleRemoveSavedFolder = useCallback(
    async (folderPath: string) => {
      if (!isElectronDesktop() || !window.epicDesktop) return;
      const res = await window.epicDesktop.removeFolder(folderPath);
      if (res) {
        setSavedFolders(res.folders || []);
        const nextTracks = (res.tracks || []).map(desktopRecordToTrack);
        setLibraryTracks(nextTracks);
        setQueueIds(nextTracks.filter((tr) => tr.available !== false).map((tr) => tr.id));
        showToast(t.toast.folderRemoved);
      }
    },
    [showToast, t.toast.folderRemoved]
  );

  const handleFolderInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsScanning(true);
    try {
      const tracks = await fileListToTracks(files);
      mergeLoadedTracks(tracks, true);
    } catch {
      showToast(t.toast.folderError, 'error');
    } finally {
      setIsScanning(false);
      e.target.value = '';
    }
  };

  const handleFilesInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsScanning(true);
    try {
      const tracks = await fileListToTracks(files);
      mergeLoadedTracks(tracks, false);
    } catch {
      showToast(t.toast.folderError, 'error');
    } finally {
      setIsScanning(false);
      e.target.value = '';
    }
  };

  const handleLoadSamples = useCallback(() => {
    const samples = generateSampleTracks();
    mergeLoadedTracks(samples, libraryTracks.length === 0);
    showToast(t.toast.samplesLoaded);
  }, [libraryTracks.length, mergeLoadedTracks, showToast, t.toast.samplesLoaded]);

  // Drag & Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    setIsScanning(true);
    try {
      const tracks = await dataTransferToTracks(e.dataTransfer.items, e.dataTransfer.files);
      mergeLoadedTracks(tracks, false);
    } catch {
      showToast(t.toast.folderError, 'error');
    } finally {
      setIsScanning(false);
    }
  };

  // EQ handlers
  const handleToggleEqEnabled = () => {
    setPrefs((prev) => ({ ...prev, eq: { ...prev.eq, enabled: !prev.eq.enabled } }));
  };

  const handleEqBandChange = (index: number, rawGain: number) => {
    setPrefs((prev) => {
      const nextGains = [...prev.eq.gains];
      nextGains[index] = clampGain(rawGain);
      return {
        ...prev,
        eq: {
          ...prev.eq,
          gains: nextGains,
          preset: detectMatchingPreset(nextGains),
        },
      };
    });
  };

  const handleSelectEqPreset = (preset: Exclude<EqPresetId, 'custom'>) => {
    setPrefs((prev) => ({
      ...prev,
      eq: {
        ...prev.eq,
        enabled: true,
        preset,
        gains: [...EQ_PRESETS[preset]],
      },
    }));
  };

  const handleResetEq = () => {
    setPrefs((prev) => ({
      ...prev,
      eq: {
        ...prev.eq,
        preset: 'flat',
        gains: [...EQ_PRESETS.flat],
      },
    }));
  };

  // Favorites toggle
  const handleToggleFavorite = useCallback(
    (trackKey: string) => {
      setFavoriteKeyList((prev) => {
        if (prev.includes(trackKey)) {
          showToast(t.toast.removedFavorite);
          return prev.filter((k) => k !== trackKey);
        }
        showToast(t.toast.addedFavorite);
        return [...prev, trackKey];
      });
    },
    [showToast, t.toast.addedFavorite, t.toast.removedFavorite]
  );

  // Manual lyrics save/clear
  const handleSaveLyrics = useCallback(
    (trackKey: string, text: string) => {
      setManualLyrics((prev) => ({ ...prev, [trackKey]: text }));
      showToast(t.toast.lyricsSaved);
    },
    [showToast, t.toast.lyricsSaved]
  );

  const handleClearLyrics = useCallback(
    (trackKey: string) => {
      setManualLyrics((prev) => {
        const next = { ...prev };
        delete next[trackKey];
        return next;
      });
      showToast(t.toast.lyricsCleared);
    },
    [showToast, t.toast.lyricsCleared]
  );

  // Playlist CRUD with cover support
  const handleCreatePlaylist = (
    name: string,
    cover: { coverPreset?: string; coverDataUrl?: string }
  ) => {
    const newPlaylist: Playlist = {
      id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      trackKeys: pendingTrackForNewPlaylist ? [pendingTrackForNewPlaylist.key] : [],
      coverPreset: cover.coverPreset,
      coverDataUrl: cover.coverDataUrl,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setPlaylists((prev) => [...prev, newPlaylist]);
    setPendingTrackForNewPlaylist(null);
    setModalState(null);
    showToast(t.toast.playlistCreated(name));
  };

  const handleUpdatePlaylist = (
    playlistId: string,
    newName: string,
    cover: { coverPreset?: string; coverDataUrl?: string }
  ) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId
          ? {
              ...p,
              name: newName,
              coverPreset: cover.coverPreset,
              coverDataUrl: cover.coverDataUrl,
              updatedAt: Date.now(),
            }
          : p
      )
    );
    setModalState(null);
    showToast(t.toast.playlistUpdated(newName));
  };

  const handleDeletePlaylist = (playlistId: string) => {
    const target = playlists.find((p) => p.id === playlistId);
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    setModalState(null);
    if (target) showToast(t.toast.playlistDeleted(target.name));
  };

  const handleAddTrackToPlaylist = (playlistId: string, track: Track) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    if (pl.trackKeys.includes(track.key)) {
      showToast(t.toast.alreadyInPlaylist(pl.name));
      return;
    }
    setPlaylists((prev) => addTrackToPlaylist(prev, playlistId, track.key));
    showToast(t.toast.addedToPlaylist(pl.name));
  };

  const handleRemoveTrackFromPlaylist = (playlistId: string, trackKey: string) => {
    setPlaylists((prev) => removeTrackFromPlaylist(prev, playlistId, trackKey));
    showToast(t.toast.removedFromPlaylist);
  };

  const handleRemoveFromQueue = (trackId: string) => {
    setQueueIds((prev) => prev.filter((id) => id !== trackId));
  };

  const viewTitle =
    activeView.kind === 'library'
      ? t.library
      : activeView.kind === 'favorites'
        ? t.favorites
        : activeView.kind === 'queue'
          ? t.queue
          : activePlaylist?.name ?? t.playlists;

  const activePlaylistPreset = activePlaylist
    ? getCoverPreset(activePlaylist.coverPreset)
    : undefined;

  return (
    <div
      className="relative h-screen w-full flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)] overflow-hidden"
      data-playing={isPlaying ? 'true' : 'false'}
      data-active-theme={prefs.theme}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Dynamic theme backdrop (respects Background Motion toggle) */}
      <ThemeBackground theme={prefs.theme} motionEnabled={prefs.motionEnabled} />

      {/* Hidden inputs */}
      <input
        ref={folderInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.lrc,.txt"
        onChange={handleFolderInputChange}
        className="hidden"
        webkitdirectory=""
      />
      <input
        ref={filesInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.lrc,.txt"
        onChange={handleFilesInputChange}
        className="hidden"
      />

      {/* Drag & drop overlay */}
      {isDragOver && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 border-2 border-dashed border-[var(--accent)] pointer-events-none"
        >
          <div className="px-6 py-4 rounded-2xl glass-elevated text-base font-semibold text-[var(--text-primary)]">
            {t.dropHint}
          </div>
        </div>
      )}

      {/* Main workspace */}
      <div className="relative z-10 flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block w-64 shrink-0 h-full">
          <Sidebar
            activeView={activeView}
            libraryCount={libraryTracks.length}
            favoritesCount={favoriteKeyList.length}
            queueCount={queueTracks.length}
            playlists={playlists}
            t={t}
            onSelectView={setActiveView}
            onCreatePlaylist={() => {
              setPendingTrackForNewPlaylist(null);
              setModalState({ mode: 'create' });
            }}
            onEditPlaylist={(pl) => setModalState({ mode: 'rename', playlist: pl })}
            onDeletePlaylist={(pl) => setModalState({ mode: 'delete', playlist: pl })}
          />
        </div>

        {/* Mobile Sidebar Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label={t.library}
          >
            <div className="fixed inset-0 bg-black/65" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl">
              <Sidebar
                activeView={activeView}
                libraryCount={libraryTracks.length}
                favoritesCount={favoriteKeyList.length}
                queueCount={queueTracks.length}
                playlists={playlists}
                t={t}
                onSelectView={(view) => {
                  setActiveView(view);
                  setMobileMenuOpen(false);
                }}
                onCreatePlaylist={() => {
                  setMobileMenuOpen(false);
                  setPendingTrackForNewPlaylist(null);
                  setModalState({ mode: 'create' });
                }}
                onEditPlaylist={(pl) => {
                  setMobileMenuOpen(false);
                  setModalState({ mode: 'rename', playlist: pl });
                }}
                onDeletePlaylist={(pl) => {
                  setMobileMenuOpen(false);
                  setModalState({ mode: 'delete', playlist: pl });
                }}
                onCloseMobile={() => setMobileMenuOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Center Main Stage */}
        <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {/* Top toolbar */}
          <header className="relative z-30 shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[var(--border-subtle)] glass-panel">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label={t.openMenu}
                className="lg:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
              >
                <IconMenu size={19} />
              </button>

              <div className="relative flex-1 max-w-md min-w-0">
                <IconSearch
                  size={15}
                  className="pointer-events-none text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3"
                />
                <input
                  type="search"
                  dir="auto"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                  className="w-full ps-9 pe-8 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t.clearSearch}
                    className="absolute top-1/2 -translate-y-1/2 end-2 p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <IconClose size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Grouped Theme Switcher + Motion/Blur toggles */}
              <ThemeSwitcherMenu
                theme={prefs.theme}
                motionEnabled={prefs.motionEnabled}
                blurEnabled={prefs.blurEnabled}
                t={t}
                onSelectTheme={(themeId: ThemeId) => setPrefs((p) => ({ ...p, theme: themeId }))}
                onToggleMotion={() => setPrefs((p) => ({ ...p, motionEnabled: !p.motionEnabled }))}
                onToggleBlur={() => setPrefs((p) => ({ ...p, blurEnabled: !p.blurEnabled }))}
              />

              {/* Language switcher */}
              <div
                className="flex items-center p-0.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                role="group"
                aria-label="Language"
              >
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, language: 'en' }))}
                  aria-pressed={prefs.language === 'en'}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    prefs.language === 'en'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, language: 'fa' }))}
                  aria-pressed={prefs.language === 'fa'}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    prefs.language === 'fa'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  فا
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 1280) {
                    setMobileEqOpen((v) => !v);
                  } else {
                    setEqOpen((v) => !v);
                  }
                }}
                aria-label={t.equalizer}
                className="xl:hidden inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer whitespace-nowrap"
              >
                <IconSliders size={15} className="text-[var(--accent)]" />
                <span className="hidden sm:inline">{t.equalizer}</span>
              </button>
            </div>
          </header>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
            {/* Compact Now Playing card (clicking opens full expanded view) */}
            {currentTrack && (
              <section
                aria-label={t.nowPlaying}
                className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
              >
                <button
                  type="button"
                  onClick={() => setNowPlayingOpen(true)}
                  aria-label={t.expandPlayer}
                  className="group flex items-center gap-4 min-w-0 flex-1 text-start cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <Artwork
                      seed={currentTrack.key}
                      coverUrl={currentTrack.coverUrl}
                      alt={currentTrack.title}
                      size="lg"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                    >
                      <IconExpand size={20} />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 text-start">
                    <div className="text-xs text-[var(--text-muted)] mb-1">{t.nowPlaying}</div>
                    <h2 className="font-display text-lg sm:text-xl font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                      <bdi>{currentTrack.title}</bdi>
                    </h2>
                    <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mt-1 truncate">
                      <bdi className="truncate">{currentTrack.artist}</bdi>
                      {currentTrack.album && (
                        <>
                          <span aria-hidden="true">·</span>
                          <bdi className="truncate opacity-85">{currentTrack.album}</bdi>
                        </>
                      )}
                    </div>
                  </div>
                </button>

                <div className="w-full sm:w-52 md:w-64 shrink-0">
                  <VisualizerCanvas isPlaying={isPlaying} height={52} barCount={32} label={t.visualizer} />
                </div>
              </section>
            )}

            {/* View header (with custom cover image banner on playlists) */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                {activeView.kind === 'playlist' && activePlaylist && (
                  <button
                    type="button"
                    onClick={() => setModalState({ mode: 'rename', playlist: activePlaylist })}
                    title={t.playlistCoverLabel}
                    className="group relative w-14 h-14 rounded-xl overflow-hidden border border-[var(--border-strong)] shrink-0 shadow-lg cursor-pointer"
                  >
                    {activePlaylist.coverDataUrl ? (
                      <img
                        src={activePlaylist.coverDataUrl}
                        alt={activePlaylist.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center"
                        style={{
                          background:
                            activePlaylistPreset?.gradient ||
                            'linear-gradient(135deg, #1e293b, #0f172a)',
                        }}
                      >
                        <IconPlaylist size={22} className="text-white/85" />
                      </div>
                    )}
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                    >
                      <IconEdit size={16} />
                    </span>
                  </button>
                )}

                {activeView.kind === 'favorites' && (
                  <div className="w-12 h-12 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--heart-active)] shrink-0">
                    <IconHeart size={22} />
                  </div>
                )}

                <div className="min-w-0">
                  <h1 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] truncate">
                    <bdi>{viewTitle}</bdi>
                  </h1>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                    {t.tracksCount(displayedTracks.length)}
                    {searchQuery.trim() ? ` · "${searchQuery.trim()}"` : ''}
                  </p>
                </div>
              </div>

              {libraryTracks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleSelectFolder}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold hover:bg-[var(--accent-hover)] transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap max-w-full"
                    style={{ boxShadow: '0 0 14px var(--accent-glow)' }}
                  >
                    <IconFolder size={15} className="shrink-0" />
                    <bdi dir="rtl">انتخاب پوشه</bdi>
                    <bdi dir="ltr" className="hidden sm:inline font-medium opacity-85">
                      (Select Folder)
                    </bdi>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleAddFiles()}
                    className="glass-card inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[var(--text-primary)] text-xs font-medium hover:bg-[var(--bg-hover)] transition-colors cursor-pointer whitespace-nowrap max-w-full"
                  >
                    <IconFilePlus size={15} className="shrink-0" />
                    <bdi dir="rtl">انتخاب فایل</bdi>
                    <bdi dir="ltr" className="hidden sm:inline text-[var(--text-secondary)]">
                      (Add Files)
                    </bdi>
                  </button>
                </div>
              )}
            </div>

            {/* Persisted desktop folder strip (shown inside Electron when folders are saved) */}
            {activeView.kind === 'library' && savedFolders.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  {t.savedFoldersLabel}:
                </span>
                {savedFolders.map((dir) => {
                  const base = dir.split(/[\\/]/).filter(Boolean).pop() || dir;
                  return (
                    <span
                      key={dir}
                      title={dir}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] max-w-[220px]"
                    >
                      <IconFolder size={12} className="text-[var(--accent)] shrink-0" />
                      <span className="truncate"><bdi>{base}</bdi></span>
                      <button
                        type="button"
                        onClick={() => void handleRemoveSavedFolder(dir)}
                        aria-label={`${t.removeFolder} "${base}"`}
                        className="p-0.5 rounded hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer shrink-0"
                      >
                        <IconClose size={11} />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Track list / Empty state */}
            <TrackList
              tracks={displayedTracks}
              totalTracksInView={viewTracks.length}
              missingCount={missingCount}
              activeView={activeView}
              currentTrackId={currentTrackId}
              favoriteKeys={favoriteKeys}
              isPlaying={isPlaying}
              searchQuery={searchQuery}
              playlists={playlists}
              isScanning={isScanning}
              t={t}
              onPlayTrack={(tr) => void handlePlayFromView(tr)}
              onToggleFavorite={handleToggleFavorite}
              onAddTrackToPlaylist={handleAddTrackToPlaylist}
              onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
              onRemoveTrackFromQueue={handleRemoveFromQueue}
              onCreatePlaylistWithTrack={(tr) => {
                setPendingTrackForNewPlaylist(tr);
                setModalState({ mode: 'create' });
              }}
              onSelectFolder={() => void handleSelectFolder()}
              onAddFiles={() => void handleAddFiles()}
              onLoadSamples={handleLoadSamples}
              onClearSearch={() => setSearchQuery('')}
            />
          </div>
        </main>

        {/* Desktop Equalizer Panel */}
        {eqOpen && (
          <div className="hidden xl:block w-80 shrink-0 h-full">
            <EqualizerPanel
              eq={prefs.eq}
              isPlaying={isPlaying}
              t={t}
              onToggleEnabled={handleToggleEqEnabled}
              onBandChange={handleEqBandChange}
              onSelectPreset={handleSelectEqPreset}
              onReset={handleResetEq}
            />
          </div>
        )}

        {/* Mobile / Tablet Equalizer Drawer */}
        {mobileEqOpen && (
          <div
            className="fixed inset-0 z-40 xl:hidden flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={t.equalizer}
          >
            <div className="fixed inset-0 bg-black/65" onClick={() => setMobileEqOpen(false)} />
            <div className="relative z-10 w-80 max-w-[90vw] h-full shadow-2xl">
              <EqualizerPanel
                eq={prefs.eq}
                isPlaying={isPlaying}
                t={t}
                onToggleEnabled={handleToggleEqEnabled}
                onBandChange={handleEqBandChange}
                onSelectPreset={handleSelectEqPreset}
                onReset={handleResetEq}
                onClose={() => setMobileEqOpen(false)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Persistent bottom player bar */}
      <PlayerBar
        track={currentTrack}
        isPlaying={isPlaying}
        isFavorite={currentTrack ? favoriteKeys.has(currentTrack.key) : false}
        currentTime={currentTime}
        duration={duration}
        volume={prefs.volume}
        muted={prefs.muted}
        shuffle={prefs.shuffle}
        repeat={prefs.repeat}
        eqOpen={eqOpen}
        eqEnabled={prefs.eq.enabled}
        queueOpen={activeView.kind === 'queue'}
        t={t}
        onExpandPlayer={() => setNowPlayingOpen(true)}
        onToggleFavorite={handleToggleFavorite}
        onTogglePlay={() => void handleTogglePlay()}
        onPrev={handlePrev}
        onNext={() => handleNext(false)}
        onSeek={handleSeek}
        onVolumeChange={(vol) =>
          setPrefs((prev) => ({
            ...prev,
            volume: clampVolume(vol),
            muted: vol === 0 ? true : false,
          }))
        }
        onToggleMute={() => setPrefs((prev) => ({ ...prev, muted: !prev.muted }))}
        onToggleShuffle={() => setPrefs((prev) => ({ ...prev, shuffle: !prev.shuffle }))}
        onCycleRepeat={() => setPrefs((prev) => ({ ...prev, repeat: cycleRepeatMode(prev.repeat) }))}
        onToggleEq={() => {
          if (window.innerWidth < 1280) {
            setMobileEqOpen((v) => !v);
          } else {
            setEqOpen((v) => !v);
          }
        }}
        onToggleQueue={() =>
          setActiveView((prev) => (prev.kind === 'queue' ? { kind: 'library' } : { kind: 'queue' }))
        }
      />

      {/* Expanded Now Playing full view with synced/manual lyrics */}
      <NowPlayingModal
        open={nowPlayingOpen}
        track={currentTrack}
        isPlaying={isPlaying}
        isFavorite={currentTrack ? favoriteKeys.has(currentTrack.key) : false}
        currentTime={currentTime}
        duration={duration}
        shuffle={prefs.shuffle}
        repeat={prefs.repeat}
        manualLyricText={currentTrack ? manualLyrics[currentTrack.key] : undefined}
        t={t}
        onClose={() => setNowPlayingOpen(false)}
        onTogglePlay={() => void handleTogglePlay()}
        onPrev={handlePrev}
        onNext={() => handleNext(false)}
        onSeek={handleSeek}
        onToggleFavorite={handleToggleFavorite}
        onToggleShuffle={() => setPrefs((prev) => ({ ...prev, shuffle: !prev.shuffle }))}
        onCycleRepeat={() => setPrefs((prev) => ({ ...prev, repeat: cycleRepeatMode(prev.repeat) }))}
        onSaveLyrics={handleSaveLyrics}
        onClearLyrics={handleClearLyrics}
      />

      {/* Playlist Create / Edit (with cover picker) / Delete Modal */}
      <PlaylistModal
        state={modalState}
        playlists={playlists}
        language={prefs.language}
        t={t}
        onClose={() => {
          setModalState(null);
          setPendingTrackForNewPlaylist(null);
        }}
        onCreate={handleCreatePlaylist}
        onUpdate={handleUpdatePlaylist}
        onDelete={handleDeletePlaylist}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-24 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-xs font-medium shadow-xl ${
            toast.tone === 'error'
              ? 'bg-[#2a1719] text-[#f5b4b4] border border-[var(--danger)]/40'
              : 'glass-elevated text-[var(--text-primary)]'
          }`}
        >
          {toast.message}
        </div>
      )}
      {/* Startup animated Splash Screen */}
      <SplashScreen
        visible={splashVisible}
        exiting={splashExiting}
        statusText={t[splashStatusKey]}
        subtitle={t.splashSubtitle}
        appName={t.appName}
        progress={splashProgress}
      />
    </div>
  );
}
