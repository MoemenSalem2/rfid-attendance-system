(function () {
  'use strict';

  const DIRECTORY = {
    USOS_RFID_101: { number: 'USOS-101', name: 'Piotr Kowalski', shift: 'FIXED 08:00-16:00' },
    USOS_RFID_102: { number: 'USOS-102', name: 'Anna Nowak', shift: 'FLEXIBLE (8h)' },
    USOS_RFID_103: { number: 'USOS-103', name: 'Marek Wisniewski', shift: 'ROTATING' },
    USOS_RFID_106: { number: 'USOS-106', name: 'Sample Staff Member', shift: 'FIXED 09:00-17:00' },
  };

  let activeScenario = 'checkin';
  const events = [];

  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const scenarioButtons = document.querySelectorAll('.btn-chip[data-scenario]');
  const simForm = document.getElementById('sim-form');
  const simDevice = document.getElementById('sim-device');
  const simRfid = document.getElementById('sim-rfid');
  const simClear = document.getElementById('sim-clear');
  const simStatusBadge = document.getElementById('sim-status-badge');
  const simSummary = document.getElementById('sim-summary');
  const simReq = document.getElementById('sim-req');
  const simRes = document.getElementById('sim-res');
  const simLogBody = document.getElementById('sim-log-body');
  const logCount = document.getElementById('log-count');
  const stagePills = document.querySelectorAll('.stage-pill[data-stage]');
  const tabButtons = document.querySelectorAll('.tab-btn[role="tab"]');
  const tabPanels = document.querySelectorAll('.tab-panel[role="tabpanel"]');

  function applyTheme(nextTheme) {
    root.setAttribute('data-theme', nextTheme);
    const isLight = nextTheme === 'light';
    themeBtn.textContent = isLight ? 'Dark theme' : 'Light theme';
    themeBtn.setAttribute('aria-pressed', String(isLight));
  }

  themeBtn.addEventListener('click', function () {
    const current = root.getAttribute('data-theme') || 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  function setStages(doneCount, failStage) {
    stagePills.forEach(function (pill) {
      const stage = Number(pill.getAttribute('data-stage'));
      pill.classList.remove('is-done', 'is-fail');
      if (failStage && stage === failStage) {
        pill.classList.add('is-fail');
      } else if (stage <= doneCount) {
        pill.classList.add('is-done');
      }
    });
  }

  scenarioButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeScenario = btn.getAttribute('data-scenario') || 'checkin';
      scenarioButtons.forEach(function (item) {
        item.classList.toggle('is-active', item === btn);
      });
      if (activeScenario === 'unknown') {
        simRfid.value = 'UNKNOWN_TAG_999';
      } else if (activeScenario === 'heartbeat') {
        simRfid.value = 'TELEMETRY_ONLY';
      } else if (!simRfid.value || simRfid.value === 'UNKNOWN_TAG_999' || simRfid.value === 'TELEMETRY_ONLY') {
        simRfid.value = 'USOS_RFID_101';
      }
      simRfid.disabled = activeScenario === 'heartbeat';
    });
  });

  function renderLogTable() {
    logCount.textContent = events.length + (events.length === 1 ? ' event' : ' events');
    simLogBody.innerHTML = '';

    if (events.length === 0) {
      const emptyRow = document.createElement('tr');
      emptyRow.id = 'sim-empty-row';
      const td = document.createElement('td');
      td.colSpan = 5;
      td.className = 'empty-cell';
      td.textContent = 'No simulated events yet. Trigger a request above to inspect live dashboard rows.';
      emptyRow.appendChild(td);
      simLogBody.appendChild(emptyRow);
      return;
    }

    events.slice(0, 8).forEach(function (ev) {
      const tr = document.createElement('tr');
      [ev.time, ev.device, ev.endpoint, ev.subject, ev.outcome].forEach(function (cellText) {
        const td = document.createElement('td');
        td.textContent = cellText;
        tr.appendChild(td);
      });
      simLogBody.appendChild(tr);
    });
  }

  function simulateRequest(deviceName, rawUid) {
    const uid = (rawUid || '').trim() || 'USOS_RFID_101';
    const timestamp = new Date().toISOString().slice(11, 19);
    const employee = DIRECTORY[uid];

    if (activeScenario === 'heartbeat') {
      const reqPayload = {
        firmwareVersion: '1.0.0-ESP32',
        freeHeap: 214800,
        queueSize: 0,
        uptime: 1845,
        networkStatus: '-58 dBm (Wi-Fi)',
        cpuLoad: 12,
        temperature: 41,
      };
      const resPayload = { success: true, connectionStatus: 'ONLINE', alerts: [] };
      setStages(3, null);
      simStatusBadge.className = 'status-badge status-ok';
      simStatusBadge.textContent = 'HTTP 200 OK';
      simSummary.textContent = 'ESP32 telemetry persisted in Device table; connectionStatus remains ONLINE.';
      simReq.textContent = 'POST /api/v1/devices/heartbeat\nX-API-KEY: dev_***\n' + JSON.stringify(reqPayload, null, 2);
      simRes.textContent = JSON.stringify(resPayload, null, 2);
      events.unshift({
        time: timestamp,
        device: deviceName,
        endpoint: '/devices/heartbeat',
        subject: 'Heap 214.8 KB | -58 dBm',
        outcome: '200 ONLINE',
      });
      renderLogTable();
      return;
    }

    simReq.textContent = 'POST /api/v1/attendance\nX-API-KEY: dev_***\n' + JSON.stringify({ rfidUid: uid }, null, 2);

    if (activeScenario === 'unknown' || !employee) {
      const errRes = {
        statusCode: 404,
        status: 'REJECTED',
        reason: 'UNKNOWN_RFID',
        message: 'RFID UID is not assigned to an active employee.',
      };
      setStages(2, 3);
      simStatusBadge.className = 'status-badge status-err';
      simStatusBadge.textContent = 'HTTP 404 REJECTED';
      simSummary.textContent = 'ApiKeyGuard succeeded, Prisma lookup found no employee match, and AttendanceEvent recorded UNKNOWN_RFID.';
      simRes.textContent = JSON.stringify(errRes, null, 2);
      events.unshift({
        time: timestamp,
        device: deviceName,
        endpoint: '/attendance',
        subject: uid,
        outcome: '404 UNKNOWN_RFID',
      });
      renderLogTable();
      return;
    }

    if (activeScenario === 'duplicate') {
      const dupRes = {
        statusCode: 409,
        status: 'REJECTED',
        reason: 'DUPLICATE_SCAN',
        employeeNumber: employee.number,
        message: 'Duplicate tap rejected within cooldown window.',
      };
      setStages(2, 3);
      simStatusBadge.className = 'status-badge status-warn';
      simStatusBadge.textContent = 'HTTP 409 CONFLICT';
      simSummary.textContent = 'Duplicate scan protection blocked rapid double check-in while logging the rejected AttendanceEvent.';
      simRes.textContent = JSON.stringify(dupRes, null, 2);
      events.unshift({
        time: timestamp,
        device: deviceName,
        endpoint: '/attendance',
        subject: employee.name + ' (' + employee.number + ')',
        outcome: '409 DUPLICATE_SCAN',
      });
      renderLogTable();
      return;
    }

    const okRes = {
      status: 'ACCEPTED',
      scanType: 'CHECK_IN',
      attendanceStatus: 'ON_TIME',
      employee: employee.name + ' (' + employee.number + ')',
      shift: employee.shift,
      wsEvent: 'attendance_scan',
    };
    setStages(4, null);
    simStatusBadge.className = 'status-badge status-ok';
    simStatusBadge.textContent = 'HTTP 201 ACCEPTED';
    simSummary.textContent = 'Record persisted in PostgreSQL and AttendanceGateway emitted attendance_scan to connected Next.js/Electron clients.';
    simRes.textContent = JSON.stringify(okRes, null, 2);
    events.unshift({
      time: timestamp,
      device: deviceName,
      endpoint: '/attendance',
      subject: employee.name + ' (' + employee.number + ')',
      outcome: '201 CHECK_IN (ON_TIME)',
    });
    renderLogTable();
  }

  simForm.addEventListener('submit', function (event) {
    event.preventDefault();
    simulateRequest(simDevice.value, simRfid.value);
  });

  simClear.addEventListener('click', function () {
    events.length = 0;
    setStages(0, null);
    simStatusBadge.className = 'status-badge status-idle';
    simStatusBadge.textContent = 'Ready';
    simSummary.textContent = 'Event log cleared. Select a scenario and run another request.';
    simRes.textContent = 'Waiting for simulated event...';
    renderLogTable();
  });

  function activateTab(selectedBtn) {
    const targetId = selectedBtn.getAttribute('aria-controls');
    tabButtons.forEach(function (btn) {
      const active = btn === selectedBtn;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    tabPanels.forEach(function (panel) {
      panel.hidden = panel.id !== targetId;
    });
  }

  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      activateTab(btn);
    });
    btn.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') {
        const next = tabButtons[(idx + 1) % tabButtons.length];
        next.focus();
        activateTab(next);
      } else if (event.key === 'ArrowLeft') {
        const prev = tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length];
        prev.focus();
        activateTab(prev);
      }
    });
  });

  renderLogTable();
})();
