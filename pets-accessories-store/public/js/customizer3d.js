/**
 * Interactive 3D Customization Engine (Three.js, 30+ FPS)
 * Supports Leash, Bowl, and Box base 3D models with 360-degree drag rotation,
 * zoom, procedural color/pattern/sticker/engraved-text textures, and PNG snapshot export.
 */
class PetCustomizer3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.state = {
      shape: 'bowl',
      color: '#0EA5A4',
      pattern: 'solid',
      material: 'standard',
      stickers: ['paw'],
      text: 'Milo',
      font: 'Sans'
    };
    this.isDragging = false;
    this.prevMouse = { x: 0, y: 0 };
    this.rotY = 0.4;
    this.rotX = 0.25;
    this.zoom = 4.2;

    if (window.THREE) {
      this._initThree();
    } else {
      this._init2DFallback();
    }
  }

  _initThree() {
    const w = this.container.clientWidth || 560;
    const h = this.container.clientHeight || 400;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f172a);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(0, 1.3, this.zoom);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.75);
    const dir = new THREE.DirectionalLight(0xffffff, 0.95);
    dir.position.set(4, 6, 5);
    const rim = new THREE.DirectionalLight(0x5eead4, 0.4);
    rim.position.set(-4, 2, -4);
    this.scene.add(ambient, dir, rim);

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._bindControls(this.renderer.domElement);
    this.rebuildModel();

    const animate = () => {
      requestAnimationFrame(animate);
      if (!this.isDragging) this.rotY += 0.004;
      this.group.rotation.y = this.rotY;
      this.group.rotation.x = this.rotX;
      this.camera.position.z = this.zoom;
      this.renderer.render(this.scene, this.camera);
    };
    animate();

    window.addEventListener('resize', () => {
      if (!this.container.clientWidth) return;
      this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    });
  }

  _init2DFallback() {
    this.fallbackCanvas = document.createElement('canvas');
    this.fallbackCanvas.width = 560;
    this.fallbackCanvas.height = 400;
    this.fallbackCanvas.style.width = '100%';
    this.fallbackCanvas.style.height = '100%';
    this.container.innerHTML = '';
    this.container.appendChild(this.fallbackCanvas);
    this._renderFallback();
  }

  _bindControls(dom) {
    dom.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.prevMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', () => { this.isDragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.prevMouse.x;
      const dy = e.clientY - this.prevMouse.y;
      this.rotY += dx * 0.012;
      this.rotX = Math.max(-0.8, Math.min(0.9, this.rotX + dy * 0.01));
      this.prevMouse = { x: e.clientX, y: e.clientY };
    });
    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom = Math.max(2.5, Math.min(7, this.zoom + e.deltaY * 0.003));
    }, { passive: false });
  }

  _buildTextureCanvas() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Base color
    ctx.fillStyle = this.state.color || '#0EA5A4';
    ctx.fillRect(0, 0, c.width, c.height);

    // Pattern overlay
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    const pat = this.state.pattern;
    if (pat === 'polka') {
      for (let x = 20; x < 512; x += 48) for (let y = 20; y < 256; y += 48) {
        ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pat === 'stripes') {
      for (let x = 0; x < 512; x += 32) ctx.fillRect(x, 0, 14, 256);
    } else if (pat === 'checkered') {
      for (let x = 0; x < 512; x += 32) for (let y = 0; y < 256; y += 32) {
        if (((x + y) / 32) % 2 === 0) ctx.fillRect(x, y, 32, 32);
      }
    } else if (pat === 'zigzag') {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 6;
      for (let y = 30; y < 256; y += 50) {
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 32) ctx.lineTo(x, y + ((x / 32) % 2 === 0 ? -12 : 12));
        ctx.stroke();
      }
    } else if (pat !== 'solid') {
      const sym = { paws: '🐾', bones: '🦴', stars: '★', hearts: '♥', camo: '◆' }[pat] || '•';
      ctx.font = '24px sans-serif';
      for (let x = 24; x < 500; x += 64) for (let y = 36; y < 240; y += 58) ctx.fillText(sym, x, y);
    }

    // Stickers / Decals snapped to front zones
    const iconMap = {
      paw: '🐾', bone: '🦴', crown: '👑', heart: '❤️', star: '⭐',
      fish: '🐟', bolt: '⚡', flower: '🌼', gem: '💎', rocket: '🚀'
    };
    const stickers = this.state.stickers || [];
    ctx.font = '38px sans-serif';
    ctx.textAlign = 'center';
    stickers.slice(0, 4).forEach((sid, idx) => {
      const x = 90 + idx * 110;
      ctx.fillText(iconMap[sid] || '🐾', x, 74);
    });

    // Engraved Pet Name Text
    if (this.state.text) {
      const fontMap = {
        Sans: 'bold 46px "Segoe UI", sans-serif',
        Serif: 'bold 46px Georgia, serif',
        Playful: 'bold 44px "Comic Sans MS", cursive',
        Bold: '900 50px Impact, sans-serif'
      };
      ctx.font = fontMap[this.state.font] || fontMap.Sans;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(15,23,42,0.55)';
      ctx.lineWidth = 5;
      ctx.strokeText(this.state.text, 256, 175);
      ctx.fillText(this.state.text, 256, 175);
    }

    return c;
  }

  rebuildModel() {
    if (!window.THREE) return this._renderFallback();

    while (this.group.children.length) this.group.remove(this.group.children[0]);

    const tex = new THREE.CanvasTexture(this._buildTextureCanvas());
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;

    const metalness = this.state.material === 'metallic' ? 0.65 : this.state.material === 'ceramic' ? 0.2 : 0.05;
    const roughness = this.state.material === 'ceramic' ? 0.2 : this.state.material === 'leather' ? 0.65 : 0.45;
    const mat = new THREE.MeshStandardMaterial({ map: tex, metalness, roughness });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 });

    if (this.state.shape === 'bowl') {
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.85, 48, 1, true), mat);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.75, 48), trimMat);
      inner.position.y = 0.05;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 16, 48), trimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.42;
      this.group.add(outer, inner, rim);
    } else if (this.state.shape === 'box') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 1.45), mat);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.55), trimMat);
      lid.position.y = 0.72;
      this.group.add(base, lid);
    } else {
      // Leash loop + strap + metallic clasp
      const strap = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.16, 20, 64), mat);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.24, 0.12), mat);
      handle.position.y = -0.95;
      const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 20), trimMat);
      clasp.position.set(1.05, 0, 0);
      this.group.add(strap, handle, clasp);
    }
  }

  _renderFallback() {
    const ctx = this.fallbackCanvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 560, 400);
    const tex = this._buildTextureCanvas();
    ctx.drawImage(tex, 24, 72);
  }

  update(partial) {
    this.state = { ...this.state, ...partial };
    this.rebuildModel();
  }

  captureSnapshot() {
    if (this.renderer) {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    }
    return this.fallbackCanvas ? this.fallbackCanvas.toDataURL('image/png') : '';
  }
}

window.PetCustomizer3D = PetCustomizer3D;
