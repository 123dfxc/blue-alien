(() => {
  const intro = document.getElementById("intro");
  const canvas = document.getElementById("space");
  const skipBtn = document.getElementById("skip-intro");
  const titleEl = document.getElementById("phase-title");
  const subEl = document.getElementById("phase-sub");
  const kickerEl = document.getElementById("phase-kicker");
  const telemetry = document.getElementById("telemetry");
  const rangeEl = document.getElementById("range");
  const fillEl = document.getElementById("approach-fill");

  const params = new URLSearchParams(location.search);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DURATION = 10800;
  const phases = [
    { t: 0, kicker: "INCOMING SIGNAL", title: "深空裡有一點藍", sub: "訊號從 Europop 的方向飄過來" },
    { t: 0.3, kicker: "VESSEL DETECTED", title: "那是一艘飛船", sub: "它從很遠的地方，慢慢靠近這顆藍星" },
    { t: 0.62, kicker: "APPROACH VECTOR", title: "夜色開始變大", sub: "引擎把星光拉長，船頭對準舞池" },
    { t: 0.86, kicker: "SIGNAL LOCKED", title: "航線鎖定", sub: "歡迎登機。我是 BLUE。" },
  ];

  let finished = false;
  let renderer;
  let raf = 0;
  let scene;
  let holdStart = 0;

  function revealSite() {
    if (finished) return;
    finished = true;
    const site = document.getElementById("site");
    document.body.classList.remove("booting");
    document.body.classList.add("ready");
    if (site) {
      site.inert = false;
      site.removeAttribute("aria-hidden");
    }
    window.setTimeout(() => {
      if (raf) cancelAnimationFrame(raf);
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
      intro.remove();
    }, 1300);
  }

  if (params.has("skip") || reduce) {
    revealSite();
    return;
  }

  if (!window.THREE) {
    document.body.classList.add("css-flight");
    window.setTimeout(revealSite, DURATION);
    skipBtn.addEventListener("click", revealSite);
    return;
  }

  const THREE = window.THREE;
  const startCam = new THREE.Vector3(42, 18, 300);
  const endCam = new THREE.Vector3(2.35, 1.25, -1.6);
  const startShip = new THREE.Vector3(9, 2.4, 214);
  const endShip = new THREE.Vector3(0.05, 0.02, -8.8);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030510);
  scene.fog = new THREE.FogExp2(0x030510, 0.0016);

  const fov = window.innerWidth < 720 ? 58 : 40;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 500);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);

  scene.add(new THREE.HemisphereLight(0xb7dcff, 0x07060f, 0.85));
  const key = new THREE.DirectionalLight(0xf4fbff, 2.6);
  key.position.set(12, 10, 30);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x4aa6ff, 3.2);
  rim.position.set(-8, -2, -30);
  scene.add(rim);

  const glowMap = makeGlowMap();

  function makeGlowMap() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const rad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rad.addColorStop(0, "rgba(255,255,255,1)");
    rad.addColorStop(0.25, "rgba(170,245,255,0.85)");
    rad.addColorStop(0.55, "rgba(40,140,255,0.28)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSprite(scale, color, opacity) {
    const mat = new THREE.SpriteMaterial({
      map: glowMap,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scale, scale, 1);
    return sprite;
  }

  const nebulaA = makeSprite(46, 0x2450ff, 0.28);
  nebulaA.position.set(-18, 8, -10);
  scene.add(nebulaA);
  const nebulaB = makeSprite(40, 0xff4ecd, 0.08);
  nebulaB.position.set(36, -12, -90);
  scene.add(nebulaB);

  const starCount = window.innerWidth < 720 ? 1100 : 2400;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    starPositions[i * 3] = (Math.random() - 0.5) * 520;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 280;
    starPositions[i * 3 + 2] = -70 - Math.random() * 320;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      map: glowMap,
      color: 0xeaf8ff,
      size: 1.15,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      fog: false,
    })
  );
  scene.add(stars);

  const planet = buildPlanet(THREE, makeSprite);
  planet.position.set(1.6, -4.8, -34);
  scene.add(planet);

  const ship = buildShip(THREE, makeSprite);
  scene.add(ship);

  const trail = [];
  for (let i = 0; i < 28; i += 1) {
    const sprite = makeSprite(0.55, 0x8af4ff, 0);
    scene.add(sprite);
    trail.push(sprite);
  }
  const history = [];
  const engineAnchor = new THREE.Vector3();

  let skipRush = false;
  let rushFrom = 0;
  let rushStart = 0;
  const t0 = performance.now();
  const frozen = params.get("still");

  skipBtn.addEventListener("click", () => {
    if (finished || skipRush) return;
    skipRush = true;
    rushFrom = currentProgress(performance.now());
    rushStart = performance.now();
  });

  function currentProgress(now) {
    if (frozen != null && frozen !== "") return Math.min(1, Math.max(0, Number(frozen)));
    if (skipRush) return rushFrom + (1 - rushFrom) * Math.min(1, (now - rushStart) / 680);
    return Math.min(1, (now - t0) / DURATION);
  }

  function approachCurve(t) {
    const clamped = Math.min(1, Math.max(0, t));
    if (clamped < 0.82) return Math.pow(clamped / 0.82, 1.45) * 0.9;
    const u = (clamped - 0.82) / 0.18;
    return 0.9 + (1 - Math.pow(1 - u, 2)) * 0.1;
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const p = currentProgress(now);
    const e = approachCurve(Number.isFinite(p) ? p : 0);
    const elapsed = (now - t0) / 1000;

    ship.position.lerpVectors(startShip, endShip, e);
    ship.position.x += Math.sin(elapsed * 0.65) * 0.12;
    ship.position.y += Math.sin(elapsed * 0.85) * 0.08;
    ship.rotation.z = 0.32 + Math.sin(elapsed * 0.7) * 0.045;
    ship.rotation.y = -0.48;
    ship.rotation.x = 0.16 + Math.sin(elapsed * 0.5) * 0.03;

    const pulse = 1 + Math.sin(elapsed * 22) * 0.12;
    ship.userData.flames.forEach((flame) => {
      const base = flame.userData.base;
      flame.scale.set(base * pulse, base * (0.75 + pulse * 0.25), 1);
    });

    camera.position.lerpVectors(startCam, endCam, e);
    camera.position.x += Math.sin(elapsed * 0.35) * 0.18;
    const look = ship.position.clone();
    look.z -= 8;
    look.y -= 0.2;
    camera.lookAt(look);

    planet.rotation.y = elapsed * 0.05;

    ship.getWorldPosition(engineAnchor);
    engineAnchor.z += 1.55;
    history.unshift(engineAnchor.clone());
    if (history.length > trail.length) history.pop();
    trail.forEach((sprite, index) => {
      const point = history[index];
      if (!point) return;
      sprite.position.copy(point);
      const fade = 1 - index / trail.length;
      sprite.material.opacity = fade * 0.45;
      const size = 0.25 + fade * 0.85;
      sprite.scale.set(size, size * 0.55, 1);
    });

    const phase = [...phases].reverse().find((item) => e >= item.t) || phases[0];
    if (titleEl.textContent !== phase.title) {
      kickerEl.textContent = phase.kicker;
      titleEl.textContent = phase.title;
      subEl.textContent = phase.sub;
    }
    const km = Math.round(96000 - e * 94840);
    rangeEl.textContent = `${String(km).padStart(6, "0")} KM`;
    telemetry.textContent = e > 0.86 ? "SYS // LOCKED" : "SYS // APPROACH";
    fillEl.style.width = `${Math.round(e * 100)}%`;

    renderer.render(scene, camera);

    if (frozen != null) return;
    if (p >= 1 && !holdStart) holdStart = now;
    if (holdStart && now - holdStart > 520) revealSite();
  }

  raf = requestAnimationFrame(tick);

  function buildPlanet(three, spriteFactory) {
    const group = new three.Group();
    const maps = planetTextures();
    const globe = new three.Mesh(
      new three.SphereGeometry(12.5, 64, 64),
      new three.MeshStandardMaterial({
        map: maps.color,
        emissive: 0x8fd8ff,
        emissiveMap: maps.lights,
        emissiveIntensity: 0.45,
        roughness: 0.82,
        metalness: 0.08,
      })
    );
    group.add(globe);

    const atmos = new three.Mesh(
      new three.SphereGeometry(13.4, 48, 48),
      new three.ShaderMaterial({
        transparent: true,
        side: three.BackSide,
        blending: three.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          void main() {
            float fres = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.2);
            gl_FragColor = vec4(0.35, 0.78, 1.0, clamp(fres, 0.0, 1.0));
          }
        `,
      })
    );
    group.add(atmos);

    const halo = spriteFactory(34, 0x3d8cff, 0.32);
    group.add(halo);

    return group;
  }

  function planetTextures() {
    const size = 1024;
    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = colorCanvas.height = size;
    const g = colorCanvas.getContext("2d");
    const sky = g.createLinearGradient(0, 0, 0, size);
    sky.addColorStop(0, "#0b1d55");
    sky.addColorStop(0.48, "#1a62e6");
    sky.addColorStop(1, "#071433");
    g.fillStyle = sky;
    g.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 3) {
      const band = 0.5 + 0.5 * Math.sin(y / 34);
      g.fillStyle = `rgba(214, 246, 255, ${0.012 + band * 0.045})`;
      g.fillRect(0, y, size, 3);
    }
    const rand = mulberry32(65);
    for (let i = 0; i < 16; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 90 + rand() * 200;
      const blob = g.createRadialGradient(x, y, 8, x, y, r);
      blob.addColorStop(0, i % 2 ? "rgba(230,250,255,0.18)" : "rgba(3, 18, 60, 0.28)");
      blob.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = blob;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    const color = new THREE.CanvasTexture(colorCanvas);
    color.colorSpace = THREE.SRGBColorSpace;

    const lightCanvas = document.createElement("canvas");
    lightCanvas.width = lightCanvas.height = size;
    const eg = lightCanvas.getContext("2d");
    eg.fillStyle = "#000";
    eg.fillRect(0, 0, size, size);
    for (let i = 0; i < 10; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const radius = 10 + rand() * 16;
      const glow = eg.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, "rgba(210, 250, 255, 0.85)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      eg.fillStyle = glow;
      eg.beginPath();
      eg.arc(x, y, radius, 0, Math.PI * 2);
      eg.fill();
    }
    const lights = new THREE.CanvasTexture(lightCanvas);
    lights.colorSpace = THREE.SRGBColorSpace;
    return { color, lights };
  }

  function mulberry32(seed) {
    let a = seed;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildShip(three, spriteFactory) {
    const group = new three.Group();
    const hullMat = new three.MeshStandardMaterial({
      color: 0x1c4f96,
      metalness: 0.8,
      roughness: 0.28,
      emissive: 0x0a2458,
      emissiveIntensity: 0.75,
    });
    const darkMat = new three.MeshStandardMaterial({
      color: 0x08111d,
      metalness: 0.66,
      roughness: 0.4,
      emissive: 0x061428,
      emissiveIntensity: 0.45,
    });
    const trimMat = new three.MeshStandardMaterial({
      color: 0xe7fdff,
      emissive: 0x5cf6ff,
      emissiveIntensity: 2.1,
      metalness: 0.15,
      roughness: 0.22,
    });
    const glassMat = new three.MeshStandardMaterial({
      color: 0xe7fbff,
      emissive: 0x3aa6ff,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.88,
      roughness: 0.04,
      metalness: 0.05,
    });

    const body = new three.Mesh(new three.SphereGeometry(0.58, 36, 28), hullMat);
    body.scale.set(0.78, 0.58, 2.05);
    group.add(body);

    const nose = new three.Mesh(new three.ConeGeometry(0.4, 1.2, 28), hullMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = -1.62;
    group.add(nose);

    const cockpit = new three.Mesh(new three.SphereGeometry(0.3, 28, 18), glassMat);
    cockpit.scale.set(0.62, 0.46, 1.25);
    cockpit.position.set(0, 0.34, -0.42);
    group.add(cockpit);

    const stripe = new three.Mesh(new three.BoxGeometry(0.035, 0.02, 2.3), trimMat);
    stripe.position.set(0, 0.38, -0.15);
    group.add(stripe);

    [-1, 1].forEach((side) => {
      const wing = new three.Mesh(new three.BoxGeometry(1.7, 0.04, 0.62), hullMat);
      wing.position.set(side * 1.05, 0.02, 0.05);
      wing.rotation.z = side * -0.08;
      group.add(wing);

      const edge = new three.Mesh(new three.BoxGeometry(1.45, 0.018, 0.03), trimMat);
      edge.position.set(side * 1.08, 0.055, 0.28);
      edge.rotation.z = wing.rotation.z;
      group.add(edge);

      const nacelle = new three.Mesh(new three.CylinderGeometry(0.18, 0.2, 0.78, 20), darkMat);
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(side * 0.36, -0.06, 1.05);
      group.add(nacelle);

      const nozzle = new three.Mesh(new three.TorusGeometry(0.16, 0.028, 10, 24), trimMat);
      nozzle.position.set(side * 0.36, -0.06, 1.4);
      group.add(nozzle);
    });

    const fin = new three.Mesh(new three.BoxGeometry(0.03, 0.38, 0.32), hullMat);
    fin.position.set(0, 0.48, 0.72);
    group.add(fin);

    const engineLight = new three.PointLight(0x8eefff, 18, 9, 2);
    engineLight.position.set(0, 0, 1.9);
    group.add(engineLight);

    const flames = [-0.36, 0.36].map((x) => {
      const flame = spriteFactory(1.15, 0xf4fdff, 1);
      flame.position.set(x, -0.06, 1.85);
      flame.userData.base = 1.15;
      group.add(flame);
      return flame;
    });
    group.userData.flames = flames;
    group.scale.setScalar(1.2);
    return group;
  }
})();
