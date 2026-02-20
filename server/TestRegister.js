const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

// Vehicles to register (same UIDs as the logs)
const vehicles = [
  {
    uid: 'UID123A',
    registration_number: 'TN01AA1111',
    owner_name: 'Ravi Kumar',
    vehicle_type: 'Car',
    color: 'White'
  },
  {
    uid: 'UID456B',
    registration_number: 'TN02BB2222',
    owner_name: 'Sneha R',
    vehicle_type: 'Scooter',
    color: 'Red'
  },
  {
    uid: 'UID789C',
    registration_number: 'TN03CC3333',
    owner_name: 'Mohammed Iqbal',
    vehicle_type: 'Bike',
    color: 'Black'
  },
  {
    uid: 'UID321D',
    registration_number: 'TN04DD4444',
    owner_name: 'Lavanya S',
    vehicle_type: 'Auto',
    color: 'Green'
  },
  {
    uid: 'UID654E',
    registration_number: 'TN05EE5555',
    owner_name: 'Arjun M',
    vehicle_type: 'Van',
    color: 'Blue'
  }
];

// Register all vehicles
async function registerVehicles() {
  for (const vehicle of vehicles) {
    try {
      const res = await axios.post(`${BASE_URL}/register`, vehicle);
      console.log(`Registered ${vehicle.uid}:`, res.data.message);
    } catch (err) {
      console.error(`Error registering ${vehicle.uid}:`, err.response?.data || err.message);
    }
  }
}

registerVehicles();
