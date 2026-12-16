-- NexPharm Pakistani (PK) Test Seed Data
-- Run AFTER supabase/schema.sql and AFTER creating at least 1 user in Authentication -> Users.

DO $$
DECLARE
  v_user_id uuid;
  v_user_email text;
  v_now timestamptz := now();

  v_pharmacy_id uuid := '11111111-1111-4111-8111-111111111111';

  v_sup1_id uuid := '22222222-2222-4222-8222-222222222201';
  v_sup2_id uuid := '22222222-2222-4222-8222-222222222202';

  v_med1_id uuid := '33333333-3333-4333-8333-333333333301';
  v_med2_id uuid := '33333333-3333-4333-8333-333333333302';
  v_med3_id uuid := '33333333-3333-4333-8333-333333333303';
  v_med4_id uuid := '33333333-3333-4333-8333-333333333304';
  v_med5_id uuid := '33333333-3333-4333-8333-333333333305';

  v_batch1_id uuid := '44444444-4444-4444-8444-444444444401';
  v_batch2_id uuid := '44444444-4444-4444-8444-444444444402';
  v_batch3_id uuid := '44444444-4444-4444-8444-444444444403';
  v_batch4_id uuid := '44444444-4444-4444-8444-444444444404';
  v_batch5_id uuid := '44444444-4444-4444-8444-444444444405';

  v_cust1_id uuid := '55555555-5555-4555-8555-555555555501';
  v_cust2_id uuid := '55555555-5555-4555-8555-555555555502';

  v_sale1_id uuid := '66666666-6666-4666-8666-666666666601';
BEGIN
  -- Pick the most recently created Auth user
  SELECT id, email INTO v_user_id, v_user_email
  FROM auth.users
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No user found in auth.users. Create a user in Authentication -> Users first.';
  END IF;

  -- 1. Pharmacy (Lahore, Pakistan)
  INSERT INTO public.pharmacies (
    id, name, license_number, address, city, state, pincode,
    phone, email, gst_number, owner_id, subscription_plan, is_active, created_at, updated_at
  ) VALUES (
    v_pharmacy_id, 'Al-Shifa Pharmacy', 'LIC-PB-LHR-001', 'Plot 42, Main Boulevard, Gulberg III',
    'Lahore', 'Punjab', '54660', '+92-300-4123456', 'contact@alshifa.pk', 'NTN-4123456-7',
    v_user_id, 'pro', true, v_now, v_now
  )
  ON CONFLICT (id) DO NOTHING;

  -- 2. Profile
  INSERT INTO public.profiles (id, full_name, email, default_pharmacy_id, created_at, updated_at)
  VALUES (v_user_id, 'Usman Tariq', COALESCE(v_user_email, 'dev@alshifa.pk'), v_pharmacy_id, v_now, v_now)
  ON CONFLICT (id) DO UPDATE SET default_pharmacy_id = v_pharmacy_id;

  -- 3. Pharmacy Member
  INSERT INTO public.pharmacy_members (id, pharmacy_id, user_id, role, is_active, joined_at)
  VALUES (gen_random_uuid(), v_pharmacy_id, v_user_id, 'owner', true, v_now)
  ON CONFLICT (pharmacy_id, user_id) DO NOTHING;

  -- 4. Suppliers (Pakistan)
  INSERT INTO public.suppliers (
    id, pharmacy_id, name, contact_person, phone, email, address, gst_number, created_at, updated_at
  ) VALUES
    (v_sup1_id, v_pharmacy_id, 'Getz Pharma Distributors', 'Bilal Siddiqui', '+92-321-8201122',
     'orders@getzdist.pk', 'Korangi Industrial Area, Karachi', 'NTN-7011223-4', v_now, v_now),
    (v_sup2_id, v_pharmacy_id, 'Searle Healthcare Supply', 'Kamran Qureshi', '+92-301-4556677',
     'supply@searle.pk', 'Sundar Industrial Estate, Lahore', 'NTN-8099887-1', v_now, v_now)
  ON CONFLICT (id) DO NOTHING;

  -- 5. Global Medicines (Pakistani Brands)
  INSERT INTO public.medicines (
    id, name, generic_name, brand_names, manufacturer, category, strength, pack_size,
    barcode, requires_prescription, unit_type, medicine_group, is_active, is_otc, created_at, updated_at
  ) VALUES
    (v_med1_id, 'Panadol 500mg', 'Paracetamol', 'Panadol, Calpol', 'GSK Pakistan', 'Analgesic', '500mg', '10 Tablets',
     '8964000100011', false, 'strip', 'Pain & Fever', true, true, v_now, v_now),
    (v_med2_id, 'Augmentin 625mg', 'Amoxicillin + Clavulanic Acid', 'Augmentin, Calamox', 'GSK Pakistan', 'Antibiotic', '625mg', '6 Tablets',
     '8964000100028', true, 'strip', 'Antibiotics', true, false, v_now, v_now),
    (v_med3_id, 'Risek 20mg', 'Omeprazole', 'Risek, Losec', 'Getz Pharma', 'Antacid', '20mg', '14 Capsules',
     '8964000100035', false, 'strip', 'Gastrointestinal', true, true, v_now, v_now),
    (v_med4_id, 'Flagyl 400mg', 'Metronidazole', 'Flagyl, Metro', 'Sanofi Pakistan', 'Antibiotic', '400mg', '10 Tablets',
     '8964000100042', true, 'strip', 'Antibiotics', true, false, v_now, v_now),
    (v_med5_id, 'Arinac Forte', 'Ibuprofen + Pseudoephedrine', 'Arinac Forte', 'Abbott Pakistan', 'Decongestant', '400mg/60mg', '10 Tablets',
     '8964000100059', false, 'strip', 'Cold & Flu', true, true, v_now, v_now)
  ON CONFLICT (id) DO NOTHING;

  -- 6. Pharmacy Medicines (Junction)
  INSERT INTO public.pharmacy_medicines (
    id, pharmacy_id, medicine_id, mrp, price_range_min, price_range_max,
    stock_quantity, reorder_level, storage_conditions, is_available, created_at, updated_at
  ) VALUES
    (gen_random_uuid(), v_pharmacy_id, v_med1_id, 45.00, 40.00, 45.00, 150, 30, 'Store below 25°C', true, v_now, v_now),
    (gen_random_uuid(), v_pharmacy_id, v_med2_id, 420.00, 395.00, 420.00, 45, 15, 'Store in dry place', true, v_now, v_now),
    (gen_random_uuid(), v_pharmacy_id, v_med3_id, 310.00, 290.00, 310.00, 70, 20, 'Store below 25°C', true, v_now, v_now),
    (gen_random_uuid(), v_pharmacy_id, v_med4_id, 85.00, 78.00, 85.00, 90, 25, 'Protect from light', true, v_now, v_now),
    (gen_random_uuid(), v_pharmacy_id, v_med5_id, 130.00, 120.00, 130.00, 8, 20, 'Store below 30°C', true, v_now, v_now)
  ON CONFLICT (pharmacy_id, medicine_id) DO NOTHING;

  -- 7. Medicine Batches
  INSERT INTO public.medicine_batches (
    id, pharmacy_id, medicine_id, supplier_id, batch_number, manufacture_date, expiry_date,
    mrp, purchase_price, selling_price, quantity, available_quantity, gst_percentage, created_at, updated_at
  ) VALUES
    (v_batch1_id, v_pharmacy_id, v_med1_id, v_sup1_id, 'PK-PAN-2601', '2026-01-15', '2028-06-30',
     45.00, 32.00, 43.00, 150, 146, 0.00, v_now, v_now),
    (v_batch2_id, v_pharmacy_id, v_med2_id, v_sup1_id, 'PK-AUG-2602', '2026-02-10', '2027-11-30',
     420.00, 330.00, 410.00, 45, 45, 0.00, v_now, v_now),
    (v_batch3_id, v_pharmacy_id, v_med3_id, v_sup1_id, 'PK-RIS-2509', '2025-09-01', to_char(v_now + interval '20 days', 'YYYY-MM-DD'),
     310.00, 240.00, 300.00, 70, 70, 0.00, v_now, v_now),
    (v_batch4_id, v_pharmacy_id, v_med4_id, v_sup2_id, 'PK-FLG-2603', '2026-03-01', '2028-03-01',
     85.00, 62.00, 82.00, 90, 90, 0.00, v_now, v_now),
    (v_batch5_id, v_pharmacy_id, v_med5_id, v_sup2_id, 'PK-ARN-2601', '2026-01-20', '2027-09-15',
     130.00, 95.00, 125.00, 8, 8, 0.00, v_now, v_now)
  ON CONFLICT (id) DO NOTHING;

  -- 8. Customers (Pakistan)
  INSERT INTO public.customers (id, pharmacy_id, name, phone, email, address, created_at, updated_at)
  VALUES
    (v_cust1_id, v_pharmacy_id, 'Ahmed Raza', '+92-321-5550192', 'ahmed.raza@example.pk', 'House 14, Block C, Model Town, Lahore', v_now, v_now),
    (v_cust2_id, v_pharmacy_id, 'Fatima Noor', '+92-333-5550148', 'fatima.noor@example.pk', 'Flat 5B, Clifton Block 4, Karachi', v_now, v_now)
  ON CONFLICT (id) DO NOTHING;

  -- 9. Sample Sale + Sale Item
  INSERT INTO public.sales (
    id, pharmacy_id, invoice_number, customer_id, user_id, total_amount, discount_amount,
    tax_amount, net_amount, payment_method, payment_status, created_at, updated_at
  ) VALUES (
    v_sale1_id, v_pharmacy_id, 'INV-PK-0001', v_cust1_id, v_user_id, 172.00, 0.00,
    0.00, 172.00, 'cash', 'paid', v_now, v_now
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.sale_items (
    id, sale_id, pharmacy_id, medicine_batch_id, medicine_name, batch_number,
    quantity, unit_price, discount, gst_percentage, gst_amount, total_price, created_at
  ) VALUES (
    gen_random_uuid(), v_sale1_id, v_pharmacy_id, v_batch1_id, 'Panadol 500mg', 'PK-PAN-2601',
    4, 43.00, 0.00, 0.00, 0.00, 172.00, v_now
  )
  ON CONFLICT DO NOTHING;

  -- 10. Sample Alerts
  INSERT INTO public.expiry_alerts (
    id, pharmacy_id, medicine_batch_id, alert_type, is_acknowledged, created_at
  ) VALUES (
    gen_random_uuid(), v_pharmacy_id, v_batch3_id, '30_days', false, v_now
  )
  ON CONFLICT DO NOTHING;

  INSERT INTO public.stock_alerts (
    id, pharmacy_id, medicine_id, current_stock, reorder_level, is_resolved, created_at
  ) VALUES (
    gen_random_uuid(), v_pharmacy_id, v_med5_id, 8, 20, false, v_now
  )
  ON CONFLICT DO NOTHING;
END $$;
