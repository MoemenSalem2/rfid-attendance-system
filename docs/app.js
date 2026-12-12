/**
 * Client-side interaction controller for the RFID Attendance System walkthrough:
 * scenario simulation, accessible module tabs, nav highlight, and ambient canvas.
 */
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

  const scenarioButtons = document.querySelectorAll('.filter-btn[data-scenario]');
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
  const tabButtons = document.querySelectorAll('.filter-btn[role="tab"]');
  const tabPanels = document.querySelectorAll('.tab-panel[role="tabpanel"]');
  const navLinks = document.querySelectorAll('.navbar-link');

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

  function renderLogTable() {
    logCount.textContent = events.length + (events.length === 1 ? ' event' : ' events');
    simLogBody.innerHTML = '';

    if (events.length === 0) {
      const row = document.createElement('tr');
      row.id = 'sim-empty-row';
      const cell = document.createElement('td');
      cell.colSpan = 5;
      cell.className = 'empty-cell';
      cell.textContent = 'No simulated events yet. Trigger a request above to inspect live dashboard rows.';
      row.appendChild(cell);
      simLogBody.appendChild(row);
      return;
    }

    events.slice(0, 8).forEach(function (entry) {
      const tr = document.createElement('tr');
      [entry.time, entry.device, entry.endpoint, entry.subject, entry.outcome].forEach(function (val) {
        const td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });
      simLogBody.appendChild(tr);
    });
  }

  function buildOutcome(deviceName, rawUid) {
    const uid = (rawUid || '').trim() || 'USOS_RFID_101';
    const employee = DIRECTORY[uid];

    if (activeScenario === 'heartbeat') {
      return {
        done: 3,
        fail: null,
        badgeClass: 'status-ok',
        badgeText: 'HTTP 200 OK',
        summary: 'ESP32 telemetry persisted in Device table; connectionStatus remains ONLINE.',
        endpoint: '/devices/heartbeat',
        reqBody: {
          firmwareVersion: '1.0.0-ESP32',
          freeHeap: 214800,
          queueSize: 0,
          uptime: 1845,
          networkStatus: '-58 dBm (Wi-Fi)',
          cpuLoad: 12,
          temperature: 41,
        },
        resBody: { success: true, connectionStatus: 'ONLINE', alerts: [] },
        subject: 'Heap 214.8 KB | -58 dBm',
        outcome: '200 ONLINE',
      };
    }

    if (activeScenario === 'unknown' || !employee) {
      return {
        done: 2,
        fail: 3,
        badgeClass: 'status-err',
        badgeText: 'HTTP 404 REJECTED',
        summary: 'ApiKeyGuard succeeded, Prisma found no matching employee, and AttendanceEvent logged UNKNOWN_RFID.',
        endpoint: '/attendance',
        reqBody: { rfidUid: uid },
        resBody: {
          statusCode: 404,
          status: 'REJECTED',
          reason: 'UNKNOWN_RFID',
          message: 'RFID UID is not assigned to an active employee.',
        },
        subject: uid,
        outcome: '404 UNKNOWN_RFID',
      };
    }

    if (activeScenario === 'duplicate') {
      return {
        done: 2,
        fail: 3,
        badgeClass: 'status-warn',
        badgeText: 'HTTP 409 CONFLICT',
        summary: 'Duplicate scan protection blocked rapid re-tap inside cooldown while logging AttendanceEvent.',
        endpoint: '/attendance',
        reqBody: { rfidUid: uid },
        resBody: {
          statusCode: 409,
          status: 'REJECTED',
          reason: 'DUPLICATE_SCAN',
          employeeNumber: employee.number,
          message: 'Duplicate tap rejected within cooldown window.',
        },
        subject: employee.name + ' (' + employee.number + ')',
        outcome: '409 DUPLICATE_SCAN',
      };
    }

    return {
      done: 4,
      fail: null,
      badgeClass: 'status-ok',
      badgeText: 'HTTP 201 ACCEPTED',
      summary: 'Record persisted in PostgreSQL and AttendanceGateway emitted attendance_scan to Next.js/Electron clients.',
      endpoint: '/attendance',
      reqBody: { rfidUid: uid },
      resBody: {
        status: 'ACCEPTED',
        scanType: 'CHECK_IN',
        attendanceStatus: 'ON_TIME',
        employee: employee.name + ' (' + employee.number + ')',
        shift: employee.shift,
        wsEvent: 'attendance_scan',
      },
      subject: employee.name + ' (' + employee.number + ')',
      outcome: '201 CHECK_IN (ON_TIME)',
    };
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
      } else if (simRfid.value === 'UNKNOWN_TAG_999' || simRfid.value === 'TELEMETRY_ONLY' || !simRfid.value) {
        simRfid.value = 'USOS_RFID_101';
      }
      simRfid.disabled = activeScenario === 'heartbeat';
    });
  });

  simForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const deviceName = simDevice.value;
    const result = buildOutcome(deviceName, simRfid.value);

    setStages(result.done, result.fail);
    simStatusBadge.className = 'status-badge ' + result.badgeClass;
    simStatusBadge.textContent = result.badgeText;
    simSummary.textContent = result.summary;
    // Mask device credential in trace preview to mirror read-endpoint key hygiene.
    simReq.textContent = 'POST /api/v1' + result.endpoint + '\nX-API-KEY: dev_***\n' + JSON.stringify(result.reqBody, null, 2);
    simRes.textContent = JSON.stringify(result.resBody, null, 2);

    events.unshift({
      time: new Date().toISOString().slice(11, 19),
      device: deviceName,
      endpoint: result.endpoint,
      subject: result.subject,
      outcome: result.outcome,
    });
    renderLogTable();
  });

  simClear.addEventListener('click', function () {
    events.length = 0;
    setStages(0, null);
    simStatusBadge.className = 'status-badge status-idle';
    simStatusBadge.textContent = 'Ready';
    simSummary.textContent = 'Event log cleared. Select a preset and simulate another request.';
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

  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      navLinks.forEach(function (item) {
        item.classList.toggle('is-active', item === link);
      });
    });
  });

  function initConstellation() {
    const canvas = document.getElementById('constellation-bg');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    const nodes = [];

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 36; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
      });
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!reducedMotion) {
          a.x = (a.x + a.vx + width) % width;
          a.y = (a.y + a.vy + height) % height;
        }
        ctx.fillStyle = 'rgba(255, 193, 7, 0.25)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, 2.1, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 140) {
            ctx.strokeStyle = 'rgba(255, 193, 7, ' + (0.14 * (1 - dist / 140)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      if (!reducedMotion) {
        window.requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();
  }

  renderLogTable();
  initConstellation();
})();
