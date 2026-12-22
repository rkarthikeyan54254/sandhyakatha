// Shared by the static story pages and the React reader. Audio loads on demand.
const labels = {
  en: ['Listen to the story', 'Play', 'Pause', 'Playback position', 'Audio unavailable. Try again.'],
  hi: ['कहानी सुनें', 'चलाएँ', 'रोकें', 'कहानी में समय', 'आवाज़ नहीं आ रही है। फिर से कोशिश करें।'],
  ta: ['கதையைக் கேளுங்கள்', 'இயக்கு', 'இடைநிறுத்து', 'கதையில் நேரம்', 'ஒலியை இயக்க முடியவில்லை. மீண்டும் முயலுங்கள்.']
};
const time = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

class StoryAudio extends HTMLElement {
  connectedCallback() {
    if (this.audio) return;
    const lang = this.lang;
    if (!Object.hasOwn(labels, lang)) return;
    const [title, play, pause, seek, error] = labels[lang];
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host{display:block;margin:20px 0;color:var(--paper);font:16px/1.5 var(--ui);text-align:left}
        section{display:grid;grid-template-columns:52px 1fr;gap:8px 16px;align-items:center;padding:17px 20px 12px;
          background:linear-gradient(120deg,#35232a,#211c26);border:1px solid #e0937f55;border-radius:20px}
        button{display:grid;place-items:center;background:#ffb18e;color:#311b20;width:52px;height:52px;border:0;border-radius:50%;cursor:pointer}
        button:hover{background:#ffcfaa}
        button:focus-visible,input:focus-visible{outline:2px solid var(--paper);outline-offset:3px}
        small{display:block;color:var(--paper-dim);margin-top:2px}
        div{grid-column:1/-1;display:flex;align-items:center;gap:12px;color:var(--paper-dim);font-size:14px;font-variant-numeric:tabular-nums}
        input{flex:1;min-width:0;height:32px;margin:0;accent-color:#ffb18e;cursor:pointer}
        [role=status]:empty{display:none}
      </style>
      <section aria-label="${title}">
        <button type="button" aria-label="${play}">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path/></svg>
        </button>
        <strong>${title}<small lang="en">Charon · Google Chirp 3 HD</small></strong>
        <div><span>0:00</span><input type="range" min="0" value="0" step="0.1" aria-label="${seek}"><span></span></div>
        <div role="status"></div>
        <audio preload="none"></audio>
      </section>`;
    const audio = this.audio = root.querySelector('audio');
    const button = root.querySelector('button');
    const range = root.querySelector('input');
    const status = root.querySelector('[role=status]');
    const [elapsed, total] = root.querySelectorAll('span');
    const showTime = position => {
      range.value = position;
      elapsed.textContent = time(position);
      range.setAttribute('aria-valuetext', time(position));
    };
    const showDuration = duration => {
      range.max = duration;
      total.textContent = time(duration);
    };
    showDuration(Number(this.dataset.seconds));
    showTime(0);
    const update = () => {
      button.setAttribute('aria-label', audio.paused ? play : pause);
      root.querySelector('path').setAttribute('d', audio.paused ? 'M6 3L21 12 6 21Z' : 'M5 4h5v16H5zM14 4h5v16h-5z');
    };
    update();
    // Keep the storytelling pace on initial load and after a retry.
    audio.defaultPlaybackRate = 0.9;
    audio.playbackRate = audio.defaultPlaybackRate;
    audio.preservesPitch = true;
    audio.src = this.dataset.src;
    audio.onplay = audio.onpause = audio.onended = update;
    audio.ontimeupdate = () => showTime(audio.currentTime);
    audio.onloadedmetadata = () => showDuration(audio.duration);
    audio.onerror = () => { status.textContent = error; };
    range.oninput = () => {
      audio.currentTime = range.valueAsNumber;
      showTime(range.valueAsNumber);
    };
    button.onclick = async () => {
      if (!audio.paused) return audio.pause();
      status.textContent = '';
      if (audio.error) audio.load();
      try { await audio.play(); }
      catch (e) { if (e.name !== 'AbortError') status.textContent = error; }
    };
  }

  disconnectedCallback() {
    this.audio?.pause();
  }
}
customElements.define('story-audio', StoryAudio);
