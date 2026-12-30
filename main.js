import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// Cores tiradas da folha de referência
const C = { cabelo: 0xa92a0c, mecha: 0xc43a17, pele: 0xf8b89a, azul: 0x9aaedc,
  branco: 0xf6eee9, olho: 0x4a2c1c, preto: 0x1c100c, boca: 0xd9685c };

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 4, 16);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0xece3df);
document.body.prepend(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 3.4, 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6a60, 2.2));
const sol = new THREE.DirectionalLight(0xffffff, 1.2);
sol.position.set(3, 8, 6);
scene.add(sol);

const modelo = new THREE.Group();
modelo.name = 'Personagem';
scene.add(modelo);

const mats = {};
const mat = c => mats[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function add(geo, cor, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], pai = modelo) {
  const m = new THREE.Mesh(geo, mat(cor));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  pai.add(m);
  return m;
}
const bola = (r, cor, p, s, pai) => add(new THREE.SphereGeometry(r, 32, 24), cor, p, s, pai);

// Cilindro afinado entre dois pontos (braços, pernas, alças)
function membro(a, b, r1, r2, cor, pai = modelo) {
  const d = b.clone().sub(a);
  const m = add(new THREE.CylinderGeometry(r2, r1, d.length(), 20), cor, [0, 0, 0], [1, 1, 1], pai);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
function tubo(pontos, r, cor, pai = modelo) {
  const curva = new THREE.CatmullRomCurve3(pontos);
  add(new THREE.TubeGeometry(curva, 48, r, 8), cor, [0, 0, 0], [1, 1, 1], pai);
  bola(r, cor, pontos.at(-1).toArray(), [1, 1, 1], pai);
}
// Tronco: perfil girado [raio, altura]
function perfil(pts, cor) {
  add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40), cor, [0, 0, 0], [1, 1, 0.65]);
}

// Corpo e pijama
perfil([[0.6, 3.55], [0.47, 3.95], [0.5, 4.3]], C.pele);
perfil([[0.5, 4.05], [0.55, 4.45], [0.6, 4.65], [0.55, 4.85]], C.azul);
perfil([[0.55, 4.85], [0.6, 5.0], [0.3, 5.15], [0.17, 5.22]], C.pele);
perfil([[0.69, 3.1], [0.73, 3.35], [0.57, 3.7]], C.azul);
perfil([[0.52, 4.05], [0.52, 4.1]], C.branco);
membro(V(0, 5.1, 0), V(0, 5.55, 0), 0.18, 0.17, C.pele);

for (const s of [-1, 1]) {
  // Braços em T
  bola(0.19, C.pele, [s * 0.58, 4.98, 0]);
  membro(V(s * 0.58, 4.98, 0), V(s * 1.65, 4.98, 0), 0.17, 0.12, C.pele);
  membro(V(s * 1.65, 4.98, 0), V(s * 2.65, 4.98, 0), 0.12, 0.08, C.pele);
  bola(0.14, C.pele, [s * 2.8, 4.98, 0], [1.6, 0.45, 0.8]);
  membro(V(s * 0.33, 4.82, 0.33), V(s * 0.4, 5.08, 0.14), 0.025, 0.025, C.azul);
  // Pernas e barras do short
  membro(V(s * 0.34, 3.2, 0), V(s * 0.3, 1.8, 0), 0.33, 0.18, C.pele);
  membro(V(s * 0.3, 1.8, 0), V(s * 0.29, 0.25, 0), 0.19, 0.1, C.pele);
  bola(0.18, C.pele, [s * 0.3, 1.8, 0]);
  membro(V(s * 0.34, 3.3, 0), V(s * 0.33, 2.85, 0), 0.37, 0.31, C.azul);
  add(new THREE.TorusGeometry(0.31, 0.025, 8, 32), C.branco, [s * 0.33, 2.85, 0]).rotation.x = Math.PI / 2;
  // Pantufas de gato
  bola(0.3, C.branco, [s * 0.3, 0.18, 0.16], [1, 0.65, 1.35]);
  for (const o of [-1, 1]) {
    add(new THREE.ConeGeometry(0.08, 0.15, 12), C.branco, [s * 0.3 + o * 0.15, 0.37, 0.32]);
    bola(0.028, C.preto, [s * 0.3 + o * 0.09, 0.23, 0.55]);
  }
}

// Estampa de gatinhos
function gatinho(x, y, z) {
  bola(0.07, C.branco, [x, y, z], [1, 0.85, 0.35]);
  for (const o of [-1, 1]) add(new THREE.ConeGeometry(0.028, 0.06, 8), C.branco, [x + o * 0.04, y + 0.065, z]);
}
[[-0.27, 4.45, 0.34], [0.27, 4.45, 0.34], [0, 4.2, 0.34], [-0.33, 3.35, 0.45],
 [0.33, 3.35, 0.45], [-0.25, 3.0, 0.34], [0.42, 2.95, 0.29]].forEach(p => gatinho(...p));
// Laços
for (const y of [4.68, 3.65]) for (const o of [-1, 1]) {
  const z = y > 4 ? 0.41 : 0.4;
  tubo([V(0, y, z), V(o * 0.14, y + 0.07, z), V(o * 0.1, y - 0.02, z), V(0, y, z), V(o * 0.07, y - 0.22, z + 0.03)], 0.018, C.branco);
}

// Cabeça
const cabeca = new THREE.Group();
cabeca.position.set(0, 5.98, 0);
modelo.add(cabeca);
bola(0.56, C.pele, [0, 0, 0], [0.95, 1.05, 0.95], cabeca);
bola(0.04, C.pele, [0, -0.08, 0.54], [0.8, 1, 0.8], cabeca);

const rosto = {};
function novaFace(nome) {
  const g = new THREE.Group();
  g.name = 'Rosto_' + nome;
  cabeca.add(g);
  return rosto[nome] = g;
}
const neutra = novaFace('neutra'), rindo = novaFace('rindo'), brava = novaFace('emburrada');
const olhos = [];
for (const g of [neutra, brava]) for (const s of [-1, 1]) {
  const o = new THREE.Group();
  o.position.set(s * 0.2, 0.02, 0.5);
  g.add(o);
  olhos.push(o);
  bola(0.11, 0xffffff, [0, 0, 0], [1.1, 0.9, 0.3], o);
  bola(0.075, C.olho, [0, 0, 0.025], [1, 1.05, 0.3], o);
  bola(0.04, C.preto, [0, 0, 0.045], [1, 1, 0.3], o);
  bola(0.018, 0xffffff, [0.025, 0.03, 0.06], [1, 1, 0.3], o);
  tubo([V(-0.12, 0.05, 0.02), V(0, 0.105, 0.05), V(0.12, 0.05, 0.02)], 0.018, C.preto, o);
}
for (const s of [-1, 1]) {
  // olhos fechados do riso
  tubo([V(s * 0.3, 0, 0.47), V(s * 0.2, 0.07, 0.53), V(s * 0.1, 0, 0.52)], 0.02, C.preto, rindo);
  for (const [g, a, b] of [[neutra, 0.19, 0.21], [rindo, 0.22, 0.24], [brava, 0.25, 0.14]])
    tubo([V(s * 0.31, a, 0.47), V(s * 0.21, (a + b) / 2 + 0.03, 0.53), V(s * 0.09, b, 0.53)], 0.022, C.cabelo, g);
}
tubo([V(-0.11, -0.24, 0.5), V(0, -0.28, 0.53), V(0.11, -0.23, 0.5)], 0.022, C.boca, neutra);
bola(0.11, 0x8a2a22, [0, -0.26, 0.485], [1.2, 0.9, 0.35], rindo);
bola(0.06, C.boca, [0, -0.3, 0.515], [1.3, 0.5, 0.3], rindo);
tubo([V(-0.09, -0.29, 0.5), V(0, -0.25, 0.53), V(0.09, -0.29, 0.5)], 0.022, C.boca, brava);

// Cabelo: calota + mechas onduladas
add(new THREE.SphereGeometry(0.61, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.46), C.cabelo, [0, 0.02, -0.02], [1, 1.06, 1.02], cabeca).rotation.x = -0.5;
function mecha(pontos, r, cor, fase) {
  const curva = new THREE.CatmullRomCurve3(pontos);
  const ondas = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24, p = curva.getPoint(t);
    p.x += Math.sin(t * 22 + fase) * 0.09 * t;
    p.z += Math.cos(t * 22 + fase) * 0.06 * t;
    return p;
  });
  tubo(ondas, r, cor, cabeca);
}
for (let i = 0; i <= 18; i++) {
  const a = Math.PI * (0.5 + i / 18), x = Math.sin(a), z = Math.cos(a); // metade de trás
  mecha([V(x * 0.15, 0.62, z * 0.2), V(x * 0.62, 0.2, z * 0.58), V(x * 0.72, -0.8, z * 0.55 - 0.1),
    V(x * 0.85, -2.3 - (i % 3) * 0.15, z * 0.45 - 0.15)], 0.13, i % 3 ? C.cabelo : C.mecha, i);
}
for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
  mecha([V(s * 0.05, 0.6, 0.2 - k * 0.1), V(s * (0.42 + k * 0.07), 0.32, 0.42 - k * 0.14),
    V(s * (0.6 + k * 0.06), -0.45, 0.3 - k * 0.1), V(s * (0.6 + k * 0.1), -1.5 - k * 0.25, 0.38 - k * 0.1)],
    0.09, k === 1 ? C.mecha : C.cabelo, k * 2 + s);
}
for (const s of [-1, 1]) bola(0.035, 0xffffff, [s * 0.54, -0.12, 0.08], [1, 1, 1], cabeca);

function expressao(nome) {
  for (const k in rosto) rosto[k].visible = k === nome;
}
expressao('neutra');
document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => expressao(b.dataset.e));

document.getElementById('glb').onclick = () => {
  new GLTFExporter().parse(modelo, dados => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([dados]));
    a.download = 'personagem.glb';
    a.click();
  }, console.error, { binary: true });
};

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
renderer.setAnimationLoop(t => {
  const piscando = t % 3500 < 130;
  olhos.forEach(o => o.scale.y = piscando ? 0.1 : 1);
  controls.update();
  renderer.render(scene, camera);
});
