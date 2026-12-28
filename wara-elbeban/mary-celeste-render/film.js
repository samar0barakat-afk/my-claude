// usage: node film.js stills t1 t2 ...   |  node film.js full
const { chromium } = require('playwright-core');
const fs = require('fs'); const { spawn } = require('child_process');
(async () => {
  const mode = process.argv[2];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', m => console.log('page:', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8765/scene.html'); await p.evaluate(() => window.ready);
  const grab = async t => Buffer.from((await p.evaluate(t => window.renderAt(t), t)).split(',')[1], 'base64');
  if (mode === 'stills') {
    for (const t of process.argv.slice(3)) fs.writeFileSync(`s_${t}.jpg`, await grab(+t));
  } else {
    const FPS = 30, DUR = 59.1412, n = Math.ceil(DUR * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', 'v2_silent.mp4']);
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = await grab(i / FPS);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 150 === 0) console.log(i, '/', n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('done');
  }
  await b.close();
})();
