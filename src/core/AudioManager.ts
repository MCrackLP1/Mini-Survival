import { Howl, Howler } from 'howler';

export interface SoundConfig {
  file: string;
  volume?: number;
  loop?: boolean;
  pitch?: number;
}

// Synthesizer types
type OscillatorType = 'sine' | 'square' | 'sawtooth' | 'triangle';

interface SynthProfile {
  type: 'tone' | 'noise' | 'sweep' | 'sequence';
  oscType?: OscillatorType; // For tone/sweep
  frequency?: number; // Start freq
  endFrequency?: number; // For sweep
  duration: number;
  attack?: number;
  decay?: number;
  sustain?: number;
  release?: number;
  volume?: number;
  noiseType?: 'white' | 'pink'; // For noise
  notes?: number[]; // For sequence (frequencies)
  noteDuration?: number; // For sequence
}

class SoundSynthesizer {
  private ctx: AudioContext;
  private masterGain: GainNode;

  constructor() {
    const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
    this.ctx = new AudioContextClass();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);
  }

  get context() {
    return this.ctx;
  }

  setVolume(vol: number) {
    this.masterGain.gain.setValueAtTime(vol, this.ctx.currentTime);
  }

  resume() {
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(profile: SynthProfile, pitchMod: number = 1) {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = profile.oscType || 'sine';
    osc.frequency.setValueAtTime((profile.frequency || 440) * pitchMod, t);
    
    osc.connect(gain);
    gain.connect(this.masterGain);

    const attack = profile.attack || 0.01;
    const decay = profile.decay || 0.1;
    const vol = profile.volume || 0.5;

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.01, t + attack + decay);

    osc.start(t);
    osc.stop(t + attack + decay);
  }

  playNoise(profile: SynthProfile, pitchMod: number = 1) {
    const t = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * profile.duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    // Filter for "low" noise (explosions) vs "high" noise (hi-hats)
    const filter = this.ctx.createBiquadFilter();
    if (profile.frequency) {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(profile.frequency * pitchMod, t);
        if (profile.endFrequency) {
             filter.frequency.exponentialRampToValueAtTime(profile.endFrequency, t + profile.duration);
        }
    } else {
        filter.type = 'allpass';
    }

    const gain = this.ctx.createGain();
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    const attack = profile.attack || 0.01;
    const decay = profile.decay || 0.1;
    const vol = profile.volume || 0.5;

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.01, t + attack + decay);

    noise.start(t);
  }

  playSweep(profile: SynthProfile, pitchMod: number = 1) {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = profile.oscType || 'sine';
    osc.frequency.setValueAtTime((profile.frequency || 440) * pitchMod, t);
    osc.frequency.exponentialRampToValueAtTime((profile.endFrequency || 100) * pitchMod, t + profile.duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    const vol = profile.volume || 0.5;
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.linearRampToValueAtTime(0.01, t + profile.duration);

    osc.start(t);
    osc.stop(t + profile.duration);
  }
  
  playSequence(profile: SynthProfile, pitchMod: number = 1) {
      if (!profile.notes) return;
      
      const noteDuration = profile.noteDuration || 0.1;
      let startTime = this.ctx.currentTime;
      
      profile.notes.forEach((freq, index) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          
          osc.type = profile.oscType || 'sine';
          osc.frequency.setValueAtTime(freq * pitchMod, startTime);
          
          osc.connect(gain);
          gain.connect(this.masterGain);
          
          const vol = profile.volume || 0.5;
          
          gain.gain.setValueAtTime(0, startTime);
          gain.gain.linearRampToValueAtTime(vol, startTime + 0.02);
          gain.gain.linearRampToValueAtTime(0.01, startTime + noteDuration);
          
          osc.start(startTime);
          osc.stop(startTime + noteDuration);
          
          startTime += noteDuration;
      });
  }
}

export class AudioManager {
  private static instance: AudioManager;
  private sounds: Map<string, Howl> = new Map(); // Keep for music/legacy
  private musicTracks: Map<string, Howl> = new Map();
  private currentMusic: Howl | null = null;
  private currentMusicKey: string | null = null;
  private masterVolume: number = 1.0;
  private sfxVolume: number = 1.0;
  private musicVolume: number = 0.7;
  private muted: boolean = false;
  private backgroundMusicIndex: number = 0;
  
  // Synthesizer
  private synth: SoundSynthesizer;
  private synthProfiles: Map<string, SynthProfile> = new Map();

  private constructor() {
    // Set global volume
    Howler.volume(this.masterVolume);
    
    // Init synth
    this.synth = new SoundSynthesizer();
    
    // Preload sounds
    this.preloadSounds();
    this.initSynthProfiles();
    
    // Resume context on interaction
    const resumeAudio = () => {
        this.synth.resume();
        window.removeEventListener('click', resumeAudio);
        window.removeEventListener('keydown', resumeAudio);
    };
    window.addEventListener('click', resumeAudio);
    window.addEventListener('keydown', resumeAudio);
  }
  
  static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }
  
  private initSynthProfiles() {
      // Weapons
      this.synthProfiles.set('pistol_shot', {
          type: 'tone', oscType: 'triangle', frequency: 600, duration: 0.15, attack: 0.01, decay: 0.1, volume: 0.3
      });
      this.synthProfiles.set('shotgun_blast', {
          type: 'noise', duration: 0.3, attack: 0.01, decay: 0.2, volume: 0.4, frequency: 800, endFrequency: 100
      });
      this.synthProfiles.set('laser_beam', {
          type: 'sweep', oscType: 'sawtooth', frequency: 800, endFrequency: 200, duration: 0.2, volume: 0.2
      });
      
      // Hits
      this.synthProfiles.set('enemy_hit', {
          type: 'tone', oscType: 'square', frequency: 150, duration: 0.1, attack: 0.01, decay: 0.05, volume: 0.3
      });
      this.synthProfiles.set('player_hit', {
          type: 'sweep', oscType: 'sawtooth', frequency: 200, endFrequency: 50, duration: 0.3, volume: 0.5
      });
      this.synthProfiles.set('critical_hit', {
          type: 'tone', oscType: 'square', frequency: 400, duration: 0.15, attack: 0.01, decay: 0.1, volume: 0.4
      });
      
      // Enemies
      this.synthProfiles.set('enemy_death', {
          type: 'noise', duration: 0.2, attack: 0.01, decay: 0.15, volume: 0.3, frequency: 400
      });
      this.synthProfiles.set('explosion', {
          type: 'noise', duration: 0.8, attack: 0.01, decay: 0.6, volume: 0.5, frequency: 200, endFrequency: 50
      });
      
      // Pickups
      this.synthProfiles.set('pickup_xp', {
          type: 'tone', oscType: 'sine', frequency: 880, duration: 0.1, attack: 0.01, decay: 0.1, volume: 0.2
      });
      this.synthProfiles.set('pickup_gold', {
          type: 'sequence', oscType: 'sine', notes: [1046, 1318], noteDuration: 0.08, duration: 0.2, volume: 0.25
      });
      
      // UI/Game Flow
      this.synthProfiles.set('level_up', {
          type: 'sequence', oscType: 'square', notes: [440, 554, 659, 880], noteDuration: 0.1, duration: 0.5, volume: 0.3
      });
      this.synthProfiles.set('button_click', {
          type: 'tone', oscType: 'triangle', frequency: 800, duration: 0.05, attack: 0.01, decay: 0.04, volume: 0.3
      });
      this.synthProfiles.set('upgrade_select', {
          type: 'tone', oscType: 'sine', frequency: 600, duration: 0.2, attack: 0.01, decay: 0.2, volume: 0.3
      });
      this.synthProfiles.set('wave_complete', {
          type: 'sequence', oscType: 'triangle', notes: [523, 659, 784, 1046], noteDuration: 0.15, duration: 0.8, volume: 0.4
      });
      this.synthProfiles.set('achievement_unlock', {
          type: 'sequence', oscType: 'sine', notes: [523, 659, 784, 1046, 1318], noteDuration: 0.1, duration: 0.6, volume: 0.4
      });
      
      // Abilities
      this.synthProfiles.set('dash', {
          type: 'noise', duration: 0.2, attack: 0.05, decay: 0.15, volume: 0.3, frequency: 1000, endFrequency: 100
      });
      this.synthProfiles.set('shield', {
          type: 'sweep', oscType: 'sine', frequency: 200, endFrequency: 600, duration: 0.4, volume: 0.3
      });
  }
  
  private preloadSounds() {
    // Only preload music tracks as real files
    const musicConfigs: Record<string, SoundConfig> = {
      'menu': { file: 'music/menuesounds/Mainmenuetheme.mp3', volume: 0.5, loop: true },
      'background1': { file: 'music/background/background1.mp3', volume: 0.4, loop: true },
      'background2': { file: 'music/background/background2.mp3', volume: 0.4, loop: true },
      'background3': { file: 'music/background/background3.mp3', volume: 0.4, loop: true },
      'background4': { file: 'music/background/background4.mp3', volume: 0.4, loop: true },
      'background5': { file: 'music/background/background5.mp3', volume: 0.4, loop: true },
      'background6': { file: 'music/background/background6.mp3', volume: 0.4, loop: true }
    };
    
    for (const [key, config] of Object.entries(musicConfigs)) {
      this.musicTracks.set(key, new Howl({
        src: [config.file],
        volume: config.volume || 1.0,
        loop: config.loop || false,
        onloaderror: () => {
          console.warn(`Music file missing: ${config.file}`);
        },
        onplayerror: () => {
          // Silently ignore playback errors
        }
      }));
    }
  }
  
  /**
   * Play a sound effect
   */
  playSound(soundName: string, options?: { volume?: number; pitch?: number }) {
    if (this.muted) return;
    
    // Try synth first
    const profile = this.synthProfiles.get(soundName);
    if (profile) {
        const volMod = options?.volume || 1.0;
        const pitchMod = options?.pitch || 1.0;
        
        // Adjust volume based on global SFX volume
        const originalVol = profile.volume;
        profile.volume = (originalVol || 0.5) * volMod * this.sfxVolume;
        
        try {
            if (profile.type === 'tone') {
                this.synth.playTone(profile, pitchMod);
            } else if (profile.type === 'noise') {
                this.synth.playNoise(profile, pitchMod);
            } else if (profile.type === 'sweep') {
                this.synth.playSweep(profile, pitchMod);
            } else if (profile.type === 'sequence') {
                this.synth.playSequence(profile, pitchMod);
            }
        } catch (e) {
            console.warn('Synth error:', e);
        } finally {
            // Restore original volume
            profile.volume = originalVol;
        }
        return;
    }
    
    // Fallback to legacy Howler sounds (if any exist)
    const sound = this.sounds.get(soundName);
    if (!sound) {
      // Only warn if not found in synth either
      // console.warn(`Sound not found: ${soundName}`);
      return;
    }
    
    const id = sound.play();
    
    if (options?.volume !== undefined) {
      sound.volume(options.volume * this.sfxVolume, id);
    } else {
      sound.volume(this.sfxVolume, id);
    }
    
    if (options?.pitch !== undefined) {
      sound.rate(options.pitch, id);
    }
  }
  
  /**
   * Play a music track
   */
  playMusic(trackName: string, fadeInTime: number = 1000) {
    const newTrack = this.musicTracks.get(trackName);
    if (!newTrack) {
      console.warn(`Music track not found: ${trackName}`);
      return;
    }
    
    // If same track is already playing, don't restart
    if (this.currentMusicKey === trackName && this.currentMusic?.playing()) {
      return;
    }
    
    // Fade out current music
    if (this.currentMusic && this.currentMusic.playing()) {
      this.currentMusic.fade(this.musicVolume, 0, fadeInTime);
      this.currentMusic.once('fade', () => {
        this.currentMusic?.stop();
      });
    }
    
    // Start new music
    this.currentMusic = newTrack;
    this.currentMusicKey = trackName;
    this.currentMusic.volume(0);
    this.currentMusic.play();
    this.currentMusic.fade(0, this.musicVolume, fadeInTime);
  }
  
  /**
   * Play menu music
   */
  playMenuMusic() {
    this.playMusic('menu', 1500);
  }
  
  /**
   * Play random background music for gameplay
   */
  playGameplayMusic() {
    // Select random background track (1-6)
    const trackIndex = Math.floor(Math.random() * 6) + 1;
    const trackName = `background${trackIndex}`;
    this.backgroundMusicIndex = trackIndex;
    this.playMusic(trackName, 2000);
  }
  
  /**
   * Switch to next background music track
   */
  playNextBackgroundMusic() {
    this.backgroundMusicIndex = (this.backgroundMusicIndex % 6) + 1;
    const trackName = `background${this.backgroundMusicIndex}`;
    this.playMusic(trackName, 2000);
  }
  
  /**
   * Stop current music
   */
  stopMusic(fadeOutTime: number = 1000) {
    if (this.currentMusic && this.currentMusic.playing()) {
      this.currentMusic.fade(this.musicVolume, 0, fadeOutTime);
      this.currentMusic.once('fade', () => {
        this.currentMusic?.stop();
        this.currentMusic = null;
      });
    }
  }
  
  /**
   * Set master volume
   */
  setMasterVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    Howler.volume(this.masterVolume);
    this.synth.setVolume(this.masterVolume);
  }
  
  /**
   * Set SFX volume
   */
  setSFXVolume(volume: number) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }
  
  /**
   * Set music volume
   */
  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.currentMusic) {
      this.currentMusic.volume(this.musicVolume);
    }
  }
  
  /**
   * Toggle mute
   */
  toggleMute() {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    this.synth.setVolume(this.muted ? 0 : this.masterVolume);
  }
  
  /**
   * Get mute status
   */
  isMuted(): boolean {
    return this.muted;
  }
  
  /**
   * Helper methods for common sounds
   */
  playHit() {
    this.playSound('enemy_hit', { volume: 0.4, pitch: 0.9 + Math.random() * 0.2 });
  }
  
  playPlayerHit() {
    this.playSound('player_hit');
  }
  
  playEnemyDeath() {
    this.playSound('enemy_death', { pitch: 0.8 + Math.random() * 0.4 });
  }
  
  playExplosion() {
    this.playSound('explosion');
  }
  
  playPickup(type: 'xp' | 'gold') {
    this.playSound(`pickup_${type}`);
  }
  
  playLevelUp() {
    this.playSound('level_up');
  }
  
  playButtonClick() {
    this.playSound('button_click');
  }
  
  /**
   * Update music based on game state
   */
  updateMusic(enemyCount: number, bossActive: boolean) {
    // During gameplay, keep playing background music
    // If no music is playing or menu music is still playing, start gameplay music
    if (!this.currentMusic?.playing() || this.currentMusicKey === 'menu') {
      this.playGameplayMusic();
    }
  }
}
