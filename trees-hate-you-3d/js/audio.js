// 纯 Web Audio API 程序化搞笑音效器（零外部音频资源依赖）
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.15, gain = 0.2, delay = 0 }) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise({ duration = 0.15, gain = 0.18, filterFreq = 800, delay = 0 }) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
  }

  jump() {
    this.playTone({ freq: 240, endFreq: 520, type: 'triangle', duration: 0.14, gain: 0.18 });
  }

  creak() {
    // 树嘎吱倒下声
    this.playTone({ freq: 180, endFreq: 95, type: 'sawtooth', duration: 0.24, gain: 0.14 });
    this.playTone({ freq: 260, endFreq: 130, type: 'square', duration: 0.14, gain: 0.08, delay: 0.06 });
  }

  thud() {
    // 大树重重砸地
    this.playTone({ freq: 115, endFreq: 35, type: 'sine', duration: 0.26, gain: 0.34 });
    this.playNoise({ duration: 0.18, gain: 0.22, filterFreq: 420 });
  }

  spring() {
    // 弹簧弹飞
    this.playTone({ freq: 180, endFreq: 880, type: 'sawtooth', duration: 0.32, gain: 0.2 });
    this.playTone({ freq: 340, endFreq: 1200, type: 'triangle', duration: 0.22, gain: 0.15, delay: 0.05 });
  }

  alert() {
    // 追击树发现玩家
    this.playTone({ freq: 520, endFreq: 780, type: 'square', duration: 0.11, gain: 0.14 });
    this.playTone({ freq: 780, endFreq: 1040, type: 'square', duration: 0.14, gain: 0.14, delay: 0.11 });
  }

  squash() {
    // 搞笑被砸扁/死亡失败音效
    this.playTone({ freq: 360, endFreq: 90, type: 'sawtooth', duration: 0.28, gain: 0.22 });
    this.playTone({ freq: 220, endFreq: 75, type: 'triangle', duration: 0.35, gain: 0.2, delay: 0.12 });
    this.playNoise({ duration: 0.14, gain: 0.2, filterFreq: 600 });
  }

  splash() {
    // 落水声
    this.playNoise({ duration: 0.32, gain: 0.25, filterFreq: 1400 });
    this.playTone({ freq: 320, endFreq: 120, type: 'sine', duration: 0.25, gain: 0.16 });
  }

  checkpoint() {
    this.playTone({ freq: 523, endFreq: 523, type: 'triangle', duration: 0.12, gain: 0.2 });
    this.playTone({ freq: 659, endFreq: 659, type: 'triangle', duration: 0.12, gain: 0.2, delay: 0.1 });
    this.playTone({ freq: 784, endFreq: 1046, type: 'triangle', duration: 0.22, gain: 0.22, delay: 0.2 });
  }

  win() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, endFreq: n * 1.02, type: 'triangle', duration: 0.22, gain: 0.22, delay: idx * 0.11 });
    });
  }
}

export const sfx = new SoundFX();
