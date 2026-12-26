// Everything the shop owner edits lives here. The website and the server both
// read this file, so a price changed here is also the price charged.

export const SHOP = {
  phone: '0771 152 2825',
  address: '', // leave empty to hide it
  hours: '', // leave empty to hide it
  deliveryFee: 5000, // for each delivery, however many tires
  brands: ['Comforser', 'Rydanz', 'Delium'],
  // Set to true to show a "sample" notice at the top of the site.
  sample: false,
};

export const TYPES = { road: 'Road', at: 'All-terrain', mud: 'Mud-terrain' };

// Prices are IQD for one tire. Every id must be unique.
export const TIRES = [
  { id: 'cf710-205-55r17', name: 'Comforser CF710', type: 'road', size: '205/55R17', load: '95W XL', price: 130000 },
  { id: 'cf710-225-45r18', name: 'Comforser CF710', type: 'road', size: '225/45R18', load: '95W XL', price: 134000 },
  { id: 'cf710-225-40r19', name: 'Comforser CF710', type: 'road', size: '225/40R19', load: '93W XL', price: 149000 },
  { id: 'cf720-305-40zr22', name: 'Comforser CF720', type: 'road', size: '305/40ZR22', load: '114W XL', price: 333028 },
  { id: 'cf1100-205-70r15', name: 'Comforser CF1100', type: 'at', size: '205/70R15', load: '96T', price: 184000 },
  { id: 'cf1100-31x10-50r15', name: 'Comforser CF1100', type: 'at', size: '31x10.50R15', load: '109S', price: 237000 },
  { id: 'cf1100-225-75r16', name: 'Comforser CF1100', type: 'at', size: '225/75R16', load: '115/112R', price: 225000 },
  { id: 'cf1100-235-65r17', name: 'Comforser CF1100', type: 'at', size: '235/65R17', load: '108H XL', price: 229000 },
  { id: 'cf1100-265-65r17', name: 'Comforser CF1100', type: 'at', size: '265/65R17', load: '112S', price: 235000 },
  { id: 'cf1100-265-70r17', name: 'Comforser CF1100', type: 'at', size: '265/70R17', load: '115T', price: 382407 },
  { id: 'cf3000-31x10-50r15', name: 'Comforser CF3000', type: 'mud', size: '31x10.50R15', load: '109Q', price: 235000 },
  { id: 'cf3000-33x12-50r15', name: 'Comforser CF3000', type: 'mud', size: '33x12.50R15', load: '108Q', price: 277000 },
  { id: 'cf3000-235-85r16', name: 'Comforser CF3000', type: 'mud', size: '235/85R16', load: '120/116Q', price: 235000 },
  { id: 'cf3000-265-75r16', name: 'Comforser CF3000', type: 'mud', size: '265/75R16', load: '123/120Q', price: 256000 },
  { id: 'cf3000-265-70r17', name: 'Comforser CF3000', type: 'mud', size: '265/70R17', load: '121/118Q', price: 254000 },
  { id: 'cf3000-33x12-50r20', name: 'Comforser CF3000', type: 'mud', size: '33x12.50R20', load: '114Q', price: 319000 },
  { id: 'cf3000-35x13-50r26lt', name: 'Comforser CF3000', type: 'mud', size: '35x13.50R26LT', load: '118Q', price: 553887 },
];

export const METHODS = {
  fib: { name: 'FIB', note: 'Scan a QR code or approve it in your First Iraqi Bank app.' },
  qicard: { name: 'QiCard', note: 'Enter your card on QiCard\u2019s own secure page.' },
  asiapay: { name: 'Asia Pay', note: 'Approve it from your AsiaPay wallet.' },
  fastpay: { name: 'FastPay', note: 'Approve it from your FastPay wallet.' },
};

export const iqd = n => n.toLocaleString('en-US') + ' IQD';
