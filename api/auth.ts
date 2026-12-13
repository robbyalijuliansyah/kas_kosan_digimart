import {
  getSql,
  getStoredAdminPinHash,
  setStoredAdminPinHash,
} from './_db.js';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

interface AuthBody {
  action?: 'verify' | 'change';
  pinHash?: string;
  currentPinHash?: string;
  newPinHash?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AuthBody;
    const sql = getSql();
    const storedHash = await getStoredAdminPinHash(sql);

    if (body.action === 'change') {
      const current = (body.currentPinHash ?? '').trim().toLowerCase();
      const next = (body.newPinHash ?? '').trim().toLowerCase();

      if (!/^[a-f0-9]{64}$/.test(current) || current !== storedHash) {
        return Response.json(
          { ok: false, error: 'PIN saat ini tidak sesuai.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      if (!/^[a-f0-9]{64}$/.test(next)) {
        return Response.json(
          { ok: false, error: 'Format hash PIN baru tidak valid.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      await setStoredAdminPinHash(sql, next);
      return Response.json({ ok: true }, { headers: NO_STORE_HEADERS });
    }

    const pinHash = (body.pinHash ?? '').trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(pinHash) || pinHash !== storedHash) {
      return Response.json(
        { ok: false, error: 'PIN Bendahara salah. Silakan coba lagi.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    return Response.json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error('POST /api/auth failed:', err);
    return Response.json(
      { ok: false, error: 'Gagal memverifikasi PIN ke server.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
