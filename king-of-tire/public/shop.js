// Everything the shop owner edits lives here. The website and the server both
// read this file, so a price changed here is also the price charged.

export const SHOP = {
  phone: '0771 152 2825',
  address: 'Sarshaqam, Sulaimani', // leave empty to hide it
  hours: '', // leave empty to hide it
  deliveryFee: 5000, // for each delivery, however many tires
  brands: ['Comforser', 'Rydanz', 'Delium'],
  // Set to true to show a "sample" notice at the top of the site.
  sample: false,
};

export const TYPES = { road: 'Road', at: 'All-terrain', mud: 'Mud-terrain', winter: 'Winter' };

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
  { id: 'r05-195-65r15', name: 'Rydanz Reac R05', type: 'road', size: '195/65R15', load: '91H', price: 172000 },
  { id: 'r05-205-55r16', name: 'Rydanz Reac R05', type: 'road', size: '205/55R16', load: '94V XL', price: 172000 },
  { id: 'r02-205-55r16', name: 'Rydanz Roadster R02', type: 'road', size: '205/55R16', load: '94W XL', price: 180000 },
  { id: 'r02-225-45r17', name: 'Rydanz Roadster R02', type: 'road', size: '225/45R17', load: '94W XL', price: 189000 },
  { id: 'r02-225-40r18', name: 'Rydanz Roadster R02', type: 'road', size: '225/40R18', load: '92W XL', price: 191000 },
  { id: 'r02s-265-35r18', name: 'Rydanz Roadster R02S', type: 'road', size: '265/35R18', load: '', price: 171000 },
  { id: 'r23-255-35r19', name: 'Rydanz Revimax R23', type: 'road', size: '255/35R19', load: '', price: 205000 },
  { id: 'r06-205-70r15', name: 'Rydanz Raleigh R06', type: 'road', size: '205/70R15', load: '96T', price: 189000 },
  { id: 'r06-235-60r18', name: 'Rydanz Raleigh R06', type: 'road', size: '235/60R18', load: '', price: 180000 },
  { id: 'r09-235-75r15', name: 'Rydanz Raptor R09', type: 'at', size: '235/75R15', load: '109S', price: 181000 },
  { id: 'r09-265-65r17', name: 'Rydanz Raptor R09', type: 'at', size: '265/65R17', load: '', price: 219000 },
  { id: 'r09-285-70r17', name: 'Rydanz Raptor R09', type: 'at', size: '285/70R17', load: '10PR', price: 260000 },
  { id: 'r09-265-50r20', name: 'Rydanz Raptor R09', type: 'at', size: '265/50R20', load: '', price: 196000 },
  { id: 'nr01-245-45r20', name: 'Rydanz Nordica NR01', type: 'winter', size: '245/45R20', load: '', price: 185000 },
  { id: 'evotechno-ia-110-195-50r15', name: 'Delium Evotechno IA-110', type: 'road', size: '195/50R15', load: '82H', price: 106000 },
  { id: 'velocita-gn2-195-55r16', name: 'Delium Velocita GN2', type: 'road', size: '195/55R16', load: '87V', price: 106000 },
  { id: 'velocita-gn2-225-45r18', name: 'Delium Velocita GN2', type: 'road', size: '225/45R18', load: '95W', price: 144000 },
  { id: 'velocita-gn2-275-40r19', name: 'Delium Velocita GN2', type: 'road', size: '275/40R19', load: '105W', price: 137000 },
  { id: 'evoranger-it-206-245-65r17', name: 'Delium Evoranger IT-206', type: 'road', size: '245/65R17', load: '105T', price: 172000 },
  { id: 'evoranger-it-206-285-45r22', name: 'Delium Evoranger IT-206', type: 'road', size: '285/45R22', load: '110H', price: 201000 },
  { id: 'terra-frontier-a-t-265-70r16', name: 'Delium Terra Frontier A/T', type: 'at', size: '265/70R16', load: '116T', price: 215000 },
  { id: 'terra-raider-a-tx-235-75r15', name: 'Delium Terra Raider A/TX', type: 'at', size: '235/75R15', load: '', price: 212000 },
  { id: 'terra-raider-a-tx-265-60r18', name: 'Delium Terra Raider A/TX', type: 'at', size: '265/60R18', load: '', price: 273000 },
  { id: 'terra-raider-a-tx-275-55r20', name: 'Delium Terra Raider A/TX', type: 'at', size: '275/55R20', load: '', price: 309000 },
  { id: 'terra-raider-m-t-245-75r16', name: 'Delium Terra Raider M/T', type: 'mud', size: '245/75R16', load: '', price: 243000 },
  { id: 'terra-raider-m-t-265-70r17', name: 'Delium Terra Raider M/T', type: 'mud', size: '265/70R17', load: '', price: 233000 },
  { id: 'terra-raider-m-t-35x12-50r20', name: 'Delium Terra Raider M/T', type: 'mud', size: '35x12.50R20', load: '', price: 379000 },
];

export const METHODS = {
  fib: { name: 'FIB', note: 'Scan a QR code or approve it in your First Iraqi Bank app.' },
  qicard: { name: 'QiCard', note: 'Enter your card on QiCard\u2019s own secure page.' },
  asiapay: { name: 'Asia Pay', note: 'Approve it from your AsiaPay wallet.' },
  fastpay: { name: 'FastPay', note: 'Approve it from your FastPay wallet.' },
};

export const iqd = n => n.toLocaleString('en-US') + ' IQD';
