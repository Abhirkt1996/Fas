import React from 'react';

const PDF_CONTAINER_STYLE = {
  width: '800px',
  minHeight: '1122.5px',
  backgroundColor: '#ffffff',
  color: '#1e293b',
  padding: '60px',
  position: 'relative',
  margin: '0 auto',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  boxSizing: 'border-box',
};

const BLOB_WATERMARK_STYLE = {
  position: 'absolute',
  top: '0',
  right: '0',
  width: '150px',
  height: '150px',
  backgroundColor: '#4f46e5',
  borderBottomLeftRadius: '150px',
  opacity: '0.08',
  zIndex: '0',
};

const formatDate = (dateStr) => {
  if (!dateStr) return '--';
  const [y, m, d] = dateStr.split('-');
  return `${d || '--'} - ${m || '--'} - ${y || '--'}`;
};

const numberToWords = (num) => {
  if (num === 0) return 'ZERO RUPEES ONLY';

  const a = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  const b = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
  const g = ['', 'THOUSAND', 'LAKH', 'CRORE'];

  const makeGroup = (n) => {
    let st = '';
    if (n >= 100) {
      st += a[Math.floor(n / 100)] + ' HUNDRED ';
      n %= 100;
    }
    if (n >= 20) {
      st += b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
    } else if (n > 0) {
      st += a[n];
    }
    return st.trim();
  };

  let numStr = Math.floor(Math.abs(num)).toString();
  if (numStr === '0') return 'ZERO RUPEES ONLY';
  if (numStr.length > 9) return 'TOO LARGE';

  let parts = [];
  if (numStr.length <= 3) {
    parts.push(makeGroup(parseInt(numStr)));
  } else {
    parts.push(makeGroup(parseInt(numStr.slice(-3))));
    numStr = numStr.slice(0, -3);
    if (numStr.length > 0) {
      parts.push(makeGroup(parseInt(numStr.slice(-2))) + ' ' + g[1]);
      numStr = numStr.slice(0, -2);
    }
    if (numStr.length > 0) {
      parts.push(makeGroup(parseInt(numStr.slice(-2))) + ' ' + g[2]);
      numStr = numStr.slice(0, -2);
    }
    if (numStr.length > 0) {
      parts.push(makeGroup(parseInt(numStr)) + ' ' + g[3]);
    }
  }

  return parts.reverse().filter(p => p !== '').join(' ') + ' RUPEES ONLY';
};

const InvoiceFormat = (props) => {
  const {
    isPrinting = false,
    isEditMode = false,
    business = {},
    invoiceNumber = '',
    invoiceDate = '',
    selectedClient = null,
    selectedProjects = [],
    taxableValue = 0,
    totalTax = 0,
    discount = 0,
    grandTotal = 0,
    onDateChange = null,
    onClientChange = null,
    onAddProject = null,
    onRemoveProject = null,
    onUpdateProjectTax = null,
    onValueChange = (field, val) => { },
    clients = [],
    selectedInvoiceItems = null,
    availableProjects = []
  } = props;

  const actualGrandTotal = parseFloat(grandTotal) || 0;
  const safeBusiness = (business && typeof business === 'object' && !Array.isArray(business)) ? business : {};
  const upiUrl = `upi://pay?pa=${safeBusiness.bank_upi || ''}&pn=${safeBusiness.name || ''}&am=${actualGrandTotal}&cu=INR`;

  try {
    return (
      <div style={PDF_CONTAINER_STYLE}>
        <div style={BLOB_WATERMARK_STYLE}></div>

        {/* Header section */}
        <div style={{ display: 'table', width: '100%', marginBottom: '40px', position: 'relative', zIndex: '10' }}>
          <div style={{ display: 'table-cell', verticalAlign: 'middle', width: '10%' }}>
            {safeBusiness.logo_url && <img src={safeBusiness.logo_url} style={{ height: '60px', objectFit: 'contain' }} alt="Logo" />}
          </div>
          <div style={{ display: 'table-cell', verticalAlign: 'top', paddingLeft: '20px' }}>
            <h1 style={{ fontSize: '32px', fontWeight: '900', color: '#0f172a', textTransform: 'uppercase', margin: '0', lineHeight: '1.2', letterSpacing: '-0.02em' }}>{safeBusiness.name || 'BUSINESS NAME'}</h1>
            <p style={{ fontSize: '12px', fontWeight: '800', color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '4px', marginBottom: '14px' }}>{safeBusiness.owner_name || 'OWNER'}</p>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', lineHeight: '1.6' }}>
              <div style={{ marginBottom: '2px' }}>{safeBusiness.address || '--'}</div>
              <div>{safeBusiness.email || '--'} | {safeBusiness.phone || '--'}</div>
            </div>
          </div>
        </div>

        <div style={{ width: '100%', height: '2.5px', backgroundColor: '#000000', marginBottom: '35px' }}></div>

        {/* Client and Invoice Info Combined */}
        <div style={{ display: 'table', width: '100%', marginBottom: '40px' }}>
          <div style={{ display: 'table-cell', verticalAlign: 'top', width: '55%' }}>
            <h4 style={{ fontSize: '11px', fontWeight: '900', color: '#4f46e5', textTransform: 'uppercase', marginBottom: '10px', letterSpacing: '0.1em' }}>BILL TO</h4>
            {(isEditMode && !isPrinting) && (
              <select value={selectedClient?.clientID || ''} onChange={e => onClientChange(e.target.value)} style={{ width: '100%', maxWidth: '300px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 12px', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '10px', outline: 'none' }}>
                <option value="">Choose Client...</option>
                {clients.map(c => <option key={c.clientID} value={c.clientID}>{c.clientName} ({c.clientID})</option>)}
              </select>
            )}
            {selectedClient ? (
              <div>
                <p style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', textTransform: 'uppercase', margin: '0 0 4px 0', lineHeight: '1' }}>{selectedClient.clientName}</p>
                {selectedClient.company && <p style={{ fontSize: '11px', fontWeight: '800', color: '#6366f1', textTransform: 'uppercase', margin: '0' }}>{selectedClient.company}</p>}
                <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '800', marginTop: '10px', textTransform: 'uppercase', lineHeight: '1.4' }}>
                  <div>{selectedClient.address || '--'}, {selectedClient.city || '--'},</div>
                  <div>{selectedClient.state || '--'}, {selectedClient.pincode || '--'}, {selectedClient.country || '--'}</div>
                </div>
              </div>
            ) : <p style={{ fontSize: '11px', color: '#cbd5e1', fontStyle: 'italic' }}>Select a client above</p>}
          </div>
          <div style={{ display: 'table-cell', verticalAlign: 'top', textAlign: 'right', width: '45%' }}>
            <div style={{ display: 'table', marginLeft: 'auto' }}>
              <div style={{ display: 'table-row' }}>
                <div style={{ display: 'table-cell', textAlign: 'right', paddingRight: '12px', paddingBottom: '10px', fontSize: '14px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>Invoice No:</div>
                <div style={{ display: 'table-cell', textAlign: 'right', paddingBottom: '10px', fontSize: '14px', fontWeight: '900', color: '#1e293b', verticalAlign: 'middle' }}>{invoiceNumber}</div>
              </div>
              <div style={{ display: 'table-row' }}>
                <div style={{ display: 'table-cell', textAlign: 'right', paddingRight: '12px', fontSize: '14px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>Invoice Date:</div>
                <div style={{ display: 'table-cell', textAlign: 'right', fontSize: '14px', fontWeight: '900', color: '#1e293b', verticalAlign: 'middle' }}>
                  {(isEditMode && !isPrinting) ? (
                    <input type="date" value={invoiceDate} onChange={e => onDateChange(e.target.value)} style={{ background: 'transparent', textAlign: 'right', width: '130px', outline: 'none', border: 'none', borderBottom: '1.5px solid #e2e8f0', fontWeight: '900', color: '#1e293b' }} />
                  ) : formatDate(invoiceDate)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div style={{ marginBottom: '45px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1.5px solid #e2e8f0' }}>
                <th style={{ padding: '12px 16px', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>#</th>
                <th style={{ padding: '12px 16px', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>Description</th>
                <th style={{ padding: '12px 16px', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em', textAlign: 'right' }}>Amount</th>
                <th style={{ padding: '12px 16px', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em', textAlign: 'right' }}>Tax (%)</th>
                <th style={{ padding: '12px 16px', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em', textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                let itemsList = [];
                if (isEditMode && Array.isArray(selectedProjects)) {
                  itemsList = selectedProjects;
                } else if (Array.isArray(selectedInvoiceItems) && selectedInvoiceItems.length > 0) {
                  itemsList = selectedInvoiceItems;
                } else if (typeof selectedInvoiceItems === 'string') {
                  try {
                    itemsList = JSON.parse(selectedInvoiceItems);
                    if (!Array.isArray(itemsList)) itemsList = [];
                  } catch (e) {
                    try {
                      itemsList = [];
                      const regex = /{([^}]+)}/g;
                      let match;
                      while ((match = regex.exec(selectedInvoiceItems)) !== null) {
                        const obj = {};
                        const pairs = match[1].split(',');
                        pairs.forEach(pair => {
                          const eq = pair.indexOf('=');
                          if (eq > -1) {
                            obj[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
                          }
                        });
                        if (Object.keys(obj).length > 0) itemsList.push(obj);
                      }
                    } catch (err) { itemsList = []; }
                  }
                }

                // If parsing fails entirely OR there are no items, parse the projectName string I just made if available
                if (!itemsList || itemsList.length === 0) {
                  if (props.projectName && props.projectName.includes('|')) {
                    // Try to generate rows from "Project 1 (₹20,000) | Project 2 (₹45,000)"
                    itemsList = props.projectName.split('|').map((str, idx) => {
                      const clean = str.trim();
                      const match = clean.match(/(.*)\u00A0?\(\u20B9?([\d,.]+)\)$/);
                      if (match) {
                           return { projID: `fallback-${idx}`, title: match[1].trim(), budget: match[2].replace(/,/g, ''), taxRate: 0 };
                      }
                      return { projID: `fallback-${idx}`, title: clean, budget: 0, taxRate: 0 };
                    });
                  } else {
                    const fallbackTitle = props.projectName || 'Service';
                    itemsList = [{ projID: '1', title: fallbackTitle, budget: taxableValue, taxRate: totalTax > 0 && taxableValue > 0 ? (totalTax / taxableValue * 100) : 0 }];
                  }
                }

                return itemsList;
              })().map((p, i) => {
                const itemBudget = parseFloat(p.budget) || 0;
                const itemTaxRate = parseFloat(p.taxRate) || 0;
                const itemTotal = itemBudget + (itemBudget * itemTaxRate / 100);
                return (
                  <tr key={p.projID || i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '5px', fontSize: '12px', fontWeight: '700', color: '#94a3b8' }}>{i + 1}</td>
                    <td style={{ padding: '5px' }}>
                      {(isEditMode && !isPrinting) && <button onClick={() => onRemoveProject(p.projID)} style={{ color: '#fda4af', outline: 'none', border: 'none', background: 'transparent', cursor: 'pointer', marginRight: '8px' }}>✖</button>}
                      <span style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', textTransform: 'uppercase' }}>{p.title || 'Invoiced Service'}</span>
                    </td>
                    <td style={{ padding: '5px', textAlign: 'right', fontSize: '14px', fontWeight: '700', color: '#334155' }}>₹{itemBudget.toLocaleString()}</td>
                    <td style={{ padding: '5px', textAlign: 'right', fontSize: '11px', fontWeight: '700', color: '#94a3b8' }}>
                      {(isEditMode && !isPrinting) ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          <input type="number" list="tax-rates" value={p.taxRate} onChange={e => onUpdateProjectTax(p.projID, e.target.value)} style={{ width: '45px', background: 'transparent', border: 'none', borderBottom: '1px solid #e2e8f0', textAlign: 'right', fontWeight: '800', color: '#64748b', outline: 'none' }} />
                          <datalist id="tax-rates"><option value="0" /><option value="5" /><option value="12" /><option value="18" /><option value="28" /></datalist>
                          <span>%</span>
                        </div>
                      ) : <>{itemTaxRate}%</>}
                    </td>
                    <td style={{ padding: '5px', textAlign: 'right', fontSize: '15px', fontWeight: '900', color: '#0f172a' }}>₹{itemTotal.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {(isEditMode && !isPrinting) && (
            <div style={{ padding: '20px', textAlign: 'center' }}>
              <select onChange={e => { onAddProject(e.target.value); e.target.value = ''; }} style={{ width: '400px', backgroundColor: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: '10px', padding: '12px 24px', fontSize: '11px', fontWeight: '900', color: '#64748b', outline: 'none', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)' }}>
                <option value="">— Add Line Items —</option>
                {availableProjects.map(p => <option key={p.projID} value={p.projID}>{p.title} (₹{parseFloat(p.budget).toLocaleString()})</option>)}
              </select>
            </div>
          )}
        </div>

        {/* Footer / Summary section */}
        <div style={{ display: 'table', width: '100%', marginTop: '20px' }}>
          <div style={{ display: 'table-cell', width: '50%', verticalAlign: 'top' }}>
            <h4 style={{ fontSize: '12px', fontWeight: '900', color: '#0f172a', textDecoration: 'underline', textTransform: 'uppercase', marginBottom: '3px' }}>Banking Credentials</h4>
            <table style={{ width: '100%', fontSize: '11px', fontWeight: '900', color: '#64748b', textTransform: 'uppercase' }}>
              <tbody>
                <tr><td style={{ padding: '3px 0', width: '90px', opacity: '0.6' }}>Bank:</td><td style={{ padding: '3px 0', color: '#0f172a', fontFamily: 'monospace' }}>{safeBusiness.bank_name || '--'}</td></tr>
                <tr><td style={{ padding: '3px 0', opacity: '0.6' }}>Holder:</td><td style={{ padding: '3px 0', color: '#0f172a', fontFamily: 'monospace' }}>{safeBusiness.bank_holder || '--'}</td></tr>
                <tr><td style={{ padding: '3px 0', opacity: '0.6' }}>AC No:</td><td style={{ padding: '3px 0', color: '#0f172a', fontFamily: 'monospace' }}>{safeBusiness.bank_acc || '--'}</td></tr>
                <tr><td style={{ padding: '3px 0', opacity: '0.6' }}>IFSC:</td><td style={{ padding: '3px 0', color: '#0f172a', fontFamily: 'monospace' }}>{safeBusiness.bank_ifsc || '--'}</td></tr>
              </tbody>
            </table>

            <div style={{ marginTop: '25px', display: 'table' }}>
              <div style={{ display: 'table-cell', verticalAlign: 'middle', width: 'fit-content' }}>
                <div style={{ padding: '8px', border: '1.5px solid #f3f4f6', borderRadius: '18px', backgroundColor: '#ffffff' }}>
                  {safeBusiness.bank_upi ? (
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(upiUrl)}`}
                      style={{ width: '75px', height: '75px', display: 'block' }}
                      alt="QR Code"
                      crossOrigin="anonymous"
                    />
                  ) : <div style={{ width: '75px', height: '75px' }}></div>}
                </div>
              </div>
              <div style={{ display: 'table-cell', verticalAlign: 'middle', paddingLeft: '20px' }}>
                <h4 style={{ fontSize: '12px', fontWeight: '900', color: '#4f46e5', textTransform: 'uppercase', margin: '0', letterSpacing: '0.02em', lineHeight: '1.2' }}>Instant UPI</h4>
                <p style={{ fontSize: '11px', color: '#94a3b8', margin: '3px 0 0 0', fontWeight: '800' }}>{safeBusiness.bank_upi || '--'}</p>
              </div>
            </div>
          </div>

          <div style={{ display: 'table-cell', width: '50%', verticalAlign: 'top', borderLeft: '1px solid #f1f5f9', paddingLeft: '40px', textAlign: 'right' }}>
            <div style={{ display: 'inline-block', width: '320px' }}>
              <div style={{ padding: '3px 0', fontSize: '11px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <span style={{ float: 'left' }}>Taxable Value</span>
                {(isEditMode && !isPrinting) ? <input type="number" value={taxableValue} onChange={e => onValueChange('taxableValue', e.target.value)} style={{ textAlign: 'right', fontWeight: '900', width: '120px', outline: 'none', border: 'none', background: 'transparent' }} /> : <span style={{ color: '#0f172a' }}>₹{parseFloat(taxableValue).toLocaleString()}</span>}
              </div>
              <div style={{ padding: '3px 0', fontSize: '11px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <span style={{ float: 'left' }}>Applicable Tax</span>
                {(isEditMode && !isPrinting) ? <input type="number" value={totalTax} onChange={e => onValueChange('totalTax', e.target.value)} style={{ textAlign: 'right', fontWeight: '900', width: '120px', outline: 'none', border: 'none', background: 'transparent' }} /> : <span style={{ color: '#0f172a' }}>₹{parseFloat(totalTax).toLocaleString()}</span>}
              </div>
              <div style={{ padding: '3px 0', fontSize: '11px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <span style={{ float: 'left' }}>Discount</span>
                {(isEditMode && !isPrinting) ? <input type="number" value={discount} onChange={e => onValueChange('discount', e.target.value)} style={{ textAlign: 'right', fontWeight: '900', width: '120px', outline: 'none', border: 'none', background: 'transparent', color: '#94a3b8' }} /> : <span style={{ color: '#94a3b8' }}>-₹{parseFloat(discount).toLocaleString()}</span>}
              </div>

              <div style={{ borderTop: '2px solid #000000', marginTop: '10px', paddingTop: '10px' }}>
                <span style={{ fontSize: '16px', fontWeight: '900', color: '#0f172a', textTransform: 'uppercase', display: 'block', marginBottom: '0.1px' }}>Total Payable</span>
                <p style={{ fontSize: '36px', fontWeight: '900', color: '#4f46e5', margin: '0', letterSpacing: '-0.03em' }}>₹{actualGrandTotal.toLocaleString()}</p>
              </div>

              <div style={{ textAlign: 'left', marginTop: '15px', borderLeft: '3px solid #f1f5f9', paddingLeft: '15px' }}>
                <span style={{ fontSize: '12px', fontWeight: '900', color: '#0f172a', textTransform: 'uppercase' }}>Amount in Words:</span>
                <p style={{ fontSize: '12px', fontWeight: '900', color: '#94a3b8', margin: '8px 0', textTransform: 'uppercase', letterSpacing: '0.02em' }}>{numberToWords(actualGrandTotal)}</p>
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '15px', textAlign: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '15px' }}>
          <p style={{ fontSize: '10px', fontWeight: '900', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Digitally Verified Document. No Signature Required.</p>
        </div>
      </div>
    );
  } catch (err) {
    console.error("Critical Render Error in InvoiceFormat:", err);
    return (
      <div className="p-12 text-center text-rose-500 font-black uppercase tracking-widest bg-rose-50 rounded-3xl border-2 border-dashed border-rose-200">
        <p>⚠️ Layout Error Detected</p>
        <p className="text-[10px] mt-2 opacity-60">System recovered gracefully. Please check your business data.</p>
      </div>
    );
  }
};

export default InvoiceFormat;
