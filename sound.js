"use strict";
// Звуки й музика - усе синтезується кодом, файлів нема.
const Sound = (() => {
  let ac = null, master, musicBus, on = true, tune = null, step = 0, next = 0, timer = 0;
  try { on = localStorage.getItem("apples_sound") !== "0"; } catch (e) {}
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  function start() { // дозволено лише після дотику чи клавіші
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = on ? .95 : 0; master.connect(ac.destination);
      musicBus = ac.createGain(); musicBus.gain.value = .32; musicBus.connect(master);
      timer = setInterval(schedule, 60);
    }
    if (ac.state !== "running") ac.resume().catch(() => {});
  }
  function tone(f, t, len, type, vol, to, bus) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(bus || master); o.start(t); o.stop(t + len + .02);
  }
  let noiseBuf;
  function noise(t, len, vol, freq, bus) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = .8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f); f.connect(g); g.connect(bus || master); s.start(t); s.stop(t + len);
  }
  const FX = {
    catch: (t, n) => { tone(hz(76 + Math.min(12, n || 0)), t, .09, "square", .16); tone(hz(83 + Math.min(12, n || 0)), t + .06, .12, "square", .14); },
    gold: t => [79, 83, 86, 91].forEach((m, i) => tone(hz(m), t + i * .06, .16, "square", .15)),
    rot: t => { tone(180, t, .25, "sawtooth", .16, 70); },
    splat: t => { noise(t, .12, .3, 500); tone(150, t, .1, "triangle", .2, 60); },
    full: t => { tone(330, t, .07, "square", .1); tone(330, t + .1, .07, "square", .1); },
    pour: t => { for (let i = 0; i < 6; i++) { noise(t + i * .05, .06, .25, 700 + i * 90); tone(hz(60 + i * 2), t + i * .05, .07, "triangle", .2); } },
    jump: t => tone(260, t, .16, "square", .1, 560),
    swing: t => noise(t, .14, .22, 1400),
    hit: t => { noise(t, .12, .5, 900); tone(200, t, .12, "square", .22, 80); },
    throw: t => tone(420, t, .12, "triangle", .22, 760),
    ko: t => { tone(520, t, .3, "square", .15, 90); noise(t, .1, .3, 1200); },
    alarm: t => { [0, .16].forEach(d => { tone(hz(81), t + d, .07, "square", .13); tone(hz(76), t + d + .08, .07, "square", .13); }); },
    hurt: t => { tone(300, t, .28, "sawtooth", .22, 90); noise(t, .12, .3, 400); },
    heal: t => [67, 72, 76, 79].forEach((m, i) => tone(hz(m), t + i * .07, .16, "triangle", .28)),
    roar: t => { tone(120, t, .7, "sawtooth", .3, 48); tone(127, t, .7, "square", .14, 50); noise(t, .6, .3, 300); },
    warn: t => tone(hz(88), t, .1, "square", .12),
    slam: t => { tone(110, t, .4, "sine", .7, 32); noise(t, .3, .6, 200); },
    ui: t => tone(hz(79), t, .06, "square", .1),
    win: t => [67, 71, 74, 79, 74, 79, 83, 86].forEach((m, i) => { tone(hz(m), t + i * .12, .2, "square", .15); tone(hz(m - 12), t + i * .12, .2, "triangle", .2); }),
    lose: t => [67, 65, 62, 58, 55].forEach((m, i) => tone(hz(m), t + i * .2, .3, "square", .14, hz(m - 1)))
  };
  const _ = 0; // пауза
  const TUNES = {
    day: { bpm: 126, lead: "square", vol: .13,
      mel: [67,71,74,71,72,71,69,71, 67,69,71,67,64,_,62,_, 67,71,74,76,74,72,71,69, 71,69,67,66,67,_,_,_,
            76,_,74,72,71,72,74,_, 72,_,71,69,67,69,71,_, 69,71,72,69,71,72,74,71, 69,67,66,69,67,_,_,_],
      bass: [43,50,43,50,48,55,43,50, 43,50,43,50,48,55,50,57, 43,50,43,50,48,55,43,50, 50,57,50,57,43,50,43,_,
             48,55,48,55,43,50,43,50, 48,55,48,55,43,50,43,50, 50,57,50,57,43,50,43,50, 50,57,50,57,43,50,43,_] },
    fight: { bpm: 152, lead: "sawtooth", vol: .08,
      mel: [69,_,72,71,69,_,64,_, 69,71,72,74,72,71,69,_, 68,_,71,68,64,_,68,_, 69,_,76,_,74,72,71,68,
            69,_,72,71,69,_,64,_, 77,76,74,72,74,72,71,_, 76,74,72,71,72,71,69,68, 69,_,69,_,69,_,_,_],
      bass: [45,45,57,45,45,45,57,45, 45,45,57,45,45,45,57,45, 40,40,52,40,40,40,52,40, 45,45,57,45,40,40,52,40,
             45,45,57,45,45,45,57,45, 41,41,53,41,43,43,55,43, 40,40,52,40,40,40,52,40, 45,45,57,45,45,45,_,_] }
  };
  function schedule() {
    if (!tune || !ac || ac.state !== "running") return;
    const T = TUNES[tune], len = 30 / T.bpm;
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .16) {
      const i = step % T.mel.length, m = T.mel[i], b = T.bass[i];
      if (m) tone(hz(m), next, len * 1.5, T.lead, T.vol, 0, musicBus);
      if (b) tone(hz(b), next, len * .9, "triangle", .38, 0, musicBus);
      if (i % 2 === 1 || tune === "fight") noise(next, .03, .1, 6000, musicBus);
      if (i % 4 === 0 && tune === "fight") tone(130, next, .1, "sine", .5, 45, musicBus);
      next += len; step++;
    }
  }
  return {
    start,
    play(name, n) { if (ac && on && ac.state === "running") FX[name](ac.currentTime + .005, n); },
    music(name) { if (tune !== name) { tune = name; step = 0; next = 0; } },
    toggle() { on = !on; if (master) master.gain.value = on ? .95 : 0; try { localStorage.setItem("apples_sound", on ? "1" : "0"); } catch (e) {} },
    pause(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); },
    get on() { return on; }
  };
})();
