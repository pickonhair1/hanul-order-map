import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

const container = document.getElementById("threeContainer");

const boothNumber = document.getElementById("boothNumber");
const boothName = document.getElementById("boothName");
const boothType = document.getElementById("boothType");
const boothDesc = document.getElementById("boothDesc");
const menuPreviewList = document.getElementById("menuPreviewList");

const orderLink = document.getElementById("orderLink");
const adminLink = document.getElementById("adminLink");
const sideOrderLink = document.getElementById("sideOrderLink");
const sideAdminLink = document.getElementById("sideAdminLink");

let booths = [];
let selectedBoothId = "ai";

const boothGroups = {};
const clickableObjects = [];
const clock = new THREE.Clock();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf5f6fb);
scene.fog = new THREE.Fog(0xf5f6fb, 18, 36);

const camera = new THREE.PerspectiveCamera(
  42,
  container.clientWidth / container.clientHeight,
  0.1,
  1000
);

// 무대를 바라보는 구도
camera.position.set(0, 9.5, 13.8);
camera.lookAt(0, 0, 1.8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(container.clientWidth, container.clientHeight);
labelRenderer.domElement.style.position = "absolute";
labelRenderer.domElement.style.top = "0";
labelRenderer.domElement.style.left = "0";
labelRenderer.domElement.style.pointerEvents = "none";
container.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 1.8);
controls.minDistance = 8;
controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI / 2.25;

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const boothColors = {
  ai: 0x7c3aed,
  council: 0x2563eb,
  mecha: 0x10b981,
  electric: 0xf97316,
  machine: 0x64748b,
  bio: 0xef4444
};

function formatPrice(price) {
  return Number(price).toLocaleString("ko-KR") + "원";
}

function makeMaterial(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.55,
    metalness: options.metalness ?? 0.05,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0
  });
}

function createLabel(text, className = "three-label") {
  const div = document.createElement("div");
  div.className = className;
  div.textContent = text;
  return new CSS2DObject(div);
}

function box(width, height, depth, color, x, y, z, options = {}) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const material = makeMaterial(color, options);
  const mesh = new THREE.Mesh(geometry, material);

  mesh.position.set(x, y + height / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}

function cylinder(radiusTop, radiusBottom, height, color, x, y, z, segments = 24, options = {}) {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
  const material = makeMaterial(color, options);
  const mesh = new THREE.Mesh(geometry, material);

  mesh.position.set(x, y + height / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}

function plane(width, depth, color, x, y, z, options = {}) {
  const geometry = new THREE.PlaneGeometry(width, depth);
  const material = makeMaterial(color, options);
  material.side = THREE.DoubleSide;

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;

  return mesh;
}

function createGround() {
  // 전체 바닥
  scene.add(plane(22, 18, 0xe5e7eb, 0, 0, 0));

  // 세로로 긴 운동장: 총학 쪽에서 무대 쪽으로 뻗는 구도
  scene.add(plane(6.3, 11.2, 0x86efac, 0, 0.03, 0.9));

  // 세로형 트랙
  const track = new THREE.Mesh(
    new THREE.RingGeometry(4.25, 5.25, 128),
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.82,
      side: THREE.DoubleSide
    })
  );
  track.rotation.x = -Math.PI / 2;
  track.scale.set(0.92, 1.62, 1);
  track.position.set(0, 0.045, 0.9);
  scene.add(track);

  // 중앙선
  scene.add(plane(0.05, 11.0, 0xffffff, 0, 0.07, 0.9));

  // 중앙 원
  const centerCircle = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 0.74, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide
    })
  );
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(0, 0.08, 0.9);
  scene.add(centerCircle);

  // 상단 진입 보행로: 총학 앞쪽
  scene.add(plane(7.5, 1.1, 0xd1d5db, 0, 0.06, -5.05));

  // 하단 보행로: 무대 앞쪽
  scene.add(plane(18, 1.1, 0xd1d5db, 0, 0.06, 6.45));

  // 좌우 보행로
  scene.add(plane(1.15, 14.2, 0xd1d5db, -6.9, 0.06, 0.6));
  scene.add(plane(1.15, 14.2, 0xd1d5db, 6.9, 0.06, 0.6));

  // 트랙 내부 보행 동선
  scene.add(plane(1.1, 10.5, 0xe5e7eb, -4.9, 0.055, 0.9));
  scene.add(plane(1.1, 10.5, 0xe5e7eb, 4.9, 0.055, 0.9));
}

function createStage() {
  const group = new THREE.Group();
  group.position.set(0, 0, 6.1);

  const base = box(6.2, 0.45, 1.8, 0x111827, 0, 0, 0);
  const backScreen = box(5.0, 1.9, 0.2, 0x312e81, 0, 0.45, -0.72, {
    emissive: 0x312e81,
    emissiveIntensity: 0.25
  });

  const roof = box(6.4, 0.18, 1.95, 0x1f2937, 0, 2.2, 0);
  const leftTower = box(0.35, 2.3, 0.35, 0x111827, -3.0, 0, -0.15);
  const rightTower = box(0.35, 2.3, 0.35, 0x111827, 3.0, 0, -0.15);

  const leftSpeaker = box(0.5, 1.1, 0.45, 0x020617, -3.4, 0, 0.3);
  const rightSpeaker = box(0.5, 1.1, 0.45, 0x020617, 3.4, 0, 0.3);

  group.add(base, backScreen, roof, leftTower, rightTower, leftSpeaker, rightSpeaker);

  const stageLabel = createLabel("MAIN STAGE", "stage-label");
  stageLabel.position.set(0, 2.25, -0.8);
  group.add(stageLabel);

  for (let i = -3; i <= 3; i++) {
    const lightBox = box(0.18, 0.18, 0.18, 0xfacc15, i * 0.75, 1.9, -0.9, {
      emissive: 0xfacc15,
      emissiveIntensity: 0.8
    });
    group.add(lightBox);
  }

  const beamMat1 = makeMaterial(0x8b5cf6, {
    transparent: true,
    opacity: 0.18,
    emissive: 0x8b5cf6,
    emissiveIntensity: 0.4
  });

  const beamMat2 = makeMaterial(0x38bdf8, {
    transparent: true,
    opacity: 0.16,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.4
  });

  const beamGeo = new THREE.ConeGeometry(0.45, 3.8, 32, 1, true);

  const beam1 = new THREE.Mesh(beamGeo, beamMat1);
  beam1.position.set(-1.8, 1.2, -0.3);
  beam1.rotation.x = Math.PI / 2.6;
  beam1.rotation.z = -0.45;

  const beam2 = new THREE.Mesh(beamGeo, beamMat2);
  beam2.position.set(1.8, 1.2, -0.3);
  beam2.rotation.x = Math.PI / 2.6;
  beam2.rotation.z = 0.45;

  group.add(beam1, beam2);
  scene.add(group);

  // 무대 앞 관객
  const crowdPositions = [
    [-2.4, 5.0], [-2.0, 5.25], [-1.6, 4.9], [-1.2, 5.2],
    [-0.8, 4.95], [-0.4, 5.25], [0, 4.95], [0.4, 5.25],
    [0.8, 4.95], [1.2, 5.2], [1.6, 4.9], [2.0, 5.25], [2.4, 5.0]
  ];

  crowdPositions.forEach(([x, z], index) => {
    createPerson(x, z, index);
  });
}

function createBuildings() {
  // 상단 메인 건물: 총학 뒤쪽 학교 건물 느낌
  const mainCenter = box(4.8, 1.6, 1.0, 0xcbd5e1, 0, 0, -6.7);
  const mainLeft = box(2.2, 1.4, 0.95, 0xd8dee9, -3.8, 0, -6.75);
  const mainRight = box(2.2, 1.4, 0.95, 0xd8dee9, 3.8, 0, -6.75);

  scene.add(mainCenter, mainLeft, mainRight);

  // 상단 계단
  scene.add(box(2.2, 0.18, 0.45, 0x94a3b8, 0, 0, -5.85));
  scene.add(box(1.6, 0.12, 0.35, 0xb6c2cf, 0, 0.18, -5.55));

  // 메인 건물 창문
  for (let i = -3; i <= 3; i++) {
    scene.add(box(0.3, 0.2, 0.04, 0xffffff, i * 0.55, 0.75, -6.18));
  }

  for (let i = -1; i <= 1; i++) {
    scene.add(box(0.28, 0.18, 0.04, 0xffffff, -3.8 + i * 0.45, 0.65, -6.25));
    scene.add(box(0.28, 0.18, 0.04, 0xffffff, 3.8 + i * 0.45, 0.65, -6.25));
  }

  // 좌측 라인 건물
  scene.add(box(1.8, 1.2, 0.9, 0xcfd8e3, -8.2, 0, -3.6));
  scene.add(box(2.0, 1.35, 0.95, 0xcbd5e1, -8.4, 0, 0.2));
  scene.add(box(1.8, 1.15, 0.9, 0xd8dee9, -8.0, 0, 3.9));

  // 우측 라인 건물
  scene.add(box(1.8, 1.2, 0.9, 0xcfd8e3, 8.2, 0, -3.6));
  scene.add(box(2.0, 1.35, 0.95, 0xcbd5e1, 8.4, 0, 0.2));
  scene.add(box(1.8, 1.15, 0.9, 0xd8dee9, 8.0, 0, 3.9));

  // 하단 좌우 보조 건물
  scene.add(box(2.3, 1.1, 1.0, 0xcbd5e1, -4.9, 0, 7.25));
  scene.add(box(2.3, 1.1, 1.0, 0xcbd5e1, 4.9, 0, 7.25));

  // 사이드 건물 창문
  const sideBuildings = [
    [-8.2, -3.6], [-8.4, 0.2], [-8.0, 3.9],
    [8.2, -3.6], [8.4, 0.2], [8.0, 3.9],
    [-4.9, 7.25], [4.9, 7.25]
  ];

  sideBuildings.forEach(([x, z]) => {
    for (let i = -1; i <= 1; i++) {
      scene.add(box(0.22, 0.18, 0.04, 0xffffff, x + i * 0.38, 0.6, z + 0.48));
    }
  });
}

function createTree(x, z) {
  const trunk = cylinder(0.07, 0.08, 0.45, 0x92400e, x, 0, z, 12);
  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 18, 18),
    makeMaterial(0x22c55e)
  );

  leaf.position.set(x, 0.82, z);
  leaf.castShadow = true;

  scene.add(trunk, leaf);
}

function createTrees() {
  [
    [-9.2, -4.8], [-9.0, -2.2], [-9.2, 0.8], [-9.0, 3.8],
    [9.2, -4.8], [9.0, -2.2], [9.2, 0.8], [9.0, 3.8],
    [-5.8, 8.2], [-2.8, 8.0], [2.8, 8.0], [5.8, 8.2],
    [-2.8, -7.9], [2.8, -7.9]
  ].forEach(([x, z]) => createTree(x, z));
}

function createPerson(x, z, index = 0) {
  const colors = [0x334155, 0x4f46e5, 0xef4444, 0x10b981, 0xf97316];
  const bodyColor = colors[index % colors.length];

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const body = cylinder(0.08, 0.09, 0.35, bodyColor, 0, 0, 0, 12);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 12, 12),
    makeMaterial(0xffcc99)
  );

  head.position.set(0, 0.48, 0);
  head.castShadow = true;

  group.add(body, head);
  scene.add(group);
}

function createPeople() {
  const positions = [
    [-4.5, 1.2], [-4.8, 2.0], [-4.2, -0.8], [-4.6, -1.5],
    [4.1, 1.5], [4.6, 2.1], [4.0, -0.8], [4.4, -0.2],
    [-2.8, -3.2], [-2.1, -3.5], [2.5, -3.2], [3.1, -3.6],
    [0.5, 1.5], [-0.7, 1.0], [1.2, -1.2], [-1.5, -1.3]
  ];

  positions.forEach(([x, z], index) => createPerson(x, z, index));
}

function createBanner(x, z, color = 0x4f46e5) {
  const pole = box(0.06, 1.1, 0.06, 0x111827, x, 0, z);
  const flag = box(0.48, 0.28, 0.04, color, x + 0.22, 0.75, z);
  scene.add(pole, flag);
}

function createBanners() {
  [
    [-5.9, 3.8, 0x7c3aed],
    [-5.9, 2.8, 0x10b981],
    [5.9, 3.6, 0xef4444],
    [5.9, 2.6, 0x64748b],
    [-2.8, 5.9, 0xf97316],
    [2.8, 5.9, 0x2563eb],
    [-1.5, -5.1, 0x7c3aed],
    [1.5, -5.1, 0x2563eb]
  ].forEach(([x, z, color]) => createBanner(x, z, color));
}

function createSelectionRing(color) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.05, 64),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    })
  );

  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  ring.visible = false;

  return ring;
}

function createTentBooth(booth) {
  const group = new THREE.Group();
  const color = boothColors[booth.boothId] || 0x6366f1;

  group.position.set(booth.position.x, booth.position.y, booth.position.z);
  group.userData.boothId = booth.boothId;
  group.userData.baseY = booth.position.y;

  const ring = createSelectionRing(color);
  ring.name = "selectionRing";
  group.add(ring);

  const mat = plane(1.8, 1.5, 0xffffff, 0, 0.05, 0);
  mat.name = "boothMat";
  group.add(mat);

  const counter = box(1.35, 0.45, 0.35, color, 0, 0, -0.38, {
    emissive: color,
    emissiveIntensity: 0.04
  });
  counter.userData.boothId = booth.boothId;

  const back = box(1.4, 0.8, 0.12, color, 0, 0.05, 0.32, {
    emissive: color,
    emissiveIntensity: 0.03
  });
  back.userData.boothId = booth.boothId;

  const poleColor = 0x111827;
  const poles = [
    box(0.07, 1.15, 0.07, poleColor, -0.65, 0, -0.55),
    box(0.07, 1.15, 0.07, poleColor, 0.65, 0, -0.55),
    box(0.07, 1.15, 0.07, poleColor, -0.65, 0, 0.55),
    box(0.07, 1.15, 0.07, poleColor, 0.65, 0, 0.55)
  ];

  poles.forEach((p) => {
    p.userData.boothId = booth.boothId;
    group.add(p);
    clickableObjects.push(p);
  });

  const roofGeo = new THREE.ConeGeometry(1.08, 0.72, 4);
  const roofMat = makeMaterial(0xffffff, {
    roughness: 0.35,
    metalness: 0.02
  });

  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 1.33, 0);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  roof.receiveShadow = true;
  roof.userData.boothId = booth.boothId;

  const sign = box(1.1, 0.28, 0.08, 0x111827, 0, 0.9, -0.66);
  sign.userData.boothId = booth.boothId;

  const signPoint = box(0.85, 0.06, 0.09, color, 0, 1.03, -0.71, {
    emissive: color,
    emissiveIntensity: 0.35
  });
  signPoint.userData.boothId = booth.boothId;

  const label = createLabel(booth.shortName);
  label.position.set(0, 2.05, 0);
  group.add(label);

  group.add(counter, back, roof, sign, signPoint);
  clickableObjects.push(counter, back, roof, sign, signPoint);

  const box1 = box(0.25, 0.25, 0.25, 0xfacc15, -0.45, 0, -0.78);
  const box2 = box(0.22, 0.22, 0.22, 0xf9fafb, 0.45, 0, -0.78);
  group.add(box1, box2);

  scene.add(group);
  boothGroups[booth.boothId] = group;
}

function createLights() {
  const ambient = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(5, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  scene.add(sun);

  const purple = new THREE.PointLight(0x8b5cf6, 2.2, 14);
  purple.position.set(-2.4, 3.0, 5.4);
  scene.add(purple);

  const blue = new THREE.PointLight(0x38bdf8, 2.2, 14);
  blue.position.set(2.4, 3.0, 5.4);
  scene.add(blue);
}

async function loadBooths() {
  try {
    const res = await fetch("/api/booths");
    booths = await res.json();

    booths.forEach(createTentBooth);
    await selectBooth("ai");
  } catch (error) {
    console.error("부스 데이터를 불러오지 못했습니다.", error);
  }
}

async function selectBooth(boothId) {
  selectedBoothId = boothId;

  try {
    const boothRes = await fetch(`/api/booths/${boothId}`);
    const booth = await boothRes.json();

    const menuRes = await fetch(`/api/booths/${boothId}/menus`);
    const menus = await menuRes.json();

    boothNumber.textContent = booth.number;
    boothName.textContent = booth.name;
    boothType.textContent = booth.type;
    boothDesc.textContent = booth.description;

    orderLink.href = `./order.html?boothId=${boothId}`;
    adminLink.href = `./admin.html?boothId=${boothId}`;
    sideOrderLink.href = `./order.html?boothId=${boothId}`;
    sideAdminLink.href = `./admin.html?boothId=${boothId}`;

    menuPreviewList.innerHTML = "";

    menus.slice(0, 4).forEach((menu) => {
      const item = document.createElement("div");
      item.className = "preview-menu-card";
      item.innerHTML = `
        <span>${menu.name}</span>
        <strong>${formatPrice(menu.price)}</strong>
      `;
      menuPreviewList.appendChild(item);
    });

    updateBoothHighlight();
  } catch (error) {
    console.error("부스 선택 오류", error);
  }
}

function updateBoothHighlight() {
  Object.keys(boothGroups).forEach((boothId) => {
    const group = boothGroups[boothId];
    const isSelected = boothId === selectedBoothId;

    group.scale.setScalar(isSelected ? 1.18 : 1);

    group.traverse((child) => {
      if (child.name === "selectionRing") {
        child.visible = isSelected;
      }

      if (child.isMesh && child.material && child.material.emissive) {
        child.material.emissiveIntensity = isSelected ? 0.18 : 0.03;
      }
    });
  });
}

function onClick(event) {
  const rect = renderer.domElement.getBoundingClientRect();

  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const intersects = raycaster.intersectObjects(clickableObjects, false);

  if (intersects.length > 0) {
    const boothId = intersects[0].object.userData.boothId;

    if (boothId) {
      selectBooth(boothId);
    }
  }
}

function onResize() {
  const width = container.clientWidth;
  const height = container.clientHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
  labelRenderer.setSize(width, height);
}

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();

  controls.update();

  Object.keys(boothGroups).forEach((boothId) => {
    const group = boothGroups[boothId];

    if (boothId === selectedBoothId) {
      group.position.y = group.userData.baseY + Math.sin(elapsed * 3) * 0.05;
      group.rotation.y = Math.sin(elapsed * 1.2) * 0.08;
    } else {
      group.position.y = group.userData.baseY;
      group.rotation.y = 0;
    }
  });

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

createGround();
createStage();
createBuildings();
createTrees();
createPeople();
createBanners();
createLights();
loadBooths();

renderer.domElement.addEventListener("click", onClick);
window.addEventListener("resize", onResize);

animate();