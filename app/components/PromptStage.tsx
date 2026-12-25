"use client";

import { useEffect, useMemo, useRef } from "react";
import type * as THREE from "three";

type StageMode = "website" | "portfolio" | "game" | "tic-tac-toe";

function chooseMode(prompt: string): StageMode {
  const value = prompt.toLowerCase();
  if (/tic[\s-]*ta[kc][\s-]*toe|noughts|crosses|\bxo\b/.test(value)) return "tic-tac-toe";
  if (/portfolio|personal site|resume|cv|my work/.test(value)) return "portfolio";
  if (/flappy|snake|pong|arcade|\bgame\b|gameplay/.test(value)) return "game";
  return "website";
}

const modeNames: Record<StageMode, string> = {
  website: "A web app, taking shape",
  portfolio: "A 3D portfolio, taking shape",
  game: "A browser game, taking shape",
  "tic-tac-toe": "Tic-tac-toe, taking shape",
};

export default function PromptStage({ prompt }: { prompt: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const setModeRef = useRef<(mode: StageMode) => void>(() => undefined);
  const currentMode = useMemo(() => chooseMode(prompt), [prompt]);
  const latestModeRef = useRef(currentMode);
  latestModeRef.current = currentMode;

  useEffect(() => {
    let disposed = false;
    let renderer: THREE.WebGLRenderer | undefined;
    let animationFrame = 0;
    let resizeObserver: ResizeObserver | undefined;
    let removeResizeListener: () => void = () => {};
    let disposeScene: () => void = () => {};
    let tweenHandles: Array<{ kill: () => void }> = [];
    let continuousTweens: Array<{ kill: () => void }> = [];

    void Promise.all([import("three"), import("three/addons/geometries/RoundedBoxGeometry.js"), import("gsap")]).then(([THREE, geometryAddons, gsapModule]) => {
      if (disposed || !mountRef.current) return;
      const mount = mountRef.current;
      const gsap = gsapModule.gsap;
      const scene = new THREE.Scene();
      disposeScene = () => {
        scene.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        });
      };
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
      camera.position.set(0, 0.05, 9.2);
      const stage = new THREE.Group();
      scene.add(stage);
      scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b9b9, 2.2));
      const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
      keyLight.position.set(-3, 5, 6);
      scene.add(keyLight);
      const fillLight = new THREE.PointLight(0xe3293e, 15, 12);
      fillLight.position.set(3, -1, 4);
      scene.add(fillLight);

      const mat = (color: number, roughness = 0.46, metalness = 0.04) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
      const white = mat(0xfafafa, 0.62);
      const blue = mat(0xc51f33, 0.35, 0.05);
      const sky = mat(0xe53245, 0.3, 0.12);
      const ink = mat(0x181818, 0.42);
      const lilac = mat(0xd9d9d9, 0.42);
      const coral = mat(0xa8a8a8, 0.4);
      const roundedBox = geometryAddons.RoundedBoxGeometry;
      const root = new THREE.Group();
      stage.add(root);

      const rounded = (parent: THREE.Group, width: number, height: number, depth: number, material: THREE.Material, x: number, y: number, z: number, radius = 0.075) => {
        const mesh = new THREE.Mesh(new roundedBox(width, height, depth, 4, Math.min(radius, depth * 0.48, width * 0.18)), material);
        mesh.position.set(x, y, z);
        parent.add(mesh);
        return mesh;
      };
      const line = (parent: THREE.Group, x: number, y: number, width: number, material: THREE.Material, z = 0.06, height = 0.045) => rounded(parent, width, height, 0.035, material, x, y, z, 0.02);

      // A floating browser shell gives every prompt a shared, recognizable 3D stage.
      const browser = new THREE.Group();
      root.add(browser);
      rounded(browser, 4.5, 2.72, 0.16, mat(0x292929, 0.32, 0.12), 0, 0.12, 0, 0.16);
      rounded(browser, 4.32, 2.54, 0.045, white, 0, 0.12, 0.1, 0.13);
      rounded(browser, 4.25, 0.3, 0.035, mat(0xf0f0f0), 0, 1.22, 0.14, 0.08);
      [0xc51f33, 0xc9c9c9, 0x282828].forEach((color, index) => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), mat(color));
        dot.position.set(-1.84 + index * 0.17, 1.22, 0.18);
        browser.add(dot);
      });
      rounded(browser, 1.6, 0.085, 0.035, mat(0xbdbdbd), -0.72, 1.22, 0.18, 0.04);

      const screens: Record<StageMode, THREE.Group> = {
        website: new THREE.Group(), portfolio: new THREE.Group(), game: new THREE.Group(), "tic-tac-toe": new THREE.Group(),
      };
      Object.values(screens).forEach((group) => { browser.add(group); group.visible = false; });

      // Website/dashboard preview: a soft sidebar, title, cards, and task rows.
      const web = screens.website;
      rounded(web, 0.64, 1.55, 0.04, mat(0xe8e8e8), -1.73, 0.38, 0.17, 0.06);
      rounded(web, 0.31, 0.31, 0.05, blue, -1.72, 0.88, 0.21, 0.1);
      for (let index = 0; index < 4; index += 1) line(web, -1.72, 0.45 - index * 0.26, 0.37 + (index % 2) * 0.12, mat(index === 0 ? 0x7cc7ed : 0xc6deec), 0.21, 0.055);
      line(web, -0.56, 0.9, 1.45, ink, 0.19, 0.12);
      line(web, -0.77, 0.68, 1.02, mat(0xa9c4d4), 0.19, 0.065);
      [blue, lilac, coral].forEach((color, index) => {
        const x = -1.02 + index * 0.92;
        rounded(web, 0.78, 0.55, 0.055, color, x, 0.08, 0.19, 0.07);
        rounded(web, 0.25, 0.25, 0.06, white, x - 0.2, 0.09, 0.23, 0.08);
        line(web, x + 0.12, 0.13, 0.24, ink, 0.24, 0.045);
      });
      for (let index = 0; index < 3; index += 1) {
        const y = -0.38 - index * 0.28;
        rounded(web, 2.62, 0.19, 0.035, mat(0xf0f0f0), 0.34, y, 0.17, 0.05);
        rounded(web, 0.12, 0.12, 0.04, index === 0 ? sky : mat(0xd6ebf6), -0.82, y, 0.21, 0.04);
        line(web, 0.07, y, 1.28 - index * 0.2, mat(0x91afc1), 0.21, 0.045);
      }

      // Portfolio preview: a floating editorial title and three depth-layered work cards.
      const portfolio = screens.portfolio;
      line(portfolio, -0.95, 0.9, 1.45, ink, 0.2, 0.12);
      line(portfolio, 1.22, 0.91, 0.64, mat(0xa9c4d4), 0.2, 0.055);
      [blue, lilac, coral].forEach((color, index) => {
        const card = new THREE.Group();
        card.position.set(-1.15 + index * 1.13, -0.11 + (index === 1 ? 0.06 : 0), 0.22 + (index === 1 ? 0.12 : 0));
        card.rotation.y = (index - 1) * -0.09;
        portfolio.add(card);
        rounded(card, 0.94, 1.3, 0.075, white, 0, 0, 0, 0.075);
        rounded(card, 0.8, 0.74, 0.035, color, 0, 0.2, 0.05, 0.06);
        rounded(card, 0.53, 0.055, 0.035, ink, -0.13, -0.31, 0.055, 0.025);
        rounded(card, 0.68, 0.04, 0.03, mat(0xa9c4d4), 0, -0.43, 0.055, 0.02);
      });

      // Tic-tac-toe preview: a real raised 3 x 3 board with X and O pieces.
      const tic = screens["tic-tac-toe"];
      rounded(tic, 1.72, 1.72, 0.11, mat(0xd9effc), 0, -0.02, 0.22, 0.12);
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          const x = (col - 1) * 0.52;
          const y = (1 - row) * 0.52 - 0.02;
          rounded(tic, 0.44, 0.44, 0.11, white, x, y, 0.3, 0.07);
          if (row === 0 && col === 0 || row === 1 && col === 2 || row === 2 && col === 1) {
            const mark = new THREE.Group();
            mark.position.set(x, y, 0.39);
            tic.add(mark);
            if ((row + col) % 2 === 0) {
              const a = rounded(mark, 0.055, 0.27, 0.045, sky, 0, 0, 0, 0.022);
              const b = rounded(mark, 0.055, 0.27, 0.045, sky, 0, 0, 0, 0.022);
              a.rotation.z = Math.PI / 4;
              b.rotation.z = -Math.PI / 4;
            } else {
              const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.035, 10, 24), mat(0x81c4e8, 0.32));
              mark.add(ring);
            }
          }
        }
      }

      // Game preview: a playfield, paddle, and ball arranged at different depths.
      const game = screens.game;
      rounded(game, 2.9, 1.67, 0.055, mat(0xf4f4f4), 0, 0, 0.18, 0.11);
      rounded(game, 2.62, 0.045, 0.045, blue, 0, -0.62, 0.24, 0.02);
      rounded(game, 0.6, 0.14, 0.07, sky, 0.6, -0.49, 0.31, 0.05);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 18), mat(0x191919, 0.28));
      ball.position.set(-0.62, -0.1, 0.33);
      game.add(ball);
      for (let index = 0; index < 5; index += 1) {
        rounded(game, 0.38, 0.14, 0.065, [blue, lilac, coral, blue, lilac][index], -0.76 + index * 0.39, 0.48, 0.28, 0.05);
      }
      continuousTweens.push(gsap.to(ball.position, { x: 0.48, y: 0.16, duration: 1.4, ease: "sine.inOut", repeat: -1, yoyo: true }));

      // Light 3D props outside the browser frame add depth without cluttering the page.
      const props = new THREE.Group();
      root.add(props);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), mat(0xc51f33, 0.22, 0.08));
      orb.position.set(-2.75, 0.58, -0.08);
      props.add(orb);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 16, 48), mat(0x222222, 0.25, 0.12));
      ring.position.set(2.65, -0.5, 0.12);
      ring.rotation.set(0.45, 0.3, -0.4);
      props.add(ring);
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(2.8, 48), new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.14, depthWrite: false }));
      shadow.scale.y = 0.19;
      shadow.position.set(0, -1.72, -0.6);
      root.add(shadow);
      rounded(root, 4.3, 0.13, 1.35, mat(0xc5c5c5, 0.28, 0.09), 0, -1.48, 0.1, 0.06);
      rounded(root, 1.22, 0.045, 0.24, mat(0x969696), 0, -1.57, 0.83, 0.02);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setClearColor(0xffffff, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      mount.appendChild(renderer.domElement);
      renderer.domElement.setAttribute("aria-hidden", "true");

      const resize = () => {
        if (!mount.clientWidth || !mount.clientHeight) return;
        camera.aspect = mount.clientWidth / mount.clientHeight;
        camera.updateProjectionMatrix();
        renderer?.setSize(mount.clientWidth, mount.clientHeight, false);
      };
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(mount);
      removeResizeListener = () => window.removeEventListener("resize", resize);
      window.addEventListener("resize", resize);
      resize();

      const modeOrder: StageMode[] = ["website", "portfolio", "game", "tic-tac-toe"];
      let activeMode: StageMode | null = null;
      setModeRef.current = (mode) => {
        if (mode === activeMode) return;
        activeMode = mode;
        const next = screens[mode];
        next.visible = true;
        next.scale.setScalar(0.88);
        tweenHandles.forEach((tween) => tween.kill());
        tweenHandles = [];
        tweenHandles.push(gsap.to(next.scale, { x: 1, y: 1, z: 1, duration: 0.62, ease: "back.out(1.45)" }));
        modeOrder.filter((item) => item !== mode).forEach((item) => {
          const outgoing = screens[item];
          if (!outgoing.visible) return;
          tweenHandles.push(gsap.to(outgoing.scale, { x: 0.82, y: 0.82, z: 0.82, duration: 0.26, ease: "power2.in", onComplete: () => { outgoing.visible = false; } }));
        });
        tweenHandles.push(gsap.to(root.rotation, { y: mode === "portfolio" ? -0.07 : mode === "game" ? 0.08 : 0, x: mode === "tic-tac-toe" ? 0.035 : 0, duration: 0.72, ease: "power3.out" }));
      };
      setModeRef.current(latestModeRef.current);

      const clock = new THREE.Clock();
      const render = () => {
        if (disposed || !renderer) return;
        const time = clock.getElapsedTime();
        props.position.y = Math.sin(time * 0.8) * 0.035;
        orb.position.y = 0.58 + Math.sin(time * 0.9) * 0.11;
        ring.rotation.z = -0.4 + Math.sin(time * 0.45) * 0.18;
        renderer.render(scene, camera);
        animationFrame = requestAnimationFrame(render);
      };
      render();
    }).catch(() => undefined);

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      removeResizeListener();
      tweenHandles.forEach((tween) => tween.kill());
      continuousTweens.forEach((tween) => tween.kill());
      disposeScene();
      renderer?.dispose();
      renderer?.domElement.remove();
      setModeRef.current = () => undefined;
    };
  }, []);

  useEffect(() => setModeRef.current(currentMode), [currentMode]);

  return <section className={`prompt-stage stage-${currentMode}`} aria-label="Animated 3D preview that responds to your prompt">
    <div className="stage-canvas" ref={mountRef}/>
    <div className="stage-badge"><span className="stage-live-dot"/><span>LIVE 3D PREVIEW</span></div>
    <div className="stage-caption"><strong>{modeNames[currentMode]}</strong><span>{prompt.trim() || "Type an idea to shape the preview"}</span></div>
  </section>;
}
