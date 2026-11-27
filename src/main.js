import './style.css';
import {
  Activity,
  Box,
  Building2,
  CarFront,
  createIcons,
  Crosshair,
  Layers3,
  Leaf,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Move3d,
  RotateCcw,
  ScanLine,
  SquareParking,
  Sun,
  Trees,
  Video,
  X,
} from 'lucide';
import { buildings, community, salesTrend } from './data.js';
import { createCommunityScene } from './scene.js';

const ICONS = {
  Activity,
  Box,
  Building2,
  CarFront,
  Crosshair,
  Layers3,
  Leaf,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Move3d,
  RotateCcw,
  ScanLine,
  SquareParking,
  Sun,
  Trees,
  Video,
  X,
};

const refreshIcons = () => {
  createIcons({
    icons: ICONS,
    attrs: {
      width: 18,
      height: 18,
      'stroke-width': 1.6,
    },
  });
};

refreshIcons();

const elements = {
  clockDate: document.querySelector('#clock-date'),
  clockTime: document.querySelector('#clock-time'),
  lastUpdated: document.querySelector('#last-updated'),
  fullscreenButton: document.querySelector('#fullscreen-button'),
  trendChart: document.querySelector('#trend-chart'),
  buildingList: document.querySelector('#building-list'),
  buildingDetail: document.querySelector('#building-detail'),
  detailClose: document.querySelector('#detail-close'),
  detailName: document.querySelector('#detail-name'),
  detailStatus: document.querySelector('#detail-status'),
  detailCoordinate: document.querySelector('#detail-coordinate'),
  detailType: document.querySelector('#detail-type'),
  detailFloors: document.querySelector('#detail-floors'),
  detailUnits: document.querySelector('#detail-units'),
  detailRate: document.querySelector('#detail-rate'),
  detailSold: document.querySelector('#detail-sold'),
  detailAvailable: document.querySelector('#detail-available'),
  detailProgressBar: document.querySelector('#detail-progress-bar'),
  layerGreenery: document.querySelector('#layer-greenery'),
  layerParking: document.querySelector('#layer-parking'),
  resetCamera: document.querySelector('#reset-camera'),
  modeToggle: document.querySelector('#mode-toggle'),
  ringValue: document.querySelector('#ring-value'),
  ringRate: document.querySelector('#ring-rate'),
  monitorModal: document.querySelector('#monitor-modal'),
  monitorTitle: document.querySelector('#monitor-title'),
  monitorClose: document.querySelector('#monitor-close'),
  monitorTime: document.querySelector('#monitor-time'),
  monitorCameraId: document.querySelector('#monitor-camera-id'),
  monitorChannel: document.querySelector('#monitor-channel'),
};

const formatNumber = (value) => new Intl.NumberFormat('zh-CN').format(value);
const formatClockDate = (date) =>
  `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(
    date.getDate(),
  ).padStart(2, '0')}`;
const formatClockTime = (date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(
    date.getSeconds(),
  ).padStart(2, '0')}`;

const updateClock = () => {
  const now = new Date();
  elements.clockDate.textContent = formatClockDate(now);
  elements.clockTime.textContent = formatClockTime(now);
  elements.monitorTime.innerHTML = `${formatClockDate(now)}&nbsp;&nbsp;${formatClockTime(now)}`;
};

updateClock();
setInterval(updateClock, 1000);
elements.lastUpdated.textContent = formatClockTime(new Date());
setInterval(() => {
  elements.lastUpdated.textContent = formatClockTime(new Date());
}, 30000);

const renderMetrics = () => {
  document.querySelector('#total-units').textContent = formatNumber(community.totals.units);
  document.querySelector('#sell-through').textContent = `${community.totals.sellThrough.toFixed(1)}%`;
  document.querySelector('#sold-units').textContent = formatNumber(community.totals.sold);
  document.querySelector('#available-units').textContent = formatNumber(community.totals.available);
  elements.ringRate.textContent = `${community.totals.sellThrough.toFixed(1)}%`;

  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const progress = (community.totals.sellThrough / 100) * circumference;
  elements.ringValue.style.strokeDasharray = `${progress} ${circumference - progress}`;
  elements.ringValue.style.transform = 'rotate(-90deg)';
  elements.ringValue.style.transformOrigin = '60px 60px';
};

renderMetrics();

const renderTrend = () => {
  const max = Math.max(...salesTrend.map((item) => item.value));
  elements.trendChart.innerHTML = salesTrend
    .map(
      (item) => `
        <div class="trend-bar-group">
          <span class="trend-value">${item.value}</span>
          <div class="trend-track">
            <span class="trend-fill" style="height:${Math.round((item.value / max) * 100)}%"></span>
          </div>
          <span class="trend-month">${item.month}月</span>
        </div>
      `,
    )
    .join('');
};

renderTrend();

const renderBuildingList = () => {
  elements.buildingList.innerHTML = buildings
    .map(
      (building) => `
        <button
          class="building-row"
          type="button"
          data-building-id="${building.id}"
          aria-label="定位 ${building.name}，去化率 ${building.rate}%"
        >
          <span class="building-code">${building.id}</span>
          <span class="building-main">
            <span class="building-name">${building.name.split(' · ')[1]}</span>
            <span class="building-stack">${building.floors}F · ${building.units} 户</span>
          </span>
          <span class="building-rate">${building.rate.toFixed(1)}%</span>
          <span class="building-meter" aria-hidden="true">
            <i style="width:${building.rate}%"></i>
          </span>
        </button>
      `,
    )
    .join('');
};

renderBuildingList();

const updateBuildingRowState = (buildingId) => {
  document.querySelectorAll('.building-row').forEach((row) => {
    row.classList.toggle('is-active', row.dataset.buildingId === buildingId);
  });
};

const showBuildingDetail = (building) => {
  if (!building) {
    elements.buildingDetail.hidden = true;
    updateBuildingRowState(null);
    return;
  }

  elements.detailName.textContent = building.name;
  elements.detailStatus.textContent = building.available <= 24 ? '尾盘' : '在售';
  elements.detailCoordinate.textContent = `LOCAL X ${building.x > 0 ? '+' : ''}${building.x.toFixed(
    2,
  )} / Z ${building.z > 0 ? '+' : ''}${building.z.toFixed(2)}`;
  elements.detailType.textContent = building.type;
  elements.detailFloors.textContent = `${building.floors}F`;
  elements.detailUnits.textContent = building.units;
  elements.detailRate.textContent = `${building.rate.toFixed(1)}%`;
  elements.detailSold.textContent = building.sold;
  elements.detailAvailable.textContent = building.available;
  elements.detailProgressBar.style.width = `${building.rate}%`;
  elements.buildingDetail.hidden = false;
  updateBuildingRowState(building.id);
};

let activeMonitorBuilding = null;
const monitorViewLabels = {
  entrance: { label: '主入口', channel: 'ENTRANCE', suffix: '01' },
  lobby: { label: '单元大堂', channel: 'LOBBY', suffix: '02' },
  perimeter: { label: '园区侧门', channel: 'PERIMETER', suffix: '03' },
};

const syncMonitorViewButtons = (viewName) => {
  document.querySelectorAll('[data-camera-view]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.cameraView === viewName);
  });
};

const setMonitorView = (viewName) => {
  if (!activeMonitorBuilding) return;
  const view = monitorViewLabels[viewName] ?? monitorViewLabels.entrance;
  sceneApi.setMonitorView(viewName);
  syncMonitorViewButtons(viewName);
  elements.monitorTitle.textContent = `${activeMonitorBuilding.name} · ${view.label}监控`;
  elements.monitorCameraId.textContent = `CAM-${activeMonitorBuilding.id}-${view.suffix}`;
  elements.monitorChannel.textContent = `CH-${view.suffix} / ${view.channel}`;
};

const openMonitor = (building) => {
  activeMonitorBuilding = building;
  showBuildingDetail(null);
  elements.monitorModal.hidden = false;
  document.body.classList.add('monitor-open');
  setMonitorView('entrance');
  requestAnimationFrame(() => {
    sceneApi.openMonitor(building.id, 'entrance');
    elements.monitorClose.focus();
  });
};

const closeMonitor = () => {
  if (elements.monitorModal.hidden) return;
  sceneApi.closeMonitor();
  elements.monitorModal.hidden = true;
  document.body.classList.remove('monitor-open');
  const lastBuildingId = activeMonitorBuilding?.id;
  const marker = lastBuildingId
    ? document.querySelector(`.monitor-marker[data-building-id="${lastBuildingId}"]`)
    : null;
  marker?.focus();
  activeMonitorBuilding = null;
};

const sceneApi = createCommunityScene(
  document.querySelector('#scene-container'),
  buildings,
  {
    onSelect: showBuildingDetail,
    onMonitor: openMonitor,
    onHover: (buildingId) => {
      document.querySelectorAll('.building-row').forEach((row) => {
        row.classList.toggle('is-hovered', row.dataset.buildingId === buildingId);
      });
    },
  },
);

refreshIcons();

elements.buildingList.addEventListener('click', (event) => {
  const row = event.target.closest('[data-building-id]');
  if (!row) return;
  const building = buildings.find((item) => item.id === row.dataset.buildingId);
  if (!building) return;
  sceneApi.selectBuilding(building.id, { notify: false, focus: true });
  showBuildingDetail(building);
});

elements.detailClose.addEventListener('click', () => {
  sceneApi.clearSelection(false);
  showBuildingDetail(null);
  sceneApi.setView('overview', { clearSelection: false });
});

document.querySelectorAll('[data-view]').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-view]').forEach((item) => item.classList.remove('is-active'));
    button.classList.add('is-active');
    sceneApi.setView(button.dataset.view);
    showBuildingDetail(null);
  });
});

const syncPressedState = (button, pressed) => {
  button.setAttribute('aria-pressed', String(pressed));
  button.classList.toggle('is-off', !pressed);
};

elements.layerGreenery.addEventListener('click', () => {
  const nextState = elements.layerGreenery.getAttribute('aria-pressed') !== 'true';
  syncPressedState(elements.layerGreenery, nextState);
  sceneApi.toggleGreenery(nextState);
});

elements.layerParking.addEventListener('click', () => {
  const nextState = elements.layerParking.getAttribute('aria-pressed') !== 'true';
  syncPressedState(elements.layerParking, nextState);
  sceneApi.toggleParking(nextState);
});

elements.resetCamera.addEventListener('click', () => {
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.view === 'overview');
  });
  sceneApi.setView('overview');
  showBuildingDetail(null);
});

let atmosphere = 'night';
const setAtmosphereLabel = () => {
  const currentMode = atmosphere === 'night' ? '夜景' : '日景';
  const icon = atmosphere === 'night' ? 'moon' : 'sun';
  elements.modeToggle.innerHTML = `<i data-lucide="${icon}" aria-hidden="true"></i><span>${currentMode}</span>`;
  refreshIcons();
};

elements.modeToggle.addEventListener('click', () => {
  atmosphere = atmosphere === 'night' ? 'day' : 'night';
  sceneApi.setMode(atmosphere);
  setAtmosphereLabel();
});

document.querySelectorAll('[data-camera-view]').forEach((button) => {
  button.addEventListener('click', () => {
    setMonitorView(button.dataset.cameraView);
  });
});

elements.monitorClose.addEventListener('click', closeMonitor);
document.querySelectorAll('[data-close-monitor]').forEach((button) => {
  button.addEventListener('click', closeMonitor);
});

const updateFullscreenIcon = () => {
  const isFullscreen = Boolean(document.fullscreenElement);
  elements.fullscreenButton.innerHTML = `<i data-lucide="${
    isFullscreen ? 'minimize-2' : 'maximize-2'
  }" aria-hidden="true"></i>`;
  elements.fullscreenButton.setAttribute('aria-label', isFullscreen ? '退出全屏' : '进入全屏');
  refreshIcons();
};

elements.fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch (error) {
    console.warn('全屏切换失败', error);
  }
});

document.addEventListener('fullscreenchange', updateFullscreenIcon);

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!elements.monitorModal.hidden) {
    closeMonitor();
    return;
  }
  if (!elements.buildingDetail.hidden) {
    sceneApi.clearSelection(false);
    showBuildingDetail(null);
  }
});

window.addEventListener('beforeunload', () => {
  sceneApi.dispose();
});
