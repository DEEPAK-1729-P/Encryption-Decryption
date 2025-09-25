import React, { useState, useEffect } from 'react';

const buildCharList = () => {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const lower = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const digits = '0123456789'.split('');
  const specials = ['.', ',', ';', ':', "'", '"', '?', '!', '/', '\\', '+', '-', '*', '=', '%', '^',
                   '(', ')', '{', '}', '[', ']', '@', '#', '$', '&', '_', '|', '~', '<', '>', '`', ' '];
  return [...upper, ...lower, ...digits, ...specials];
};

const CHARS = buildCharList();
const n = CHARS.length; // 95
const charToNum = {};
const numToChar = {};
CHARS.forEach((c, i) => { charToNum[c] = i; numToChar[i] = c; });

// Math helpers
const isPrime = (num) => {
  if (num < 2) return false;
  if (num === 2) return true;
  if (num % 2 === 0) return false;
  for (let i = 3; i <= Math.sqrt(num); i += 2) {
    if (num % i === 0) return false;
  }
  return true;
};

const gcd = (a, b) => {
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
};

const extendedGcd = (a, b) => {
  if (b === 0) return [a, 1, 0];
  const [g, x1, y1] = extendedGcd(b, a % b);
  const x = y1;
  const y = x1 - Math.floor(a / b) * y1;
  return [g, x, y];
};

const modInverse = (a, m) => {
  a = ((a % m) + m) % m;
  const [g, x] = extendedGcd(a, m);
  if (g !== 1) {
    throw new Error('No modular inverse exists for the chosen keys (gcd != 1).');
  }
  return ((x % m) + m) % m;
};

const modPow = (base, exp, mod) => {
  let result = 1;
  base = base % mod;
  while (exp > 0) {
    if (exp % 2 === 1) result = (result * base) % mod;
    exp = Math.floor(exp / 2);
    base = (base * base) % mod;
  }
  return result;
};

const totient = (num) => {
  let result = num;
  let m = num;
  for (let p = 2; p * p <= m; p++) {
    if (m % p === 0) {
      while (m % p === 0) m = Math.floor(m / p);
      result -= Math.floor(result / p);
    }
  }
  if (m > 1) result -= Math.floor(result / m);
  return result;
};

const generatePrimeWithDigits = (digits) => {
  if (digits <= 0) digits = 1;
  const low = Math.pow(10, digits - 1);
  const high = Math.pow(10, digits) - 1;
  let start = low < 3 ? 3 : low;
  if (start % 2 === 0) start++;
  for (let attempts = 0; attempts < 1000; attempts++) {
    const candidate = start + Math.floor(Math.random() * (high - start + 1));
    const oddCandidate = candidate % 2 === 0 ? candidate + 1 : candidate;
    if (oddCandidate <= high && isPrime(oddCandidate)) return oddCandidate;
  }
  return digits === 1 ? 7 : (digits === 2 ? 97 : 101);
};

const chooseYDigits = (P1, P2) => {
  const d1 = P1.toString().length;
  const d2 = P2.toString().length;
  if (d1 === 2 && d2 === 2) return 3;
  return Math.max(d1, d2) + 1;
};

export default function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [P1, setP1] = useState('');
  const [P2, setP2] = useState('');
  const [message, setMessage] = useState('');
  const [keyResult, setKeyResult] = useState(null);
  const [globalKeys, setGlobalKeys] = useState({});
  const [encryptionData, setEncryptionData] = useState({});
  const [encryptionResultHtml, setEncryptionResultHtml] = useState('');
  const [decryptionResultHtml, setDecryptionResultHtml] = useState('');
  const [cipherInput, setCipherInput] = useState('');
  const [yValuesInput, setYValuesInput] = useState('');
  const [decryptionKey, setDecryptionKey] = useState('');
  const [phiModalOpen, setPhiModalOpen] = useState(false);
  const [phiInfoHtml, setPhiInfoHtml] = useState('');
  const [showEncryptionActions, setShowEncryptionActions] = useState(false);

  useEffect(() => {
    // update step indicator via DOM classes (simple approach)
    for (let i = 1; i <= 4; i++) {
      const el = document.getElementById(`step${i}`);
      if (!el) continue;
      el.classList.remove('active', 'completed');
      if (i < currentStep) el.classList.add('completed');
      else if (i === currentStep) el.classList.add('active');
    }
  }, [currentStep]);

  const showMessage = (setStateFn, message, type = 'info') => {
    const className = type === 'error' ? 'error' : type === 'success' ? 'success' : 'info-box';
    setStateFn(<div className={className} dangerouslySetInnerHTML={{__html: message}} />);
  };

  const validateAndGenerateKeys = () => {
    const p1 = parseInt(P1);
    const p2 = parseInt(P2);
    if (isNaN(p1) || isNaN(p2)) {
      setKeyResult(<div className="error">Please enter valid numbers for both P1 and P2.</div>);
      return;
    }
    if (p1 < 10 || p2 < 10) {
      setKeyResult(<div className="error">Both P1 and P2 must be at least 2-digit numbers (≥ 10).</div>);
      return;
    }
    if (!isPrime(p1) || !isPrime(p2)) {
      setKeyResult(<div className="error">Both P1 and P2 must be prime numbers.</div>);
      return;
    }
    try {
      const a = modPow(p1, p2, n);
      if (gcd(a, n) !== 1) {
        setKeyResult(<div className="error">Invalid keys: gcd(P1^P2 mod n, n) ≠ 1. Please choose different primes.</div>);
        return;
      }
      const a_inv = modInverse(a, n);
      const b_base = modPow(p2, p1, n);
      const keys = { P1: p1, P2: p2, a, a_inv, b_base };
      setGlobalKeys(keys);
      setKeyResult(<div className="success">✅ Keys validated successfully!</div>);

      const keysInfo = (
        <div>
          <strong>Input Keys:</strong><br/>
          P1 = {p1}<br/>
          P2 = {p2}<br/><br/>
          <strong>Generated Keys:</strong><br/>
          a = P1^P2 mod 95 = {p1}^{p2} mod 95 = {a}<br/>
          a_inv (decryption key) = {a_inv}<br/>
          b_base = P2^P1 mod 95 = {p2}^{p1} mod 95 = {b_base}<br/><br/>
          <strong>Verification:</strong> a × a_inv mod 95 = {a} × {a_inv} mod 95 = {(a * a_inv) % n}
        </div>
      );
      setEncryptionResultHtml(''); // clear previous
      setDecryptionResultHtml('');
      setShowEncryptionActions(false);
      setCurrentStep(2);
      setTimeout(() => {
        // show keys card by storing keys info in state
        setKeyResult(prev => <div className="success">✅ Keys validated successfully!</div>);
        const el = document.getElementById('keysInfo');
        if (el) el.innerHTML = el.innerHTML = `
          <strong>Input Keys:</strong><br>
          P1 = ${p1}<br>
          P2 = ${p2}<br><br>
          <strong>Generated Keys:</strong><br>
          a = P1^P2 mod 95 = ${p1}^${p2} mod 95 = ${a}<br>
          a_inv (decryption key) = ${a_inv}<br>
          b_base = P2^P1 mod 95 = ${p2}^${p1} mod 95 = ${b_base}<br><br>
          <strong>Verification:</strong> a × a_inv mod 95 = ${a} × ${a_inv} mod 95 = ${(a * a_inv) % n}
        `;
        setTimeout(()=>{},0);
      }, 150);
      setGlobalKeys(keys);
    } catch (err) {
      setKeyResult(<div className="error">Error generating keys: {err.message}</div>);
    }
  };

  const proceedToEncryption = () => {
    setCurrentStep(3);
  };

  const encryptMessage = () => {
    const msg = message;
    if (!msg.trim()) {
      setEncryptionResultHtml(<div className="error">Please enter a message to encrypt.</div>);
      return;
    }
    for (let ch of msg) {
      if (!(ch in charToNum)) {
        setEncryptionResultHtml(<div className="error">Character '{ch}' is not supported in the 95-character dictionary.</div>);
        return;
      }
    }
    try {
      setEncryptionResultHtml(<div className="info-box"><div className="loading"></div> Encrypting message...</div>);
      setShowEncryptionActions(false);
      setTimeout(() => {
        const { P1, P2, a, b_base } = globalKeys;
        const yDigits = chooseYDigits(P1, P2);
        const cipherNums = [];
        const yValues = [];
        const seenForChar = {};
        for (let char of msg) {
          const X = charToNum[char];
          if (!seenForChar[char]) seenForChar[char] = new Set();
          const used = seenForChar[char];
          let attempts = 0;
          let C, Y;
          do {
            Y = generatePrimeWithDigits(yDigits);
            const b_i = (b_base * (Y % n)) % n;
            C = (a * X + b_i) % n;
            attempts++;
          } while (used.has(C) && attempts < 300);
          used.add(C);
          cipherNums.push(C);
          yValues.push(Y);
        }
        const cipherTextChars = cipherNums.map(c => numToChar[c]).join('');
        const encData = { cipherNums, yValues, cipherTextChars };
        setEncryptionData(encData);
        const resultHtml = (
          <div>
            <div className="success">✅ Message encrypted successfully!</div>
            <div className="result-box">
              <h3>Encryption Results</h3>
              <div className="result-content">
                <strong>Original Message:</strong> {msg}<br/>
                <strong>Cipher Numbers:</strong> {cipherNums.join(', ')}<br/>
                <strong>Y Values:</strong> {yValues.join(', ')}<br/>
                <strong>Cipher as Characters:</strong> {cipherTextChars}<br/>
                <strong>Y Digit Length Used:</strong> {yDigits}
              </div>
            </div>
          </div>
        );
        setEncryptionResultHtml(resultHtml);
        setShowEncryptionActions(true);
      }, 400);
    } catch (err) {
      setEncryptionResultHtml(<div className="error">Encryption error: {err.message}</div>);
    }
  };

  const proceedToDecryption = () => {
    setCurrentStep(4);
  };

  const autoFillDecryption = () => {
    if (encryptionData.cipherNums && encryptionData.yValues && globalKeys.a_inv) {
      setCipherInput(encryptionData.cipherNums.join(', '));
      setYValuesInput(encryptionData.yValues.join(', '));
      setDecryptionKey(globalKeys.a_inv.toString());
      setCurrentStep(4);
    } else {
      // Show error if data is not available
      setDecryptionResultHtml(<div className="error">Auto-fill failed: Encryption data or keys not available. Please encrypt a message first.</div>);
    }
  };

  const decryptMessage = () => {
    if (!cipherInput.trim() || !yValuesInput.trim() || isNaN(parseInt(decryptionKey))) {
      setDecryptionResultHtml(<div className="error">Please fill in all decryption fields.</div>);
      return;
    }
    try {
      const cipherNums = cipherInput.split(',').map(x => parseInt(x.trim())).filter(x => !isNaN(x));
      const yValues = yValuesInput.split(',').map(x => parseInt(x.trim())).filter(x => !isNaN(x));
      if (cipherNums.length !== yValues.length) {
        setDecryptionResultHtml(<div className="error">Cipher numbers and Y values must have the same length.</div>);
        return;
      }
      const a = modPow(globalKeys.P1, globalKeys.P2, n);
      const aInvInput = parseInt(decryptionKey);
      if ((a * aInvInput) % n !== 1) {
        setDecryptionResultHtml(<div className="error">Invalid decryption key (a_inv). The key does not satisfy a × a_inv ≡ 1 (mod 95).</div>);
        return;
      }
      setDecryptionResultHtml(<div className="info-box"><div className="loading"></div> Decrypting message...</div>);
      setTimeout(() => {
        const plaintextChars = [];
        for (let i = 0; i < cipherNums.length; i++) {
          const C = cipherNums[i];
          const Y = yValues[i];
          const b_i = (globalKeys.b_base * (Y % n)) % n;
          const X = (aInvInput * ((C - b_i + n) % n)) % n;
          plaintextChars.push(numToChar[X]);
        }
        const decryptedMessage = plaintextChars.join('');
        const resultHtml = (
          <div>
            <div className="success">✅ Message decrypted successfully!</div>
            <div className="result-box">
              <h3>Decryption Results</h3>
              <div className="result-content">
                <strong>Cipher Numbers:</strong> {cipherNums.join(', ')}<br/>
                <strong>Y Values:</strong> {yValues.join(', ')}<br/>
                <strong>Decryption Key Used:</strong> {aInvInput}<br/>
                <strong>Decrypted Message:</strong> "{decryptedMessage}"
              </div>
            </div>
            <div style={{marginTop:10}}>
              <button className="btn" onClick={resetInterface}>Start New Encryption</button>
            </div>
          </div>
        );
        setDecryptionResultHtml(resultHtml);
      }, 400);
    } catch (err) {
      setDecryptionResultHtml(<div className="error">Decryption error: {err.message}</div>);
    }
  };

  const resetInterface = () => {
    setP1(''); setP2(''); setMessage(''); setCipherInput(''); setYValuesInput(''); setDecryptionKey('');
    setKeyResult(null); setEncryptionResultHtml(''); setDecryptionResultHtml(''); setGlobalKeys({}); setEncryptionData({}); setCurrentStep(1);
    setShowEncryptionActions(false);
    const el = document.getElementById('keysInfo'); if (el) el.innerHTML = 'Keys will be displayed here';
  };

  const showPhiInfo = () => {
    const phi95 = totient(n);
    const units = [];
    for (let i = 0; i < n; i++) if (gcd(i, n) === 1) units.push(i);
    const infoHtml = (
      <div>
        <p><strong>φ(95) = {phi95}</strong></p>
        <p>Number of units mod 95: {units.length}</p>
        <div style={{maxHeight:200, overflowY:'auto', fontFamily:'monospace', background:'#f8f9fa', padding:10, borderRadius:5}}>
          {units.join(', ')}
        </div>
        <p><em>These are all numbers i where gcd(i, 95) = 1</em></p>
      </div>
    );
    setPhiInfoHtml(infoHtml);
    setPhiModalOpen(true);
  };

  const closePhiModal = () => setPhiModalOpen(false);

  return (
    <div className="container">
      <div className="header">
        <h3>A Hybrid Modular Encryption Scheme Based on Prime Exponentiation and Euler’s Totient Function for Enhanced Data Security </h3>
        <p>Advanced encryption with unique cipher generation</p>
      </div>

      <div className="step-indicator">
        <div className="step active" id="step1">1</div>
        <div className="step" id="step2">2</div>
        <div className="step" id="step3">3</div>
        <div className="step" id="step4">4</div>
      </div>

      <div className="card" id="keyInputCard">
        <h2>Step 1: Enter Prime Keys</h2>
        <div className="info-box">
          <strong>Requirements:</strong> P1 and P2 must be prime numbers with at least 2 digits (≥ 10).
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>P1 (First Prime):</label>
            <input type="number" value={P1} onChange={e=>setP1(e.target.value)} placeholder="Enter first prime (e.g., 11)"/>
          </div>
          <div className="form-group">
            <label>P2 (Second Prime):</label>
            <input type="number" value={P2} onChange={e=>setP2(e.target.value)} placeholder="Enter second prime (e.g., 13)"/>
          </div>
        </div>
        <button className="btn" onClick={validateAndGenerateKeys}>Generate Keys</button>
        <button className="btn" onClick={showPhiInfo}>Show φ(95) Info</button>
        <div id="keyValidationResult" style={{marginTop:10}}>{keyResult}</div>
      </div>

      <div className="card" id="keysDisplayCard" style={{display: currentStep>=2 ? 'block' : 'none'}}>
        <h2>Step 2: Generated Keys</h2>
        <div className="result-box">
          <h3>Generated Keys Information</h3>
          <div className="result-content" id="keysInfo">Keys will be displayed here</div>
        </div>
        <button className="btn" onClick={proceedToEncryption}>Proceed to Encryption</button>
      </div>

      <div className="card" id="encryptionCard" style={{display: currentStep>=3 ? 'block' : 'none'}}>
        <h2>Step 3: Message Encryption</h2>
        <div className="form-group">
          <label>Enter Message to Encrypt:</label>
          <textarea rows="4" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Enter your message here..."></textarea>
        </div>
        <button className="btn" onClick={encryptMessage}>Encrypt Message</button>
        <div id="encryptionResult" style={{marginTop:10}}>{encryptionResultHtml}</div>
        {showEncryptionActions && (
          <div style={{marginTop:10}}>
            <button className="btn" onClick={proceedToDecryption}>Proceed to Decryption</button>
            <button className="btn" onClick={autoFillDecryption}>Auto-fill Decryption Fields</button>
          </div>
        )}
      </div>

      <div className="card" id="decryptionCard" style={{display: currentStep>=4 ? 'block' : 'none'}}>
        <h2>Step 4: Message Decryption</h2>
        <div className="form-group">
          <label>Cipher Numbers (comma-separated):</label>
          <textarea rows="3" value={cipherInput} onChange={e=>setCipherInput(e.target.value)} placeholder="Enter cipher numbers, e.g., 45,67,23,89"></textarea>
        </div>
        <div className="form-group">
          <label>Y Values (comma-separated):</label>
          <textarea rows="3" value={yValuesInput} onChange={e=>setYValuesInput(e.target.value)} placeholder="Enter Y values, e.g., 101,103,107,109"></textarea>
        </div>
        <div className="form-group">
          <label>Decryption Key (a_inv):</label>
          <input type="number" value={decryptionKey} onChange={e=>setDecryptionKey(e.target.value)} placeholder="Enter a_inv value"/>
        </div>
        <button className="btn" onClick={decryptMessage}>Decrypt Message</button>
        <div id="decryptionResult" style={{marginTop:10}}>{decryptionResultHtml}</div>
      </div>

      {phiModalOpen && (
        <div id="phiModal" style={{position:'fixed',top:0,left:0,width:'100%',height:'100%',background:'rgba(0,0,0,0.5)',zIndex:1000}} onClick={(e)=>{ if(e.target.id==='phiModal') closePhiModal(); }}>
          <div style={{position:'absolute', top:'50%', left:'50%', transform:'translate(-50%, -50%)', background:'white', padding:30, borderRadius:15, maxWidth:600, maxHeight:'80vh', overflowY:'auto'}}>
            <h3>φ(95) Information</h3>
            <div>{phiInfoHtml}</div>
            <button className="btn" onClick={closePhiModal}>Close</button>
          </div>
        </div>
      )}

    </div>
  );
}