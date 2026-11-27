import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cameraViews } from './data.js';

const COLORS = {
  background: 0x07110d,
  dayBackground: 0x14221b,
  fog: 0x07110d,
  lot: 0x21332a,
  lotEdge: 0x35483d,
  road: 0x2a3330,
  path: 0x8b876f,
  lawn: 0x315b43,
  water: 0x3f8880,
  metal: 0x7d8b83,
  amber: 0xe3a35b,
  warm: 0xffbd73,
  trunk: 0x5b4936,
  leaf: 0x3f7050,
  leafLight: 0x5c8761,
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const seededRandom = (seed = 1) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function makeFacadeTexture(renderer, seed = 3) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const random = seededRandom(seed);

  ctx.fillStyle = '#59685a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const columns = 7;
  const rows = 17;
  const cellWidth = canvas.width / columns;
  const cellHeight = canvas.height / rows;

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const lit = random() > 0.33;
      const insetX = cellWidth * 0.14;
      const insetY = cellHeight * 0.2;
      const x = column * cellWidth + insetX;
      const y = row * cellHeight + insetY;
      const width = cellWidth - insetX * 2;
      const height = cellHeight - insetY * 1.7;

      ctx.fillStyle = lit ? (random() > 0.5 ? '#f4c47f' : '#d5a064') : '#263a31';
      ctx.fillRect(x, y, width, height);

      if (lit) {
        ctx.fillStyle = 'rgba(255, 235, 191, 0.28)';
        ctx.fillRect(x, y, width * 0.82, 2);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.15, 1.1);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function createRoad(width, depth, x, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, depth), material);
  mesh.position.set(x, 0.88, z);
  mesh.receiveShadow = true;
  return mesh;
}

function createDashedLine(points, color = 0xb2a98b, opacity = 0.42) {
  const geometry = new THREE.BufferGeometry().setFromPoints(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  const material = new THREE.LineDashedMaterial({
    color,
    transparent: true,
    opacity,
    dashSize: 1.1,
    gapSize: 1.3,
  });
  const line = new THREE.Line(geometry, material);
  line.computeLineDistances();
  return line;
}

function createCar(color, x, z, rotation = 0) {
  const car = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.46,
    metalness: 0.26,
  });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x1a302b,
    roughness: 0.18,
    metalness: 0.5,
  });
  const wheelMaterial = new THREE.MeshStandardMaterial({
    color: 0x101512,
    roughness: 0.9,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 0.64), bodyMaterial);
  body.position.y = 0.27;
  body.castShadow = true;
  car.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.3, 0.55), glassMaterial);
  cabin.position.set(-0.02, 0.61, 0);
  cabin.castShadow = true;
  car.add(cabin);

  for (const wheelX of [-0.4, 0.4]) {
    for (const wheelZ of [-0.33, 0.33]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10), wheelMaterial);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wheelX, 0.18, wheelZ);
      car.add(wheel);
    }
  }

  car.position.set(x, 0.9, z);
  car.rotation.y = rotation;
  return car;
}

export function createCommunityScene(container, buildings, callbacks = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.background);
  scene.fog = new THREE.FogExp2(COLORS.fog, 0.0105);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 220);
  camera.position.set(...cameraViews.overview.position);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'scene-canvas';
  renderer.domElement.setAttribute('aria-label', '可旋转和点击的小区三维模型');
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 18;
  controls.maxDistance = 120;
  controls.minPolarAngle = Math.PI / 5;
  controls.maxPolarAngle = Math.PI / 2.08;
  controls.target.set(...cameraViews.overview.target);
  controls.update();

  const infrastructureGroup = new THREE.Group();
  const buildingGroup = new THREE.Group();
  const greeneryGroup = new THREE.Group();
  const waterGroup = new THREE.Group();
  const parkingGroup = new THREE.Group();
  const contextGroup = new THREE.Group();
  scene.add(infrastructureGroup, buildingGroup, greeneryGroup, waterGroup, parkingGroup, contextGroup);

  const markerLayer = document.createElement('div');
  markerLayer.className = 'monitor-marker-layer';
  container.appendChild(markerLayer);

  const ambient = new THREE.AmbientLight(0x71857a, 0.94);
  scene.add(ambient);

  const hemisphere = new THREE.HemisphereLight(0xc4d5c9, 0x1e1b16, 1.42);
  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight(0xffe0ae, 2.35);
  sun.position.set(-22, 34, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -35;
  sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -35;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0007;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x6cb5a3, 1.12);
  fill.position.set(26, 15, -20);
  scene.add(fill);

  const plazaLight = new THREE.PointLight(0xffad61, 10, 17, 2);
  plazaLight.position.set(0, 4.6, 0);
  scene.add(plazaLight);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(82, 72),
    new THREE.MeshStandardMaterial({
      color: 0x06100c,
      roughness: 1,
      metalness: 0,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.64;
  ground.receiveShadow = true;
  infrastructureGroup.add(ground);

  const grid = new THREE.GridHelper(110, 44, 0x405148, 0x17251e);
  grid.position.y = -0.58;
  grid.material.transparent = true;
  grid.material.opacity = 0.2;
  infrastructureGroup.add(grid);

  const baseMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.lot,
    roughness: 0.86,
    metalness: 0.04,
  });
  const base = new THREE.Mesh(new RoundedBoxGeometry(38, 1.3, 28, 5, 1.2), baseMaterial);
  base.position.y = 0.1;
  base.receiveShadow = true;
  base.castShadow = true;
  infrastructureGroup.add(base);

  const baseEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(base.geometry),
    new THREE.LineBasicMaterial({
      color: COLORS.lotEdge,
      transparent: true,
      opacity: 0.55,
    }),
  );
  baseEdge.position.copy(base.position);
  infrastructureGroup.add(baseEdge);

  const siteBed = new THREE.Mesh(
    new RoundedBoxGeometry(35.8, 0.14, 25.8, 5, 0.75),
    new THREE.MeshStandardMaterial({
      color: 0x1d3027,
      roughness: 0.95,
    }),
  );
  siteBed.position.y = 0.8;
  siteBed.receiveShadow = true;
  infrastructureGroup.add(siteBed);

  const roadMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.road,
    roughness: 0.92,
    metalness: 0.02,
  });
  infrastructureGroup.add(
    createRoad(31.8, 1.55, 0, 10.8, roadMaterial),
    createRoad(31.8, 1.55, 0, -10.8, roadMaterial),
    createRoad(1.55, 21.6, -16.55, 0, roadMaterial),
    createRoad(1.55, 21.6, 16.55, 0, roadMaterial),
  );

  infrastructureGroup.add(
    createDashedLine([
      [-15.9, 0.93, 10.8],
      [15.9, 0.93, 10.8],
    ]),
    createDashedLine([
      [-15.9, 0.93, -10.8],
      [15.9, 0.93, -10.8],
    ]),
    createDashedLine([
      [-16.55, 0.93, -10.2],
      [-16.55, 0.93, 10.2],
    ]),
    createDashedLine([
      [16.55, 0.93, -10.2],
      [16.55, 0.93, 10.2],
    ]),
  );

  const lawn = new THREE.Mesh(
    new RoundedBoxGeometry(19.6, 0.08, 14.2, 5, 0.8),
    new THREE.MeshStandardMaterial({
      color: COLORS.lawn,
      roughness: 0.98,
    }),
  );
  lawn.position.y = 0.88;
  lawn.receiveShadow = true;
  infrastructureGroup.add(lawn);

  const pathMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.path,
    roughness: 0.86,
    metalness: 0.03,
  });
  const pathRing = new THREE.Mesh(new THREE.RingGeometry(3.55, 4.55, 72), pathMaterial);
  pathRing.rotation.x = -Math.PI / 2;
  pathRing.position.y = 0.94;
  pathRing.receiveShadow = true;
  infrastructureGroup.add(pathRing);

  const pathSegments = [
    [1.25, 4.2, 0, 5.6],
    [1.25, 4.2, 0, -5.6],
    [5.6, 1.25, 5.6, 0],
    [5.6, 1.25, -5.6, 0],
  ];
  for (const [width, depth, x, z] of pathSegments) {
    const path = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, depth), pathMaterial);
    path.position.set(x, 0.945, z);
    path.receiveShadow = true;
    infrastructureGroup.add(path);
  }

  const waterMaterial = new THREE.MeshPhysicalMaterial({
    color: COLORS.water,
    roughness: 0.2,
    metalness: 0.22,
    transparent: true,
    opacity: 0.82,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.08, 72), waterMaterial);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.965;
  water.receiveShadow = true;
  waterGroup.add(water);

  const waterRim = new THREE.Mesh(
    new THREE.RingGeometry(3.12, 3.28, 72),
    new THREE.MeshStandardMaterial({
      color: 0x667b69,
      roughness: 0.8,
    }),
  );
  waterRim.rotation.x = -Math.PI / 2;
  waterRim.position.y = 0.97;
  waterGroup.add(waterRim);

  const anchorRing = new THREE.Mesh(
    new THREE.RingGeometry(3.35, 3.42, 72),
    new THREE.MeshBasicMaterial({
      color: COLORS.amber,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  anchorRing.rotation.x = -Math.PI / 2;
  anchorRing.position.y = 0.985;
  waterGroup.add(anchorRing);

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 5.2, 8),
    new THREE.MeshBasicMaterial({
      color: COLORS.amber,
      transparent: true,
      opacity: 0.32,
    }),
  );
  beacon.position.set(0, 3.45, 0);
  waterGroup.add(beacon);

  const random = seededRandom(27);
  const trunkGeometry = new THREE.CylinderGeometry(0.11, 0.17, 1.15, 7);
  const crownGeometry = new THREE.IcosahedronGeometry(0.74, 1);
  const treePositions = [
    [-8.3, -3.8, 1.05],
    [-8.3, 3.8, 0.95],
    [8.3, -3.8, 0.9],
    [8.3, 3.8, 1.08],
    [-7.2, 0, 0.92],
    [7.2, 0, 1.02],
    [-2.7, -3.25, 0.82],
    [2.7, -3.25, 0.88],
    [-2.7, 3.25, 1.02],
    [2.7, 3.25, 0.88],
    [-15, -4.5, 0.9],
    [-15, 4.5, 1.04],
    [15, -4.5, 0.95],
    [15, 4.5, 0.9],
    [-8.3, -9.15, 0.78],
    [-8.3, 9.15, 0.83],
    [8.3, -9.15, 0.8],
    [8.3, 9.15, 0.86],
    [-2.5, -9.2, 0.72],
    [2.5, -9.2, 0.76],
    [-2.5, 9.25, 0.78],
    [2.5, 9.25, 0.74],
  ];

  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.trunk,
    roughness: 0.95,
  });
  const crownMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.leaf,
    roughness: 0.88,
    metalness: 0.02,
  });
  const trunkMesh = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, treePositions.length);
  const crownMesh = new THREE.InstancedMesh(crownGeometry, crownMaterial, treePositions.length);
  const crownTopMesh = new THREE.InstancedMesh(crownGeometry, crownMaterial, treePositions.length);
  const treeDummy = new THREE.Object3D();

  treePositions.forEach(([x, z, scale], index) => {
    const jitterX = x + (random() - 0.5) * 0.12;
    const jitterZ = z + (random() - 0.5) * 0.12;
    const heightScale = scale * (0.9 + random() * 0.16);

    treeDummy.position.set(jitterX, 0.92 + heightScale * 0.54, jitterZ);
    treeDummy.scale.set(heightScale, heightScale, heightScale);
    treeDummy.updateMatrix();
    trunkMesh.setMatrixAt(index, treeDummy.matrix);

    treeDummy.position.set(jitterX, 0.92 + heightScale * 1.42, jitterZ);
    treeDummy.scale.set(heightScale * 1.08, heightScale * 1.12, heightScale * 1.08);
    treeDummy.updateMatrix();
    crownMesh.setMatrixAt(index, treeDummy.matrix);

    treeDummy.position.set(jitterX + 0.22, 0.92 + heightScale * 1.85, jitterZ - 0.16);
    treeDummy.scale.set(heightScale * 0.72, heightScale * 0.8, heightScale * 0.72);
    treeDummy.updateMatrix();
    crownTopMesh.setMatrixAt(index, treeDummy.matrix);
  });

  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  crownTopMesh.castShadow = true;
  greeneryGroup.add(trunkMesh, crownMesh, crownTopMesh);

  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0x5c5d4f,
    roughness: 0.55,
    metalness: 0.55,
  });
  const lampGlowMaterial = new THREE.MeshBasicMaterial({ color: COLORS.warm });
  const lampPositions = [
    [-15.2, -8.2],
    [-15.2, 8.2],
    [15.2, -8.2],
    [15.2, 8.2],
    [-8.8, -10.2],
    [8.8, -10.2],
    [-8.8, 10.2],
    [8.8, 10.2],
  ];
  for (const [x, z] of lampPositions) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.1, 7), lampMaterial);
    pole.position.set(x, 1.95, z);
    pole.castShadow = true;
    infrastructureGroup.add(pole);

    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), lampGlowMaterial);
    glow.position.set(x, 3.02, z);
    infrastructureGroup.add(glow);
  }

  const carColors = [0xc4c3b8, 0x8f9a8f, 0xc17755, 0x66736a, 0xe0d6c0, 0x6c7d78];
  const carPositions = [
    [-13.7, -12.05, 0],
    [-10.5, -12.05, 0],
    [10.5, -12.05, 0],
    [13.7, -12.05, 0],
    [-17.8, -3.3, Math.PI / 2],
    [17.8, 3.3, Math.PI / 2],
  ];
  carPositions.forEach(([x, z, rotation], index) => {
    parkingGroup.add(createCar(carColors[index % carColors.length], x, z, rotation));
  });

  const windowMaterials = [];
  const clickableMeshes = [];
  const buildingObjects = new Map();
  const monitorMarkers = [];
  const buildingRandom = seededRandom(91);

  const outlineMaterial = new THREE.LineBasicMaterial({
    color: COLORS.amber,
    transparent: true,
    opacity: 0.96,
  });
  const haloMaterial = new THREE.LineBasicMaterial({
    color: COLORS.amber,
    transparent: true,
    opacity: 0.72,
  });

  for (const building of buildings) {
    const group = new THREE.Group();
    group.position.set(building.x, 0.84, building.z);
    group.userData.buildingId = building.id;

    const facadeTexture = makeFacadeTexture(renderer, 3 + buildingRandom() * 70);
    const facadeMaterial = new THREE.MeshStandardMaterial({
      color: building.tone,
      map: facadeTexture,
      emissiveMap: facadeTexture,
      emissive: COLORS.warm,
      emissiveIntensity: 0.24,
      roughness: 0.68,
      metalness: 0.07,
    });
    windowMaterials.push(facadeMaterial);

    const plinthMaterial = new THREE.MeshStandardMaterial({
      color: 0x455248,
      roughness: 0.82,
      metalness: 0.06,
    });
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(building.width + 0.32, 0.42, building.depth + 0.32),
      plinthMaterial,
    );
    plinth.position.y = 0.21;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(building.width, building.height, building.depth),
      facadeMaterial,
    );
    body.position.y = 0.42 + building.height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.buildingId = building.id;
    group.add(body);
    clickableMeshes.push(body);

    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), outlineMaterial);
    outline.position.copy(body.position);
    outline.scale.set(1.008, 1.008, 1.008);
    outline.visible = false;
    group.add(outline);

    const finMaterial = new THREE.MeshStandardMaterial({
      color: 0xd8d4c3,
      roughness: 0.78,
      metalness: 0.04,
    });
    const finY = 0.42 + building.height / 2;
    for (const [x, z] of [
      [-building.width / 2 + 0.09, -building.depth / 2 + 0.14],
      [-building.width / 2 + 0.09, building.depth / 2 - 0.14],
      [building.width / 2 - 0.09, -building.depth / 2 + 0.14],
      [building.width / 2 - 0.09, building.depth / 2 - 0.14],
    ]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, building.height + 0.18, 0.2), finMaterial);
      fin.position.set(x, finY, z);
      fin.castShadow = true;
      group.add(fin);
    }

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(building.width + 0.18, 0.24, building.depth + 0.18),
      new THREE.MeshStandardMaterial({
        color: 0x78847a,
        roughness: 0.74,
        metalness: 0.1,
      }),
    );
    roof.position.y = 0.42 + building.height + 0.12;
    roof.castShadow = true;
    group.add(roof);

    const roofBox = new THREE.Mesh(
      new THREE.BoxGeometry(building.width * 0.38, 0.72, building.depth * 0.36),
      new THREE.MeshStandardMaterial({
        color: 0x69766b,
        roughness: 0.82,
      }),
    );
    roofBox.position.set(
      building.width * 0.08,
      0.42 + building.height + 0.6,
      -building.depth * 0.08,
    );
    roofBox.castShadow = true;
    group.add(roofBox);

    for (const side of [-1, 1]) {
      for (let level = 1; level <= 4; level += 1) {
        const ledge = new THREE.Mesh(
          new THREE.BoxGeometry(building.width * 0.62, 0.06, 0.46),
          new THREE.MeshStandardMaterial({
            color: 0xd8c6a5,
            roughness: 0.72,
          }),
        );
        ledge.position.set(
          0,
          0.42 + (building.height / 5.5) * level,
          side * (building.depth / 2 + 0.2),
        );
        group.add(ledge);
      }
    }

    const footprint = [
      new THREE.Vector3(-building.width / 2 - 0.5, 0.04, -building.depth / 2 - 0.5),
      new THREE.Vector3(building.width / 2 + 0.5, 0.04, -building.depth / 2 - 0.5),
      new THREE.Vector3(building.width / 2 + 0.5, 0.04, building.depth / 2 + 0.5),
      new THREE.Vector3(-building.width / 2 - 0.5, 0.04, building.depth / 2 + 0.5),
    ];
    const haloGeometry = new THREE.BufferGeometry().setFromPoints([...footprint, footprint[0]]);
    const halo = new THREE.Line(haloGeometry, haloMaterial);
    halo.visible = false;
    group.add(halo);

    buildingGroup.add(group);
    buildingObjects.set(building.id, {
      data: building,
      group,
      body,
      outline,
      halo,
      facadeMaterial,
    });
  }

  buildings.forEach((building, index) => {
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'monitor-marker';
    marker.dataset.buildingId = building.id;
    marker.setAttribute('aria-label', `${building.name} 视频监控`);
    marker.innerHTML = `<i data-lucide="video" aria-hidden="true"></i><span>CAM ${String(
      index + 1,
    ).padStart(2, '0')}</span>`;
    marker.addEventListener('click', (event) => {
      event.stopPropagation();
      callbacks.onMonitor?.(building);
    });
    marker.addEventListener('mouseenter', () => callbacks.onHover?.(building.id));
    marker.addEventListener('mouseleave', () => callbacks.onHover?.(null));
    markerLayer.appendChild(marker);
    monitorMarkers.push({
      element: marker,
      worldPosition: new THREE.Vector3(building.x, building.height + 2.1, building.z),
    });
  });

  const contextRandom = seededRandom(53);
  const contextGeometry = new THREE.BoxGeometry(1, 1, 1);
  const contextMaterial = new THREE.MeshStandardMaterial({
    color: 0x14221c,
    roughness: 0.96,
    metalness: 0,
  });
  const contextBuildings = new THREE.InstancedMesh(contextGeometry, contextMaterial, 34);
  const contextDummy = new THREE.Object3D();
  for (let index = 0; index < 34; index += 1) {
    const angle = (index / 34) * Math.PI * 2 + contextRandom() * 0.16;
    const radius = 27 + contextRandom() * 22;
    const width = 2.8 + contextRandom() * 5.2;
    const depth = 2.8 + contextRandom() * 4.6;
    const height = 2.2 + contextRandom() * 9.4;
    contextDummy.position.set(
      Math.cos(angle) * radius,
      -0.58 + height / 2,
      Math.sin(angle) * radius * 0.72,
    );
    contextDummy.scale.set(width, height, depth);
    contextDummy.rotation.y = contextRandom() * Math.PI;
    contextDummy.updateMatrix();
    contextBuildings.setMatrixAt(index, contextDummy.matrix);
  }
  contextBuildings.receiveShadow = true;
  contextGroup.add(contextBuildings);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pointerDown = new THREE.Vector2();
  let activeBuildingId = null;
  let cameraTween = null;
  let isNight = true;
  let hoveredBuildingId = null;
  let monitorRenderer = null;
  let monitorCamera = null;
  let monitorCanvas = null;
  let activeMonitorId = null;
  let monitorViewMode = 'entrance';
  const monitorBasePosition = new THREE.Vector3();
  const monitorTarget = new THREE.Vector3();
  const markerProjection = new THREE.Vector3();

  const setPointer = (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const findBuildingId = (event) => {
    setPointer(event);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    return hits[0]?.object?.userData?.buildingId ?? null;
  };

  const clearSelection = (notify = true) => {
    if (activeBuildingId && buildingObjects.has(activeBuildingId)) {
      const item = buildingObjects.get(activeBuildingId);
      item.outline.visible = false;
      item.halo.visible = false;
      item.facadeMaterial.emissiveIntensity = isNight ? 0.24 : 0.08;
    }
    activeBuildingId = null;
    if (notify) {
      callbacks.onSelect?.(null);
    }
  };

  const selectBuilding = (buildingId, options = {}) => {
    const { notify = true, focus = true } = options;
    if (!buildingObjects.has(buildingId)) return;
    clearSelection(false);
    activeBuildingId = buildingId;
    const item = buildingObjects.get(buildingId);
    item.outline.visible = true;
    item.halo.visible = true;
    item.facadeMaterial.emissiveIntensity = isNight ? 0.72 : 0.28;

    if (notify) {
      callbacks.onSelect?.(item.data);
    }

    if (focus) {
      const target = new THREE.Vector3(item.data.x, item.data.height * 0.46, item.data.z);
      const position = new THREE.Vector3(
        item.data.x + 13,
        item.data.height + 10,
        item.data.z + 15,
      );
      moveCamera(position, target, 920);
    }
  };

  const moveCamera = (position, target, duration = 1000) => {
    cameraTween = {
      start: performance.now(),
      duration,
      fromPosition: camera.position.clone(),
      toPosition: position.clone(),
      fromTarget: controls.target.clone(),
      toTarget: target.clone(),
    };
  };

  const resizeMonitor = () => {
    if (!monitorRenderer || !monitorCanvas) return;
    const width = monitorCanvas.clientWidth;
    const height = monitorCanvas.clientHeight;
    if (!width || !height) return;
    monitorRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    monitorRenderer.setSize(width, height, false);
    monitorCamera.aspect = width / height;
    monitorCamera.updateProjectionMatrix();
  };

  const setMonitorView = (viewName = 'entrance') => {
    if (!monitorCamera || !activeMonitorId) return;
    const item = buildingObjects.get(activeMonitorId);
    if (!item) return;

    const building = item.data;
    monitorViewMode = viewName;
    const frontZ = building.z + building.depth / 2;

    if (viewName === 'lobby') {
      monitorBasePosition.set(building.x + 1.8, 2.6, frontZ + 6.4);
      monitorTarget.set(building.x, 1.6, frontZ - 0.8);
    } else if (viewName === 'perimeter') {
      monitorBasePosition.set(building.x - building.width / 2 - 8.4, 5.2, building.z - 5.6);
      monitorTarget.set(building.x, 1.8, building.z);
    } else {
      monitorBasePosition.set(building.x + 8.2, 4.8, frontZ + 10.8);
      monitorTarget.set(building.x, 1.9, building.z + 0.4);
    }

    monitorCamera.position.copy(monitorBasePosition);
    monitorCamera.lookAt(monitorTarget);
  };

  const openMonitor = (buildingId, viewName = 'entrance') => {
    if (!buildingObjects.has(buildingId)) return;
    monitorCanvas = document.getElementById('monitor-canvas');
    if (!monitorCanvas) return;

    if (!monitorRenderer) {
      monitorRenderer = new THREE.WebGLRenderer({
        canvas: monitorCanvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
      monitorRenderer.outputColorSpace = THREE.SRGBColorSpace;
      monitorRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      monitorRenderer.toneMappingExposure = 1.12;
      monitorRenderer.shadowMap.enabled = false;
      monitorCamera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 110);
    }

    activeMonitorId = buildingId;
    setMonitorView(viewName);
    requestAnimationFrame(resizeMonitor);
  };

  const closeMonitor = () => {
    activeMonitorId = null;
  };

  const updateMonitorMarkers = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;

    monitorMarkers.forEach(({ element, worldPosition }) => {
      markerProjection.copy(worldPosition).project(camera);
      const screenX = (markerProjection.x * 0.5 + 0.5) * width;
      const screenY = (-markerProjection.y * 0.5 + 0.5) * height;
      const visible =
        markerProjection.z > -1 &&
        markerProjection.z < 1 &&
        screenX > -24 &&
        screenX < width + 24 &&
        screenY > 56 &&
        screenY < height - 42;

      element.style.transform = `translate(-50%, -50%) translate3d(${screenX}px, ${screenY}px, 0)`;
      element.classList.toggle('is-hidden', !visible);
    });
  };

  const setView = (viewName, options = {}) => {
    const view = cameraViews[viewName] ?? cameraViews.overview;
    clearSelection(options.clearSelection ?? true);
    moveCamera(
      new THREE.Vector3(...view.position),
      new THREE.Vector3(...view.target),
      options.duration ?? 1000,
    );
  };

  const setMode = (mode) => {
    isNight = mode === 'night';
    scene.background.set(isNight ? COLORS.background : COLORS.dayBackground);
    scene.fog.color.set(isNight ? COLORS.fog : COLORS.dayBackground);
    renderer.toneMappingExposure = isNight ? 1.16 : 1.36;
    ambient.intensity = isNight ? 0.94 : 1.2;
    hemisphere.intensity = isNight ? 1.42 : 1.8;
    sun.intensity = isNight ? 2.35 : 2.75;
    fill.intensity = isNight ? 1.12 : 0.74;
    plazaLight.intensity = isNight ? 10 : 2.4;
    waterMaterial.opacity = isNight ? 0.82 : 0.74;
    windowMaterials.forEach((material) => {
      material.emissiveIntensity = isNight ? 0.24 : 0.08;
    });
    if (activeBuildingId) {
      buildingObjects.get(activeBuildingId).facadeMaterial.emissiveIntensity = isNight ? 0.72 : 0.28;
    }
  };

  const toggleGreenery = (visible) => {
    greeneryGroup.visible = visible;
  };

  const toggleParking = (visible) => {
    parkingGroup.visible = visible;
  };

  renderer.domElement.addEventListener('pointerdown', (event) => {
    pointerDown.set(event.clientX, event.clientY);
  });

  renderer.domElement.addEventListener('pointerup', (event) => {
    const distance = pointerDown.distanceTo(new THREE.Vector2(event.clientX, event.clientY));
    if (distance > 8) return;
    const buildingId = findBuildingId(event);
    if (buildingId) {
      selectBuilding(buildingId);
    } else {
      clearSelection();
    }
  });

  renderer.domElement.addEventListener('pointermove', (event) => {
    const buildingId = findBuildingId(event);
    if (buildingId === hoveredBuildingId) return;
    hoveredBuildingId = buildingId;
    renderer.domElement.classList.toggle('is-hovering-building', Boolean(buildingId));
    callbacks.onHover?.(buildingId);
  });

  renderer.domElement.addEventListener('pointerleave', () => {
    hoveredBuildingId = null;
    renderer.domElement.classList.remove('is-hovering-building');
    callbacks.onHover?.(null);
  });

  controls.addEventListener('start', () => {
    cameraTween = null;
  });

  const resize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    resizeMonitor();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  const startTime = performance.now();
  let animationFrame = 0;

  const animate = (now) => {
    animationFrame = requestAnimationFrame(animate);
    const elapsed = (now - startTime) / 1000;

    if (cameraTween) {
      const progress = clamp((now - cameraTween.start) / cameraTween.duration, 0, 1);
      const eased = easeInOutCubic(progress);
      camera.position.lerpVectors(cameraTween.fromPosition, cameraTween.toPosition, eased);
      controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, eased);
      if (progress >= 1) cameraTween = null;
    }

    waterMaterial.opacity = (isNight ? 0.8 : 0.72) + Math.sin(elapsed * 0.8) * 0.025;
    anchorRing.material.opacity = 0.36 + Math.sin(elapsed * 1.1) * 0.08;
    beacon.material.opacity = 0.2 + Math.sin(elapsed * 0.9) * 0.06;
    controls.update();
    renderer.render(scene, camera);

    updateMonitorMarkers();

    if (activeMonitorId && monitorRenderer && monitorCamera) {
      monitorCamera.position.set(
        monitorBasePosition.x + Math.sin(elapsed * 0.7) * 0.035,
        monitorBasePosition.y + Math.sin(elapsed * 0.46 + 1) * 0.025,
        monitorBasePosition.z,
      );
      monitorCamera.lookAt(monitorTarget);
      monitorRenderer.render(scene, monitorCamera);
    }
  };

  animate(performance.now());

  return {
    setView,
    setMode,
    selectBuilding,
    clearSelection,
    openMonitor,
    closeMonitor,
    setMonitorView,
    toggleGreenery,
    toggleParking,
    getMonitorView: () => monitorViewMode,
    getActiveBuildingId: () => activeBuildingId,
    dispose: () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      controls.dispose();
      markerLayer.remove();
      monitorRenderer?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
