const { PrismaClient, UserRole } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const API_URL = 'http://localhost:3001/api/v1';
const WEB_URL = 'http://localhost:3000';

async function runVerification() {
  const results = [];
  const report = (name, passed, details = '') => {
    results.push({ name, passed, details });
    console.log(`${passed ? '✅ PASS' : '❌ FAIL'}: ${name} ${details ? '(' + details + ')' : ''}`);
  };

  console.log('\n=== STARTING FULL LOCAL E2E VERIFICATION ===\n');

  try {
    // 1. API Health endpoint
    try {
      const res = await fetch(`${API_URL}/health`);
      const data = await res.json();
      const ok = res.status === 200 && data.status === 'ready' && data.database === 'connected';
      report('API Health Endpoint', ok, `Status: ${data.status}, DB: ${data.database}`);
    } catch (e) {
      report('API Health Endpoint', false, e.message);
    }

    // Ensure Admin account exists for test
    const TEST_ADMIN_PASSWORD = 'local_test_admin_pass_only';
    let adminUser = await prisma.user.findFirst({ where: { role: UserRole.ADMIN } });
    const hash = await bcrypt.hash(TEST_ADMIN_PASSWORD, 10);
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          username: 'admin',
          email: 'admin@university.edu',
          passwordHash: hash,
          role: UserRole.ADMIN,
        },
      });
    } else {
      await prisma.user.update({
        where: { id: adminUser.id },
        data: { passwordHash: hash },
      });
    }

    // 2. Admin Login
    let adminCookie = '';
    let adminToken = '';
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'admin',
          password: TEST_ADMIN_PASSWORD,
        }),
      });
      const data = await res.json();
      adminToken = data.accessToken;
      const setCookie = res.headers.get('set-cookie');
      if (setCookie) {
        adminCookie = setCookie.split(';')[0];
      }
      report('Admin Login', (res.status === 200 || res.status === 201) && !!adminToken, `Token: ${adminToken ? adminToken.substring(0, 15) + '...' : 'none'}`);
    } catch (e) {
      report('Admin Login', false, e.message);
    }

    // Enable Employee Portal via Admin Settings API
    try {
      await fetch(`${API_URL}/settings/SELF_SERVICE_PORTAL_ENABLED`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ value: 'true' }),
      });
    } catch (e) {
      console.warn('Could not set portal setting via API:', e.message);
    }

    // 3. Auth Cookie and /auth/me
    try {
      const res = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Cookie: adminCookie,
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = await res.json();
      const ok = res.status === 200 && data.username === 'admin' && data.role === 'ADMIN';
      report('Auth /auth/me', ok, `User: ${data.username}, Role: ${data.role}`);
    } catch (e) {
      report('Auth /auth/me', false, e.message);
    }

    // 4. Dashboard metrics load after login
    try {
      const res = await fetch(`${API_URL}/dashboard/summary`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      report('Dashboard Summary API', res.status === 200, `Active Employees: ${data.activeEmployees}`);
    } catch (e) {
      report('Dashboard Summary API', false, e.message);
    }

    // 5. Employees page loads for ADMIN/HR
    let employees = [];
    try {
      const res = await fetch(`${API_URL}/employees`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const json = await res.json();
      employees = json.data || [];
      report('Employees List for ADMIN', res.status === 200 && employees.length > 0, `Total employees: ${employees.length}`);
    } catch (e) {
      report('Employees List for ADMIN', false, e.message);
    }

    // 6. Setup Employee User for testing
    const emp1 = employees[0];
    const emp2 = employees[1];
    let employeeToken = '';
    let employeeCookie = '';

    if (emp1 && emp2) {
      const empPass = 'employee_pass_123';
      const empHash = await bcrypt.hash(empPass, 10);
      let empUser = await prisma.user.findFirst({ where: { username: emp1.employeeNumber } });
      if (!empUser) {
        empUser = await prisma.user.create({
          data: {
            username: emp1.employeeNumber,
            email: emp1.email || `${emp1.employeeNumber}@university.edu`,
            passwordHash: empHash,
            role: UserRole.EMPLOYEE,
          },
        });
      } else {
        await prisma.user.update({
          where: { id: empUser.id },
          data: { passwordHash: empHash, role: UserRole.EMPLOYEE },
        });
      }
      await prisma.employee.update({
        where: { id: emp1.id },
        data: { userId: empUser.id },
      });

      // Login as employee
      const loginRes = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: emp1.employeeNumber,
          password: empPass,
        }),
      });
      const loginData = await loginRes.json();
      employeeToken = loginData.accessToken;
      const setCookie = loginRes.headers.get('set-cookie');
      if (setCookie) employeeCookie = setCookie.split(';')[0];

      // 6a. Employee access own profile via /employees/me
      try {
        const meRes = await fetch(`${API_URL}/employees/me`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        const meData = await meRes.json();
        report('Employee /employees/me', meRes.status === 200 && meData.id === emp1.id, `Resolved to ${meData.employeeNumber}`);
      } catch (e) {
        report('Employee /employees/me', false, e.message);
      }

      // 6b. Employee access own history via /employees/me/history
      try {
        const histRes = await fetch(`${API_URL}/employees/me/history`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        const histData = await histRes.json();
        report('Employee /employees/me/history', histRes.status === 200, `History records: ${histData.total}`);
      } catch (e) {
        report('Employee /employees/me/history', false, e.message);
      }

      // 6c. Employee access own profile by ID
      try {
        const ownRes = await fetch(`${API_URL}/employees/${emp1.id}`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        const ownData = await ownRes.json();
        report('Employee access own ID', ownRes.status === 200 && ownData.id === emp1.id, `ID: ${emp1.id}`);
      } catch (e) {
        report('Employee access own ID', false, e.message);
      }

      // 6d. Employee CANNOT access another employee's profile by ID (expect 403)
      try {
        const otherRes = await fetch(`${API_URL}/employees/${emp2.id}`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        report('EMPLOYEE forbidden from other profile', otherRes.status === 403, `HTTP ${otherRes.status}`);
      } catch (e) {
        report('EMPLOYEE forbidden from other profile', false, e.message);
      }

      // 6e. Employee CANNOT access another employee's history by ID (expect 403)
      try {
        const otherHistRes = await fetch(`${API_URL}/employees/${emp2.id}/history`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        report('EMPLOYEE forbidden from other history', otherHistRes.status === 403, `HTTP ${otherHistRes.status}`);
      } catch (e) {
        report('EMPLOYEE forbidden from other history', false, e.message);
      }

      // 6f. Employee CANNOT access another employee's attendance records (expect 403)
      try {
        const otherRecRes = await fetch(`${API_URL}/attendance-records/${emp2.id}`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        report('EMPLOYEE forbidden from other attendance-records', otherRecRes.status === 403, `HTTP ${otherRecRes.status}`);
      } catch (e) {
        report('EMPLOYEE forbidden from other attendance-records', false, e.message);
      }

      // 6g. Employee CANNOT access full employee list (expect 403)
      try {
        const listRes = await fetch(`${API_URL}/employees`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        report('EMPLOYEE forbidden from employee roster', listRes.status === 403, `HTTP ${listRes.status}`);
      } catch (e) {
        report('EMPLOYEE forbidden from employee roster', false, e.message);
      }

      // 6h. Employee CANNOT access audit logs (expect 403)
      try {
        const auditRes = await fetch(`${API_URL}/audit/rejected-scans`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        report('EMPLOYEE forbidden from audit logs', auditRes.status === 403, `HTTP ${auditRes.status}`);
      } catch (e) {
        report('EMPLOYEE forbidden from audit logs', false, e.message);
      }
    }

    // 7. RFID Simulator & Scan submission with API Key
    try {
      const scanRes = await fetch(`${API_URL}/attendance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'DEVICE_SECRET_MAIN_001',
        },
        body: JSON.stringify({
          rfidUid: '50D24545A',
          timestamp: new Date().toISOString(),
        }),
      });
      const scanData = await scanRes.json();
      report('RFID Scan Submission with valid API Key', scanRes.status === 201 || scanRes.status === 200, `Event status: ${scanData.status}`);
    } catch (e) {
      report('RFID Scan Submission with valid API Key', false, e.message);
    }

    // Scan with invalid API Key (expect 401)
    try {
      const badScanRes = await fetch(`${API_URL}/attendance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'WRONG_INVALID_KEY',
        },
        body: JSON.stringify({
          rfidUid: '50D24545A',
          timestamp: new Date().toISOString(),
        }),
      });
      report('RFID Scan with invalid API Key rejected', badScanRes.status === 401, `HTTP ${badScanRes.status}`);
    } catch (e) {
      report('RFID Scan with invalid API Key rejected', false, e.message);
    }

    // 8. Device Admin page privacy - Verify apiKey is NOT exposed
    try {
      const devRes = await fetch(`${API_URL}/devices`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const devices = await devRes.json();
      const hasLeakedKey = Array.isArray(devices) && devices.some(d => d.apiKey !== undefined);
      report('Device Admin API hides apiKey', !hasLeakedKey && devices.length > 0, `Inspected ${devices.length} devices - zero apiKey leaks`);
    } catch (e) {
      report('Device Admin API hides apiKey', false, e.message);
    }

    // 9. OTA Upload Authorization
    // 9a. OTA upload unauthenticated (expect 401)
    try {
      const unauthOta = await fetch(`${API_URL}/ota/upload`, { method: 'POST' });
      report('OTA upload unauthenticated rejected', unauthOta.status === 401, `HTTP ${unauthOta.status}`);
    } catch (e) {
      report('OTA upload unauthenticated rejected', false, e.message);
    }

    // 9b. OTA upload as EMPLOYEE (expect 403)
    if (employeeToken) {
      try {
        const empOta = await fetch(`${API_URL}/ota/upload`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${employeeToken}` },
        });
        report('OTA upload by EMPLOYEE rejected', empOta.status === 403, `HTTP ${empOta.status}`);
      } catch (e) {
        report('OTA upload by EMPLOYEE rejected', false, e.message);
      }
    }

    // 9c. OTA upload as ADMIN with valid firmware binary
    try {
      const formData = new FormData();
      const fileBlob = new Blob([Buffer.from('FAKE_ESP32_FIRMWARE_BINARY_DATA')], { type: 'application/octet-stream' });
      formData.append('file', fileBlob, 'firmware.bin');
      formData.append('version', '2.1.0');

      const otaRes = await fetch(`${API_URL}/ota/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: formData,
      });
      const otaData = await otaRes.json();
      report('OTA upload by ADMIN with valid .bin', otaRes.status === 201 || otaRes.status === 200, `Version: ${otaData.version}`);
    } catch (e) {
      report('OTA upload by ADMIN with valid .bin', false, e.message);
    }

    // 10. Unauthenticated requests to protected routes return 401
    const protectedEndpoints = ['/employees', '/attendance-records', '/devices', '/audit/rejected-scans', '/shifts'];
    for (const ep of protectedEndpoints) {
      try {
        const res = await fetch(`${API_URL}${ep}`);
        report(`Unauthenticated 401 on ${ep}`, res.status === 401, `HTTP ${res.status}`);
      } catch (e) {
        report(`Unauthenticated 401 on ${ep}`, false, e.message);
      }
    }

    // 11. Frontend Web Pages check
    const pages = ['/', '/login', '/dashboard', '/employees', '/rfid-simulator', '/reports'];
    for (const page of pages) {
      try {
        const pageRes = await fetch(`${WEB_URL}${page}`);
        report(`Dashboard page ${page} loads`, pageRes.status === 200, `HTTP ${pageRes.status}`);
      } catch (e) {
        report(`Dashboard page ${page} loads`, false, e.message);
      }
    }

  } catch (err) {
    console.error('Fatal error during verification:', err);
  } finally {
    await prisma.$disconnect();
    const passedCount = results.filter(r => r.passed).length;
    console.log(`\n=== VERIFICATION COMPLETE: ${passedCount}/${results.length} PASSED ===\n`);
  }
}

runVerification();
