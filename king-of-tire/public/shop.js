// Everything the shop owner edits lives here. The website and the server both
// read this file, so a price changed here is also the price charged.

export const SHOP = {
  // SAMPLE details: replace with the real ones.
  phone: '0750 555 0100',
  address: 'Your street, your city',
  hours: 'Saturday to Thursday, 9:00 to 19:00',
  deliveryFee: 10000,
  // Set to false once the details, tires and prices are real.
  sample: true,
};

export const TYPES = { car: 'Car', suv: 'SUV and 4x4', van: 'Van and pickup' };

// Prices are IQD for one tire. Every id must be unique.
export const TIRES = [
  { id: 'city-14', name: 'City Comfort', type: 'car', size: '185/65R14', load: '86H', price: 65000 },
  { id: 'city-15', name: 'City Comfort', type: 'car', size: '195/65R15', load: '91H', price: 75000 },
  { id: 'city-16', name: 'City Comfort', type: 'car', size: '205/55R16', load: '91V', price: 88000 },
  { id: 'sport-17', name: 'Sport Grip', type: 'car', size: '225/45R17', load: '94W', price: 120000 },
  { id: 'sport-18', name: 'Sport Grip', type: 'car', size: '235/40R18', load: '95Y', price: 145000 },
  { id: 'tour-17', name: 'Highway Tour', type: 'suv', size: '225/65R17', load: '102H', price: 135000 },
  { id: 'tour-18', name: 'Highway Tour', type: 'suv', size: '265/60R18', load: '110H', price: 185000 },
  { id: 'desert-17', name: 'Desert Trail', type: 'suv', size: '265/65R17', load: '112T', price: 190000 },
  { id: 'desert-20', name: 'Desert Trail', type: 'suv', size: '275/55R20', load: '117T', price: 260000 },
  { id: 'cargo-15', name: 'Cargo Haul', type: 'van', size: '195/70R15', load: '104R', price: 95000 },
  { id: 'cargo-16', name: 'Cargo Haul', type: 'van', size: '215/75R16', load: '113R', price: 118000 },
  { id: 'cargo-17', name: 'Pickup Haul', type: 'van', size: '245/70R17', load: '119S', price: 165000 },
];

export const METHODS = {
  fib: { name: 'FIB', note: 'Scan a QR code or approve it in your First Iraqi Bank app.' },
  qicard: { name: 'QiCard', note: 'Enter your card on QiCard\u2019s own secure page.' },
  asiapay: { name: 'Asia Pay', note: 'Approve it from your AsiaPay wallet.' },
  fastpay: { name: 'FastPay', note: 'Approve it from your FastPay wallet.' },
};

export const iqd = n => n.toLocaleString('en-US') + ' IQD';
