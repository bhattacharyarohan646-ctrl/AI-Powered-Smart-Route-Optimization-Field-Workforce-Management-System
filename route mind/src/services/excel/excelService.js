/**
 * Excel Parsing, Validation, and Template Generation Service.
 *
 * Uses SheetJS (xlsx) for client-side parsing of .xlsx / .xls delivery manifests.
 * Standardizes flexible column headers and produces validated row objects.
 */
import * as XLSX from 'xlsx';

// Column header aliases for maximum compatibility
const COLUMN_ALIASES = {
  customer: ['customer name', 'customer', 'name', 'client', 'consignee', 'recipient'],
  address: ['address', 'delivery address', 'location', 'dest', 'destination', 'street'],
  lat: ['latitude', 'lat', 'y'],
  lng: ['longitude', 'lng', 'long', 'lon', 'x'],
  priority: ['priority', 'urgency', 'level'],
  timeWindow: ['delivery time window', 'time window', 'window', 'delivery time', 'slot', 'time'],
  phone: ['phone', 'mobile', 'contact', 'telephone', 'phone number'],
  orderId: ['order id', 'orderid', 'order number', 'tracking', 'order_id', 'ord no'],
  notes: ['notes', 'instructions', 'remark', 'remarks', 'comment', 'special instructions'],
};

/**
 * Match an unknown column header to a known canonical field name.
 * @param {string} header
 * @returns {string|null}
 */
function mapHeaderToField(header) {
  if (!header || typeof header !== 'string') return null;
  const clean = header.trim().toLowerCase().replace(/[_-]/g, ' ');
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (aliases.includes(clean)) return field;
  }
  return null;
}

/**
 * Parse an Excel file into structured delivery location records.
 * @param {File} file
 * @returns {Promise<{validRows: Array<object>, invalidRows: Array<object>, totalRows: number, warnings: Array<string>}>}
 */
export async function parseDeliveryExcel(file) {
  if (!file) throw new Error('No file provided');

  const validExtensions = ['.xlsx', '.xls', '.csv'];
  const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
  if (!validExtensions.includes(ext)) {
    throw new Error(`Unsupported file type (${ext}). Please upload an Excel (.xlsx, .xls) or .csv file.`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded workbook contains no sheets.');
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

  if (!rawRows || rawRows.length < 2) {
    throw new Error('The uploaded sheet is empty or contains no data rows.');
  }

  const rawHeaders = rawRows[0];
  const headerMap = {};
  rawHeaders.forEach((h, index) => {
    const field = mapHeaderToField(String(h));
    if (field) headerMap[index] = field;
  });

  // Verify mandatory columns exist
  const mappedFields = Object.values(headerMap);
  if (!mappedFields.includes('customer') && !mappedFields.includes('address')) {
    throw new Error('Required columns "Customer Name" and/or "Address" could not be detected. Please check the column headers.');
  }

  const validRows = [];
  const invalidRows = [];
  const warnings = [];
  const seenOrderIds = new Set();

  for (let r = 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    // Skip entirely empty rows
    if (row.every((cell) => cell === '' || cell === null || cell === undefined)) {
      continue;
    }

    const item = {
      rowIndex: r + 1,
      customer: '',
      address: '',
      lat: null,
      lng: null,
      priority: 'normal',
      timeWindow: '',
      phone: '',
      orderId: `ORD-${String(r).padStart(4, '0')}`,
      notes: '',
      validationErrors: [],
    };

    // Extract mapped cell values
    row.forEach((cellVal, colIdx) => {
      const field = headerMap[colIdx];
      if (!field) return;
      const strVal = String(cellVal).trim();
      if (field === 'lat' || field === 'lng') {
        const num = parseFloat(strVal);
        if (!isNaN(num)) item[field] = num;
      } else if (field === 'priority') {
        const p = strVal.toLowerCase();
        if (['urgent', 'high', 'medium', 'normal', 'low'].includes(p)) {
          item.priority = p;
        }
      } else {
        item[field] = strVal;
      }
    });

    // Validate Customer Name
    if (!item.customer) {
      item.validationErrors.push('Missing Customer Name');
    }

    // Validate Address
    if (!item.address) {
      item.validationErrors.push('Missing Delivery Address');
    }

    // Validate Coordinates if provided
    if (item.lat !== null && (item.lat < -90 || item.lat > 90)) {
      item.validationErrors.push(`Invalid Latitude: ${item.lat}`);
      item.lat = null;
    }
    if (item.lng !== null && (item.lng < -180 || item.lng > 180)) {
      item.validationErrors.push(`Invalid Longitude: ${item.lng}`);
      item.lng = null;
    }

    // Validate Duplicate Order IDs
    if (item.orderId) {
      if (seenOrderIds.has(item.orderId)) {
        warnings.push(`Duplicate Order ID "${item.orderId}" on row ${r + 1} (auto-renamed).`);
        item.orderId = `${item.orderId}-${r}`;
      } else {
        seenOrderIds.add(item.orderId);
      }
    }

    const isValid = item.validationErrors.length === 0;
    const finalRecord = {
      id: `loc_${Date.now()}_${r}`,
      customer: item.customer || `Customer ${r}`,
      name: item.customer || `Customer ${r}`,
      address: item.address || '',
      lat: item.lat,
      lng: item.lng,
      location: item.lat && item.lng ? { lat: item.lat, lng: item.lng } : null,
      priority: item.priority || 'normal',
      timeWindow: item.timeWindow || '',
      phone: item.phone || '',
      orderId: item.orderId,
      notes: item.notes || '',
      rowIndex: item.rowIndex,
      validationErrors: item.validationErrors,
      status: isValid ? 'ready' : 'needs_fix',
    };

    if (isValid) {
      validRows.push(finalRecord);
    } else {
      invalidRows.push(finalRecord);
    }
  }

  return {
    validRows,
    invalidRows,
    totalRows: validRows.length + invalidRows.length,
    warnings,
  };
}

/**
 * Generate a pre-populated sample delivery Excel file for user download.
 */
export function generateSampleExcelBlob() {
  const sampleData = [
    {
      'Order ID': 'WB-KOL-1001',
      'Customer Name': 'Apollo Gleneagles Pharmacy',
      'Address': '58 Canal Circular Road, Kadapara, Phoolbagan, Kolkata, West Bengal 700054',
      'Latitude': 22.5768,
      'Longitude': 88.3986,
      'Priority': 'Urgent',
      'Delivery Time Window': '09:00 - 11:00',
      'Phone': '+91 98301 11223',
      'Notes': 'Deliver cold-chain medical supplies to Ground Floor Pharmacy',
    },
    {
      'Order ID': 'WB-KOL-1002',
      'Customer Name': 'Biswa Bangla Convention Retail Hub',
      'Address': 'DG Block, Action Area I, New Town, Kolkata, West Bengal 700156',
      'Latitude': 22.5855,
      'Longitude': 88.4688,
      'Priority': 'High',
      'Delivery Time Window': '10:00 - 12:00',
      'Phone': '+91 98302 22334',
      'Notes': 'Gate 3 loading bay, security pass required',
    },
    {
      'Order ID': 'WB-KOL-1003',
      'Customer Name': 'Tata Consultancy Services - Gitobitan',
      'Address': 'Plot No. 54 & 55, Block DN, Sector V, Salt Lake, Kolkata, West Bengal 700091',
      'Latitude': 22.5714,
      'Longitude': 88.4332,
      'Priority': 'Normal',
      'Delivery Time Window': '11:00 - 13:00',
      'Phone': '+91 98303 33445',
      'Notes': 'Reception courier drop box, Tower 1',
    },
    {
      'Order ID': 'WB-KOL-1004',
      'Customer Name': 'City Centre 1 Mall Superstore',
      'Address': 'DC Block, Sector 1, Bidhannagar, Kolkata, West Bengal 700064',
      'Latitude': 22.5898,
      'Longitude': 88.4087,
      'Priority': 'High',
      'Delivery Time Window': '11:30 - 13:30',
      'Phone': '+91 98304 44556',
      'Notes': 'Basement delivery bay B2',
    },
    {
      'Order ID': 'WB-KOL-1005',
      'Customer Name': 'Quest Mall Luxury Express',
      'Address': '33 Syed Amir Ali Avenue, Park Circus, Beck Bagan, Kolkata, West Bengal 700017',
      'Latitude': 22.5392,
      'Longitude': 88.3654,
      'Priority': 'Normal',
      'Delivery Time Window': '13:00 - 15:00',
      'Phone': '+91 98305 55667',
      'Notes': 'Service lift entry from back alley',
    },
    {
      'Order ID': 'WB-HOW-2001',
      'Customer Name': 'Nabanna Logistics Point',
      'Address': '325 Sarat Chatterjee Road, Shibpur, Howrah, West Bengal 711102',
      'Latitude': 22.5583,
      'Longitude': 88.3225,
      'Priority': 'High',
      'Delivery Time Window': '14:00 - 16:00',
      'Phone': '+91 98306 66778',
      'Notes': 'Government delivery counter; check-in at Gate 2',
    },
    {
      'Order ID': 'WB-HOW-2002',
      'Customer Name': 'Howrah Railway Goods Depot',
      'Address': 'Station Road, Howrah Railway Station Area, Howrah, West Bengal 711101',
      'Latitude': 22.5857,
      'Longitude': 88.3426,
      'Priority': 'Normal',
      'Delivery Time Window': '14:30 - 16:30',
      'Phone': '+91 98307 77889',
      'Notes': 'Platform 8 parcel office',
    },
    {
      'Order ID': 'WB-KOL-1006',
      'Customer Name': 'South City Mall Retailer',
      'Address': '375 Prince Anwar Shah Road, Jadavpur, Kolkata, West Bengal 700068',
      'Latitude': 22.4994,
      'Longitude': 88.3619,
      'Priority': 'Low',
      'Delivery Time Window': '15:30 - 17:30',
      'Phone': '+91 98308 88990',
      'Notes': 'Fragile electronics items; handle with care',
    },
    {
      'Order ID': 'WB-KOL-1007',
      'Customer Name': 'Alipore Zoological Research Center',
      'Address': '2B Belvedere Road, Alipore, Kolkata, West Bengal 700027',
      'Latitude': 22.5358,
      'Longitude': 88.3324,
      'Priority': 'Normal',
      'Delivery Time Window': '16:00 - 18:00',
      'Phone': '+91 98309 99001',
      'Notes': 'Admin office delivery',
    },
    {
      'Order ID': 'WB-BAR-3001',
      'Customer Name': 'Barasat Central Distribution Hub',
      'Address': 'KNC Road, Gupta Colony, Barasat, North 24 Parganas, West Bengal 700124',
      'Latitude': 22.7226,
      'Longitude': 88.4816,
      'Priority': 'Normal',
      'Delivery Time Window': '16:30 - 18:30',
      'Phone': '+91 98310 12345',
      'Notes': 'Large cargo consignment drop-off',
    },
    {
      'Order ID': 'WB-DGP-4001',
      'Customer Name': 'Durgapur Steel Plant Cooperative',
      'Address': 'City Centre, Durgapur, Paschim Bardhaman, West Bengal 713216',
      'Latitude': 23.5359,
      'Longitude': 87.2982,
      'Priority': 'Normal',
      'Delivery Time Window': '10:00 - 14:00',
      'Phone': '+91 98311 23456',
      'Notes': 'Heavy spares delivery; forklift required',
    },
    {
      'Order ID': 'WB-SLG-5001',
      'Customer Name': 'Siliguri North Bengal Tea Auction Hub',
      'Address': 'Mallaguri, Pradhan Nagar, Siliguri, Darjeeling, West Bengal 734003',
      'Latitude': 26.7271,
      'Longitude': 88.4239,
      'Priority': 'High',
      'Delivery Time Window': '09:00 - 13:00',
      'Phone': '+91 98312 34567',
      'Notes': 'Sample container consignments',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 36 },
    { wch: 65 },
    { wch: 12 },
    { wch: 12 },
    { wch: 10 },
    { wch: 22 },
    { wch: 18 },
    { wch: 45 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'West_Bengal_Manifest');
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/**
 * Trigger immediate browser download of the sample template.
 */
export function downloadSampleExcel() {
  const blob = generateSampleExcelBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'RouteMind_WestBengal_Manifest.xlsx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
