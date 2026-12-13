import type { KosDataset } from '../src/types/kas';
import {
  getOrSeedDataset,
  getSql,
  getStoredAdminPinHash,
  saveDatasetRecord,
} from './_db.js';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

export async function GET() {
  try {
    const sql = getSql();
    const record = await getOrSeedDataset(sql);
    return Response.json(record, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error('GET /api/kas failed:', err);
    return Response.json(
      { error: 'Gagal memuat data kas dari server.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const pinHashHeader = (request.headers.get('x-admin-pin-hash') ?? '')
      .trim()
      .toLowerCase();

    if (!/^[a-f0-9]{64}$/.test(pinHashHeader)) {
      return Response.json(
        { error: 'Otorisasi Bendahara tidak valid atau sesi berakhir.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const sql = getSql();
    const expectedHash = await getStoredAdminPinHash(sql);

    if (pinHashHeader !== expectedHash) {
      return Response.json(
        { error: 'PIN Bendahara tidak cocok. Silakan login ulang.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const body = (await request.json()) as { dataset?: KosDataset };
    const incoming = body?.dataset;

    if (
      !incoming ||
      !Array.isArray(incoming.members) ||
      !Array.isArray(incoming.transactions)
    ) {
      return Response.json(
        { error: 'Format dataset tidak valid.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const saved = await saveDatasetRecord(sql, incoming);
    return Response.json(saved, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error('PUT /api/kas failed:', err);
    return Response.json(
      { error: 'Gagal menyimpan perubahan ke database cloud.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
