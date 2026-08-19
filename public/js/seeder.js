import { db } from './firebase.js';
import { collection, addDoc, getDocs, query, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

export async function runSeeder() {
  try {
    console.log('[Seeder] Checking if seeding is required...');
    
    // Check if we already have inventory
    const invSnap = await getDocs(query(collection(db, 'inventory'), limit(1)));
    if (!invSnap.empty) {
      console.log('[Seeder] Database already seeded. Skipping.');
      return;
    }
    
    console.log('[Seeder] Seeding database with presentation data...');
    
    const now = new Date().toISOString();
    const todayStr = now.split('T')[0];

    // Seed Vitals
    await addDoc(collection(db, 'vitals'), {
      patientId: 'mock-patient-1',
      weight: 165, temp: 98.4, hr: 85, bp: '123/83', o2: 98,
      recordedAt: now
    });

    // Seed Inventory (Low stock items for Pharmacy)
    const items = [
      { itemName: 'Amoxicillin 500mg', quantity: 5, category: 'Antibiotics', lastRestocked: now },
      { itemName: 'Ibuprofen 400mg', quantity: 150, category: 'Pain Relief', lastRestocked: now },
      { itemName: 'Paracetamol 500mg', quantity: 8, category: 'Pain Relief', lastRestocked: now }
    ];
    for (const item of items) await addDoc(collection(db, 'inventory'), item);

    // Seed Test Requests (For Lab/Radiology)
    const tests = [
      { patientName: 'Arjun Sharma', testType: 'Complete Blood Count', status: 'pending', requestedAt: now },
      { patientName: 'Neha Kapoor', testType: 'Lipid Panel', status: 'pending', requestedAt: now },
      { patientName: 'Vikram Singh', testType: 'Chest X-Ray', status: 'pending', requestedAt: now }
    ];
    for (const test of tests) await addDoc(collection(db, 'test_requests'), test);

    // Seed Appointments (For Doctor)
    const appointments = [
      { patientName: 'Arjun Sharma', date: todayStr, time: '09:30 AM', reason: 'Follow-up', status: 'confirmed', doctorId: 'mock-doctor' },
      { patientName: 'Neha Kapoor', date: todayStr, time: '10:15 AM', reason: 'Consultation', status: 'confirmed', doctorId: 'mock-doctor' },
      { patientName: 'Vikram Singh', date: todayStr, time: '11:00 AM', reason: 'ECG Review', status: 'pending', doctorId: 'mock-doctor' }
    ];
    for (const appt of appointments) await addDoc(collection(db, 'appointments'), appt);

    // Seed Departments and Beds (For Admin)
    await addDoc(collection(db, 'departments'), { name: 'Cardiology', head: 'Dr. Mehta', activeStaff: 12 });
    await addDoc(collection(db, 'departments'), { name: 'Neurology', head: 'Dr. Sharma', activeStaff: 8 });
    
    await addDoc(collection(db, 'beds'), { ward: 'ICU', bedNumber: '101', status: 'occupied', patientName: 'Arjun Sharma' });
    await addDoc(collection(db, 'beds'), { ward: 'General', bedNumber: 'G-12', status: 'available', patientName: '' });

    // Seed Dispatches (For Ambulance)
    await addDoc(collection(db, 'dispatches'), { vehicleId: 'AMB-01', driverName: 'Raju', patientName: 'Unknown', location: 'Sector 42', status: 'dispatched', dispatchedAt: now });

    // Seed Invoices (For Billing)
    await addDoc(collection(db, 'invoices'), { patientName: 'Neha Kapoor', amount: 1500, status: 'unpaid', type: 'Consultation', generatedAt: now });

    console.log('[Seeder] Database seeding complete!');
  } catch (err) {
    console.error('[Seeder] Error seeding database:', err);
  }
}
