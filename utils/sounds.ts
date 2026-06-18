import { Howl } from 'howler';

export type SoundName = 
  | 'wolfHowl' 
  | 'morningChime' 
  | 'nightWind' 
  | 'killGong' 
  | 'click' 
  | 'dalmutiBGM' 
  | 'ekBGM' 
  | 'werewolfBGM'
  | 'cardDraw'
  | 'cardPlay'
  | 'explosion'
  | 'seeFuture'
  | 'nope'
  | 'revolution'
  | 'coin'
  | 'whip'
  | 'rankUp';

class SoundManager {
  private sounds: Record<string, Howl> = {};
  private stopTimeouts: Record<string, NodeJS.Timeout> = {};

  private soundConfigs: Record<string, { src: string[]; volume: number; loop?: boolean; html5?: boolean }> = {
    wolfHowl: {
      src: ['https://upload.wikimedia.org/wikipedia/commons/8/87/Wolf_howls.ogg'],
      volume: 0.8,
    },
    morningChime: {
      src: ['https://actions.google.com/sounds/v1/animals/june_songbirds.ogg'],
      volume: 0.6,
    },
    nightWind: {
      src: ['https://upload.wikimedia.org/wikipedia/commons/2/2d/Howling_wind.ogg'],
      volume: 0.3,
      loop: true,
      html5: true,
    },
    killGong: {
      src: ['https://upload.wikimedia.org/wikipedia/commons/e/eb/Gong.ogg'],
      volume: 0.5,
    },
    click: {
      src: ['https://actions.google.com/sounds/v1/cartoon/wood_plank_flicks.ogg'],
      volume: 0.3,
    },
    dalmutiBGM: {
      src: ['https://upload.wikimedia.org/wikipedia/commons/f/ff/Vivaldi_-_Four_Seasons_1_Spring_mvt_1_Allegro_-_John_Harrison_violin.oga'],
      volume: 0.15,
      loop: true,
      html5: true,
    },
    ekBGM: {
      src: ['https://upload.wikimedia.org/wikipedia/commons/2/2c/The_Entertainer_-_1902_-_By_Scott_Joplin.ogg'],
      volume: 0.15,
      loop: true,
      html5: true,
    },
    werewolfBGM: {
      src: ['https://upload.wikimedia.org/wikipedia/commons/2/2d/Howling_wind.ogg'],
      volume: 0.2,
      loop: true,
      html5: true,
    },
    cardDraw: {
      src: ['https://assets.mixkit.co/active_storage/sfx/2007/2007-preview.mp3'],
      volume: 0.4,
    },
    cardPlay: {
      src: ['https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3'],
      volume: 0.4,
    },
    explosion: {
      src: ['https://upload.wikimedia.org/wikipedia/commons/7/79/Explosion-LS100155.ogg'],
      volume: 0.6,
    },
    seeFuture: {
      src: ['https://actions.google.com/sounds/v1/science_fiction/alien_beam.ogg'],
      volume: 0.6,
    },
    nope: {
      src: ['https://actions.google.com/sounds/v1/cartoon/clown_horn.ogg'],
      volume: 0.6,
    },
    revolution: {
      src: ['https://actions.google.com/sounds/v1/alarms/bugle_tune.ogg'],
      volume: 0.6,
    },
    coin: {
      src: ['https://actions.google.com/sounds/v1/money/coins.ogg'],
      volume: 0.55,
    },
    whip: {
      src: ['https://actions.google.com/sounds/v1/cartoon/whip_crack.ogg'],
      volume: 0.5,
    },
    rankUp: {
      src: ['https://actions.google.com/sounds/v1/cartoon/concussive_hit_guitar_boing.ogg'],
      volume: 0.55,
    }
  };

  private getSound(soundName: string): Howl | null {
    if (typeof window === 'undefined') return null;

    if (!this.sounds[soundName] && this.soundConfigs[soundName]) {
      const config = this.soundConfigs[soundName];
      const isBGM = soundName.toLowerCase().includes('bgm');
      this.sounds[soundName] = new Howl({
        ...config,
        preload: !isBGM // Preload SFX to play instantly on user action, defer BGM
      });
    }
    return this.sounds[soundName] || null;
  }

  play(soundName: SoundName) {
    const sound = this.getSound(soundName);
    if (sound) {
      // Clear any pending stop timeouts for this sound
      if (this.stopTimeouts[soundName]) {
        clearTimeout(this.stopTimeouts[soundName]);
        delete this.stopTimeouts[soundName];
      }

      const config = this.soundConfigs[soundName];
      if (config?.loop) {
        if (!sound.playing()) {
          // Only load if not yet loaded (state 0 = unloaded)
          if ((sound as any)._state === 'unloaded') sound.load();
          sound.play();
        }
      } else {
        // For sound effects, play immediately without re-loading
        if ((sound as any)._state === 'unloaded') sound.load();
        sound.play();
      }

      // Autoplay policy fallback: if blocked, play once unlocked
      sound.once('playerror', () => {
        sound.once('unlock', () => {
          sound.play();
        });
      });
    }
  }

  stop(soundName: SoundName) {
    const sound = this.sounds[soundName];
    if (sound) {
      const config = this.soundConfigs[soundName];
      // If it's a looping background sound, delay stopping to allow seamless transition
      if (config?.loop) {
        if (this.stopTimeouts[soundName]) {
          clearTimeout(this.stopTimeouts[soundName]);
        }
        this.stopTimeouts[soundName] = setTimeout(() => {
          sound.stop();
          delete this.stopTimeouts[soundName];
        }, 1000); // 1-second transition buffer
      } else {
        sound.stop();
      }
    }
  }
}

export const sounds = new SoundManager();
