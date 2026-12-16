import fs from "node:fs";
import path from "node:path";

/**
 * Load key=value pairs from .env.local or .env into process.env if not already set.
 */
function loadEnvFile() {
  for (const file of [".env.local", ".env"]) {
    const filePath = path.resolve(process.cwd(), file);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvFile();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.\n" +
      "Add SUPABASE_SERVICE_ROLE_KEY to .env.local, or run supabase/schema.sql and supabase/seed.sql in the Supabase SQL Editor."
  );
  process.exit(1);
}

const DEV_EMAIL = process.env.DEV_USER_EMAIL || "dev@alshifa.pk";
const DEV_PASSWORD = process.env.DEV_USER_PASSWORD || "DevPass123!";

const headers = {
  apikey: SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
  "Content-Type": "application/json",
};

async function getOrCreateDevUser() {
  // List users and check if DEV_EMAIL already exists
  const listRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=100`, {
    headers,
  });
  if (!listRes.ok) {
    throw new Error(`Failed to list auth users: ${listRes.status} ${await listRes.text()}`);
  }
  const listData = await listRes.json();
  const existing = listData.users?.find((u) => u.email === DEV_EMAIL);
  if (existing) {
    console.log(`Using existing dev user: ${DEV_EMAIL} (${existing.id})`);
    return existing.id;
  }

  const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      email: DEV_EMAIL,
      password: DEV_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: "Usman Tariq" },
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Failed to create dev user: ${createRes.status} ${await createRes.text()}`);
  }
  const created = await createRes.json();
  console.log(`Created dev user: ${DEV_EMAIL} / ${DEV_PASSWORD} (${created.id})`);
  return created.id;
}

async function upsert(table, rows, onConflict = "id") {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: "POST",
    headers: {
      ...headers,
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    throw new Error(`Failed upserting ${table}: ${res.status} ${await res.text()}`);
  }
  console.log(`Seeded ${table} (${rows.length} row${rows.length === 1 ? "" : "s"})`);
}

async function main() {
  const userId = await getOrCreateDevUser();
  const now = new Date().toISOString();
  const expirySoon = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const pharmacyId = "11111111-1111-4111-8111-111111111111";
  const sup1Id = "22222222-2222-4222-8222-222222222201";
  const sup2Id = "22222222-2222-4222-8222-222222222202";

  const med1Id = "33333333-3333-4333-8333-333333333301";
  const med2Id = "33333333-3333-4333-8333-333333333302";
  const med3Id = "33333333-3333-4333-8333-333333333303";
  const med4Id = "33333333-3333-4333-8333-333333333304";
  const med5Id = "33333333-3333-4333-8333-333333333305";

  const batch1Id = "44444444-4444-4444-8444-444444444401";
  const batch2Id = "44444444-4444-4444-8444-444444444402";
  const batch3Id = "44444444-4444-4444-8444-444444444403";
  const batch4Id = "44444444-4444-4444-8444-444444444404";
  const batch5Id = "44444444-4444-4444-8444-444444444405";

  const cust1Id = "55555555-5555-4555-8555-555555555501";
  const cust2Id = "55555555-5555-4555-8555-555555555502";
  const sale1Id = "66666666-6666-4666-8666-666666666601";

  await upsert("pharmacies", [
    {
      id: pharmacyId,
      name: "Al-Shifa Pharmacy",
      license_number: "LIC-PB-LHR-001",
      address: "Plot 42, Main Boulevard, Gulberg III",
      city: "Lahore",
      state: "Punjab",
      pincode: "54660",
      phone: "+92-300-4123456",
      email: "contact@alshifa.pk",
      gst_number: "NTN-4123456-7",
      owner_id: userId,
      subscription_plan: "pro",
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ]);

  await upsert("profiles", [
    {
      id: userId,
      full_name: "Usman Tariq",
      email: DEV_EMAIL,
      default_pharmacy_id: pharmacyId,
      created_at: now,
      updated_at: now,
    },
  ]);

  await upsert(
    "pharmacy_members",
    [
      {
        pharmacy_id: pharmacyId,
        user_id: userId,
        role: "owner",
        is_active: true,
        joined_at: now,
      },
    ],
    "pharmacy_id,user_id"
  );

  await upsert("suppliers", [
    {
      id: sup1Id,
      pharmacy_id: pharmacyId,
      name: "Getz Pharma Distributors",
      contact_person: "Bilal Siddiqui",
      phone: "+92-321-8201122",
      email: "orders@getzdist.pk",
      address: "Korangi Industrial Area, Karachi",
      gst_number: "NTN-7011223-4",
      created_at: now,
      updated_at: now,
    },
    {
      id: sup2Id,
      pharmacy_id: pharmacyId,
      name: "Searle Healthcare Supply",
      contact_person: "Kamran Qureshi",
      phone: "+92-301-4556677",
      email: "supply@searle.pk",
      address: "Sundar Industrial Estate, Lahore",
      gst_number: "NTN-8099887-1",
      created_at: now,
      updated_at: now,
    },
  ]);

  await upsert("medicines", [
    {
      id: med1Id,
      name: "Panadol 500mg",
      generic_name: "Paracetamol",
      brand_names: "Panadol, Calpol",
      manufacturer: "GSK Pakistan",
      category: "Analgesic",
      strength: "500mg",
      pack_size: "10 Tablets",
      barcode: "8964000100011",
      requires_prescription: false,
      unit_type: "strip",
      medicine_group: "Pain & Fever",
      is_active: true,
      is_otc: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: med2Id,
      name: "Augmentin 625mg",
      generic_name: "Amoxicillin + Clavulanic Acid",
      brand_names: "Augmentin, Calamox",
      manufacturer: "GSK Pakistan",
      category: "Antibiotic",
      strength: "625mg",
      pack_size: "6 Tablets",
      barcode: "8964000100028",
      requires_prescription: true,
      unit_type: "strip",
      medicine_group: "Antibiotics",
      is_active: true,
      is_otc: false,
      created_at: now,
      updated_at: now,
    },
    {
      id: med3Id,
      name: "Risek 20mg",
      generic_name: "Omeprazole",
      brand_names: "Risek, Losec",
      manufacturer: "Getz Pharma",
      category: "Antacid",
      strength: "20mg",
      pack_size: "14 Capsules",
      barcode: "8964000100035",
      requires_prescription: false,
      unit_type: "strip",
      medicine_group: "Gastrointestinal",
      is_active: true,
      is_otc: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: med4Id,
      name: "Flagyl 400mg",
      generic_name: "Metronidazole",
      brand_names: "Flagyl, Metro",
      manufacturer: "Sanofi Pakistan",
      category: "Antibiotic",
      strength: "400mg",
      pack_size: "10 Tablets",
      barcode: "8964000100042",
      requires_prescription: true,
      unit_type: "strip",
      medicine_group: "Antibiotics",
      is_active: true,
      is_otc: false,
      created_at: now,
      updated_at: now,
    },
    {
      id: med5Id,
      name: "Arinac Forte",
      generic_name: "Ibuprofen + Pseudoephedrine",
      brand_names: "Arinac Forte",
      manufacturer: "Abbott Pakistan",
      category: "Decongestant",
      strength: "400mg/60mg",
      pack_size: "10 Tablets",
      barcode: "8964000100059",
      requires_prescription: false,
      unit_type: "strip",
      medicine_group: "Cold & Flu",
      is_active: true,
      is_otc: true,
      created_at: now,
      updated_at: now,
    },
  ]);

  await upsert(
    "pharmacy_medicines",
    [
      {
        pharmacy_id: pharmacyId,
        medicine_id: med1Id,
        mrp: 45,
        price_range_min: 40,
        price_range_max: 45,
        stock_quantity: 150,
        reorder_level: 30,
        storage_conditions: "Store below 25°C",
        is_available: true,
        created_at: now,
        updated_at: now,
      },
      {
        pharmacy_id: pharmacyId,
        medicine_id: med2Id,
        mrp: 420,
        price_range_min: 395,
        price_range_max: 420,
        stock_quantity: 45,
        reorder_level: 15,
        storage_conditions: "Store in dry place",
        is_available: true,
        created_at: now,
        updated_at: now,
      },
      {
        pharmacy_id: pharmacyId,
        medicine_id: med3Id,
        mrp: 310,
        price_range_min: 290,
        price_range_max: 310,
        stock_quantity: 70,
        reorder_level: 20,
        storage_conditions: "Store below 25°C",
        is_available: true,
        created_at: now,
        updated_at: now,
      },
      {
        pharmacy_id: pharmacyId,
        medicine_id: med4Id,
        mrp: 85,
        price_range_min: 78,
        price_range_max: 85,
        stock_quantity: 90,
        reorder_level: 25,
        storage_conditions: "Protect from light",
        is_available: true,
        created_at: now,
        updated_at: now,
      },
      {
        pharmacy_id: pharmacyId,
        medicine_id: med5Id,
        mrp: 130,
        price_range_min: 120,
        price_range_max: 130,
        stock_quantity: 8,
        reorder_level: 20,
        storage_conditions: "Store below 30°C",
        is_available: true,
        created_at: now,
        updated_at: now,
      },
    ],
    "pharmacy_id,medicine_id"
  );

  await upsert("medicine_batches", [
    {
      id: batch1Id,
      pharmacy_id: pharmacyId,
      medicine_id: med1Id,
      supplier_id: sup1Id,
      batch_number: "PK-PAN-2601",
      manufacture_date: "2026-01-15",
      expiry_date: "2028-06-30",
      mrp: 45,
      purchase_price: 32,
      selling_price: 43,
      quantity: 150,
      available_quantity: 146,
      gst_percentage: 0,
      created_at: now,
      updated_at: now,
    },
    {
      id: batch2Id,
      pharmacy_id: pharmacyId,
      medicine_id: med2Id,
      supplier_id: sup1Id,
      batch_number: "PK-AUG-2602",
      manufacture_date: "2026-02-10",
      expiry_date: "2027-11-30",
      mrp: 420,
      purchase_price: 330,
      selling_price: 410,
      quantity: 45,
      available_quantity: 45,
      gst_percentage: 0,
      created_at: now,
      updated_at: now,
    },
    {
      id: batch3Id,
      pharmacy_id: pharmacyId,
      medicine_id: med3Id,
      supplier_id: sup1Id,
      batch_number: "PK-RIS-2509",
      manufacture_date: "2025-09-01",
      expiry_date: expirySoon,
      mrp: 310,
      purchase_price: 240,
      selling_price: 300,
      quantity: 70,
      available_quantity: 70,
      gst_percentage: 0,
      created_at: now,
      updated_at: now,
    },
    {
      id: batch4Id,
      pharmacy_id: pharmacyId,
      medicine_id: med4Id,
      supplier_id: sup2Id,
      batch_number: "PK-FLG-2603",
      manufacture_date: "2026-03-01",
      expiry_date: "2028-03-01",
      mrp: 85,
      purchase_price: 62,
      selling_price: 82,
      quantity: 90,
      available_quantity: 90,
      gst_percentage: 0,
      created_at: now,
      updated_at: now,
    },
    {
      id: batch5Id,
      pharmacy_id: pharmacyId,
      medicine_id: med5Id,
      supplier_id: sup2Id,
      batch_number: "PK-ARN-2601",
      manufacture_date: "2026-01-20",
      expiry_date: "2027-09-15",
      mrp: 130,
      purchase_price: 95,
      selling_price: 125,
      quantity: 8,
      available_quantity: 8,
      gst_percentage: 0,
      created_at: now,
      updated_at: now,
    },
  ]);

  await upsert("customers", [
    {
      id: cust1Id,
      pharmacy_id: pharmacyId,
      name: "Ahmed Raza",
      phone: "+92-321-5550192",
      email: "ahmed.raza@example.pk",
      address: "House 14, Block C, Model Town, Lahore",
      created_at: now,
      updated_at: now,
    },
    {
      id: cust2Id,
      pharmacy_id: pharmacyId,
      name: "Fatima Noor",
      phone: "+92-333-5550148",
      email: "fatima.noor@example.pk",
      address: "Flat 5B, Clifton Block 4, Karachi",
      created_at: now,
      updated_at: now,
    },
  ]);

  await upsert("sales", [
    {
      id: sale1Id,
      pharmacy_id: pharmacyId,
      invoice_number: "INV-PK-0001",
      customer_id: cust1Id,
      user_id: userId,
      total_amount: 172,
      discount_amount: 0,
      tax_amount: 0,
      net_amount: 172,
      payment_method: "cash",
      payment_status: "paid",
      created_at: now,
      updated_at: now,
    },
  ]);

  await upsert("sale_items", [
    {
      id: "77777777-7777-4777-8777-777777777701",
      sale_id: sale1Id,
      pharmacy_id: pharmacyId,
      medicine_batch_id: batch1Id,
      medicine_name: "Panadol 500mg",
      batch_number: "PK-PAN-2601",
      quantity: 4,
      unit_price: 43,
      discount: 0,
      gst_percentage: 0,
      gst_amount: 0,
      total_price: 172,
      created_at: now,
    },
  ]);

  await upsert("expiry_alerts", [
    {
      id: "88888888-8888-4888-8888-888888888801",
      pharmacy_id: pharmacyId,
      medicine_batch_id: batch3Id,
      alert_type: "30_days",
      is_acknowledged: false,
      created_at: now,
    },
  ]);

  await upsert("stock_alerts", [
    {
      id: "99999999-9999-4999-8999-999999999901",
      pharmacy_id: pharmacyId,
      medicine_id: med5Id,
      current_stock: 8,
      reorder_level: 20,
      is_resolved: false,
      created_at: now,
    },
  ]);

  console.log(`\nDone! Sign in at http://localhost:3000/login with:\n  Email: ${DEV_EMAIL}\n  Password: ${DEV_PASSWORD}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
