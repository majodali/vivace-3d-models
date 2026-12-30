// Draws boxes in space. It knows nothing of the language: only names, positions and
// which way is called left.

import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export interface Drawn { name: string; from: [number, number, number]; to: [number, number, number]; group: number }
export interface Shown { boxes: Drawn[]; /** Space that two parts both take up. */ wrong: Pick<Drawn, "from" | "to">[]; /** The side called right is at the greater x. */ rightIsGreater: boolean; sizes: [string, string, string] }
export type From = "corner" | "front" | "side" | "above";

const shades = [0xd9b98a, 0xc79a63, 0xe6cfa8, 0xb98a55, 0xcfae80, 0xdcc39a];

export class Space {
  chosen: string | undefined;
  onChoose: (name: string | undefined) => void = () => {};
  private readonly renderer: T.WebGLRenderer;
  private readonly scene = new T.Scene();
  private readonly camera = new T.PerspectiveCamera(28, 1, 1, 1e6);
  private readonly controls: OrbitControls;
  private readonly sun = new T.DirectionalLight(0xffffff, 2.3);
  private readonly things = new T.Group();
  private readonly canvas: HTMLCanvasElement;
  private shown: Shown | undefined;
  private bounds = new T.Box3(new T.Vector3(), new T.Vector3(1, 1, 1));
  private asked = false;
  private readonly dark = matchMedia("(prefers-color-scheme: dark)");

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.shadowMap.enabled = true;
    this.camera.up.set(0, 0, 1);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.addEventListener("change", () => this.draw());
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(new T.HemisphereLight(0xffffff, 0xb3aca0, 1.9), this.sun, this.sun.target, this.things);
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.dark.addEventListener("change", () => this.shown && this.show(this.shown));

    let down: [number, number] = [0, 0];
    canvas.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
    canvas.addEventListener("pointerup", (e) => {
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return; // it was a turn, not a click
      const r = canvas.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
      const hit = ray.intersectObjects(this.things.children.filter((c) => c.name));
      this.onChoose(hit[0]?.object.name);
    });
  }

  choose(name: string | undefined): void {
    this.chosen = name;
    if (this.shown) this.show(this.shown);
  }

  show(s: Shown): void {
    this.shown = s;
    for (const c of [...this.things.children]) {
      const { geometry, material } = c as T.Mesh<T.BufferGeometry, T.Material>;
      geometry?.dispose();
      (material as T.SpriteMaterial)?.map?.dispose();
      material?.dispose();
      c.removeFromParent();
    }
    this.bounds = new T.Box3();
    const ink = this.dark.matches ? 0xd5d9dc : 0x3a3f43;
    for (const b of s.boxes) {
      const [from, to] = [new T.Vector3(...b.from), new T.Vector3(...b.to)];
      this.bounds.union(new T.Box3(from, to));
      const long = to.clone().sub(from);
      if (Math.min(long.x, long.y, long.z) <= 0) continue; // its size is told as a problem
      const color = this.chosen === b.name ? 0x5b93e0 : shades[b.group % shades.length]!;
      const box = new T.Mesh(new T.BoxGeometry(long.x, long.y, long.z), new T.MeshStandardMaterial({ color, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      box.position.copy(from).add(to).multiplyScalar(0.5);
      box.name = b.name;
      box.castShadow = box.receiveShadow = true;
      const edges = new T.LineSegments(new T.EdgesGeometry(box.geometry), new T.LineBasicMaterial({ color: 0x4a3d2c }));
      edges.position.copy(box.position);
      this.things.add(box, edges);
    }
    for (const b of s.wrong) {
      // Drawn over everything, since it is mostly inside of what it is wrong with.
      const [from, to] = [new T.Vector3(...b.from), new T.Vector3(...b.to)];
      const box = new T.Mesh(new T.BoxGeometry(...to.clone().sub(from).toArray()), new T.MeshBasicMaterial({ color: 0xe0352b, transparent: true, opacity: 0.45, depthTest: false }));
      box.position.copy(from).add(to).multiplyScalar(0.5);
      box.renderOrder = 1;
      this.things.add(box);
    }
    this.floor(s, ink);
    this.resize();
  }

  /** The floor, the directions on it, and how big the whole is. */
  private floor(s: Shown, ink: number): void {
    const { min, max } = this.bounds;
    const middle = this.bounds.getCenter(new T.Vector3());
    const size = this.bounds.getSize(new T.Vector3());
    const r = size.length() / 2;
    const floor = new T.Mesh(new T.PlaneGeometry(r * 12, r * 12), new T.ShadowMaterial({ opacity: 0.2 }));
    floor.position.set(middle.x, middle.y, min.z - r * 0.0005);
    floor.receiveShadow = true;
    this.things.add(floor);

    const off = r * 0.16;
    const near = min.y + off; // where the model hides neither
    const words = [
      ["front", middle.x, min.y - off * 2.4], ["back", middle.x, max.y + off * 1.3],
      [s.rightIsGreater ? "left" : "right", min.x - off * 3.4, near], [s.rightIsGreater ? "right" : "left", max.x + off * 2.2, near],
    ] as const;
    for (const [text, x, y] of words) {
      const w = label(text, ink, 0.75);
      const word = new T.Mesh(new T.PlaneGeometry(r * 0.09 * w.wide, r * 0.09), new T.MeshBasicMaterial({ map: w.map, transparent: true, depthWrite: false }));
      word.position.set(x, y, min.z);
      this.things.add(word);
    }

    const line = (...ps: [number, number, number][]) =>
      this.things.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(ps.map((p) => new T.Vector3(...p))), new T.LineBasicMaterial({ color: ink })));
    const t = r * 0.025;
    const [fy, lx, rx] = [min.y - off, min.x - off, max.x + off * 0.6];
    line([min.x, fy, min.z], [max.x, fy, min.z], [min.x, fy - t, min.z], [min.x, fy + t, min.z], [max.x, fy - t, min.z], [max.x, fy + t, min.z]);
    line([lx, min.y, min.z], [lx, max.y, min.z], [lx - t, min.y, min.z], [lx + t, min.y, min.z], [lx - t, max.y, min.z], [lx + t, max.y, min.z]);
    line([rx, min.y, min.z], [rx, min.y, max.z], [rx - t, min.y, min.z], [rx + t, min.y, min.z], [rx - t, min.y, max.z], [rx + t, min.y, max.z]);
    const at: [number, number, number][] = [[middle.x, fy - off * 0.35, min.z], [lx - off * 0.7, middle.y, min.z], [rx + off * 0.9, min.y, middle.z]];
    s.sizes.forEach((text, i) => {
      const w = label(text, ink);
      const tag = new T.Sprite(new T.SpriteMaterial({ map: w.map, depthTest: false }));
      tag.scale.set(r * 0.075 * w.wide, r * 0.075, 1);
      tag.position.set(...at[i]!);
      this.things.add(tag);
    });

    this.sun.position.copy(middle).add(new T.Vector3(-0.6, -1, 1.5).multiplyScalar(r * 2));
    this.sun.target.position.copy(middle);
    Object.assign(this.sun.shadow.camera, { left: -r * 1.6, right: r * 1.6, top: r * 1.6, bottom: -r * 1.6, near: r * 0.1, far: r * 8 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.normalBias = r * 0.003;
  }

  /** Moves the camera so that all of it is seen. */
  look(from: From): void {
    const middle = this.bounds.getCenter(new T.Vector3());
    const r = this.bounds.getSize(new T.Vector3()).length() / 2;
    const way = { corner: [-0.55, -1, 0.5], front: [0, -1, 0.02], side: [1, -0.001, 0.02], above: [0, -0.001, 1] }[from] as [number, number, number];
    const narrow = Math.min(1, this.camera.aspect);
    this.camera.position.copy(new T.Vector3(...way).normalize().multiplyScalar((r * 1.2) / Math.sin((this.camera.fov * Math.PI) / 360) / narrow)).add(middle);
    this.camera.near = r / 50;
    this.camera.far = r * 60;
    this.controls.target.copy(middle);
    this.controls.update();
    this.resize();
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.draw();
  }

  private draw(): void {
    if (this.asked) return;
    this.asked = true;
    requestAnimationFrame(() => {
      this.asked = false;
      this.renderer.render(this.scene, this.camera);
    });
  }
}

/** Words as a picture, and how many times as wide as high it is. */
function label(text: string, ink: number, faint = 1): { map: T.CanvasTexture; wide: number } {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = "600 64px system-ui, sans-serif";
  g.font = font;
  c.width = Math.ceil(g.measureText(text).width) + 16;
  c.height = 88;
  g.font = font;
  g.fillStyle = `#${ink.toString(16).padStart(6, "0")}`;
  g.globalAlpha = faint;
  g.textBaseline = "middle";
  g.fillText(text, 8, 46);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, wide: c.width / c.height };
}
