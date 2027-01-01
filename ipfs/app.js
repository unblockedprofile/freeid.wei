const templateCID = 'bafybeib63bhofxwygxyqjqprofhwihk7kkmmzviu5xpa4nkmv4kywx6ptq';
const registry = '0x0000000000696760e15f265e828db644a0c242eb';
const registrar = '0x53745292f0d30d68204a63002c17bda16c772bf7';
const parentId = BigInt(ethers.namehash('id.wei'));
const names = new ethers.Interface([
  'function computeId(string) view returns (uint256)',
  'function isAvailable(string,uint256) view returns (bool)',
  'function isApprovedForAll(address,address) view returns (bool)',
  'function ownerOf(uint256) view returns (address)',
  'function balanceOf(address) view returns (uint256)',
  'function primaryName(address) view returns (uint256)',
  'function getFullName(uint256) view returns (string)',
  'function contenthash(uint256) view returns (bytes)',
  'function resolve(uint256) view returns (address)'
]);
const sales = new ethers.Interface([
  'function config(uint256) view returns (address controller,bool enabled,address feeToken,uint96 price,address gateToken,uint96 minGateBalance,address payout)',
  'function escrowedController(uint256) view returns (address)'
]);
const byId = id => document.getElementById(id);
const field = byId('label');
const submit = byId('submit');
const connect = byId('connect');
const website = byId('website');
const status = byId('status');
const sponsor = byId('sponsor');
const fee = byId('fee');
let provider;
let wallet;
let review;
let busy = false;
let generation = 0;
let pendingHash;
const providers = new Set();

function ipfsRecord(cid) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz234567';
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (const char of cid.slice(1)) {
    const digit = alphabet.indexOf(char);
    if (digit < 0) throw new Error('Invalid default template CID.');
    buffer = (buffer << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  if (bytes.length !== 36 || bytes[0] !== 1 || bytes[1] !== 0x70 || bytes[2] !== 18 || bytes[3] !== 32 ||
      (buffer & ((1 << bits) - 1))) throw new Error('Invalid default template CID.');
  return ethers.concat(['0xe301', Uint8Array.from(bytes)]);
}
const templateRecord = ipfsRecord(templateCID);
const sponsorConfigured = /^https:\/\/[^\s]+$/i.test(sponsorURL) &&
  ethers.isAddress(sponsorContract) && sponsorContract !== ethers.ZeroAddress;
const contractLink = byId('contractLink');
contractLink.href = 'https://etherscan.io/address/' + sponsorContract;
contractLink.textContent = sponsorContract + ' ↗';
byId('template').textContent = templateCID;
ninja(document.querySelector('canvas'), 4);
window.addEventListener('eip6963:announceProvider', event => {
  if (event.detail?.provider?.request) providers.add(event.detail.provider);
});
window.dispatchEvent(new Event('eip6963:requestProvider'));
byId('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(templateCID);
    byId('copyStatus').textContent = 'CID copied.';
  } catch {
    window.getSelection().selectAllChildren(byId('template'));
    byId('copyStatus').textContent = 'CID selected. Use your browser’s Copy command.';
  }
};
function normalizeLabel(value) {
  const label = value.trim().toLowerCase().replace(/\.id\.wei$/, '');
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label) || label.length > 255) {
    throw new Error('Use letters, numbers or hyphens. Start and end with a letter or number.');
  }
  return label;
}
function render() {
  connect.textContent = wallet ? 'Disconnect' : 'Connect wallet';
  byId('wallet').hidden = !wallet;
  byId('wallet').textContent = wallet || '';
  connect.disabled = busy;
  field.readOnly = busy || Boolean(pendingHash);
  submit.disabled = busy || Boolean(review && !sponsorConfigured && !pendingHash);
  submit.textContent = pendingHash ? 'Check confirmation' : review
    ? sponsorConfigured ? 'Claim with sponsored gas' : 'Waiting for sponsorship'
    : 'Check name';
  sponsor.textContent = sponsorConfigured ? 'WEI adoption funding' : 'Sponsor pending';
  sponsor.classList.toggle('green', sponsorConfigured);
  byId('gasNote').textContent = sponsorConfigured
    ? 'Sign a message for your chosen name. The sponsor pays the Ethereum gas.'
    : 'The gas sponsor needs to be activated before you can claim a name here.';
}
function resetReview() {
  review = null;
  pendingHash = null;
  fee.textContent = 'Check availability';
  fee.classList.remove('green');
  status.textContent = '';
  render();
}
function disconnect() {
  generation++;
  busy = false;
  for (const event of ['accountsChanged', 'chainChanged', 'disconnect']) provider?.removeListener?.(event, disconnect);
  provider = wallet = null;
  byId('owned').hidden = true;
  byId('claim').hidden = false;
  byId('ownedName').textContent = '';
  byId('dashboard').removeAttribute('href');
  website.removeAttribute('href');
  website.hidden = true;
  resetReview();
}
field.oninput = resetReview;
window.addEventListener('pagehide', disconnect);
async function run(operation) {
  if (busy) return;
  const version = generation;
  busy = true;
  render();
  try {
    await operation(version);
  } catch (error) {
    if (version !== generation) return;
    status.textContent = error.code === 4001 || error.code === 'ACTION_REJECTED'
      ? 'Wallet request cancelled.' : error.shortMessage || error.message || 'The request could not be completed.';
  } finally {
    if (version === generation) {
      busy = false;
      render();
    }
  }
}
async function verifyWallet(version) {
  const [chain, addresses] = await Promise.all([
    provider.request({ method: 'eth_chainId' }),
    provider.request({ method: 'eth_accounts' })
  ]);
  if (version !== generation || addresses[0]?.toLowerCase() !== wallet) throw new Error('Reconnect your wallet to continue.');
  if (BigInt(chain) !== 1n) throw new Error('Switch your wallet to Ethereum Mainnet, then reconnect.');
}
async function connectWallet(version) {
  const selected = window.ethereum?.request ? window.ethereum : providers.values().next().value;
  if (!selected) throw new Error('Open this page in a browser with an Ethereum wallet.');
  const [address] = await selected.request({ method: 'eth_requestAccounts' });
  if (version !== generation) return;
  if (!ethers.isAddress(address) || address === ethers.ZeroAddress) throw new Error('Choose a wallet account.');
  provider = selected;
  wallet = address.toLowerCase();
  for (const event of ['accountsChanged', 'chainChanged', 'disconnect']) provider.on?.(event, disconnect);
  if (await eligible(version)) status.textContent = 'Wallet connected. Choose your .id.wei name.';
}
connect.onclick = () => wallet ? disconnect() : run(connectWallet);

async function read(target, abi, method, ...args) {
  const data = abi.encodeFunctionData(method, args);
  const result = await provider.request({ method: 'eth_call', params: [{ to: target, data }, 'latest'] });
  return abi.decodeFunctionResult(method, result);
}
async function nameValue(method, ...args) {
  return (await read(registry, names, method, ...args))[0];
}
async function eligible(version) {
  await verifyWallet(version);
  status.textContent = 'Checking this wallet for existing .id.wei names…';
  const check = () => {
    if (version !== generation) throw new Error('Wallet changed.');
  };
  const name = await findOwnedId({
    ethers, registry, connection: provider, account: wallet, check,
    readName(method, ...args) {
      check();
      return nameValue(method, ...args);
    }
  }).catch(() => {
    throw new Error('Could not verify your .id.wei ownership. Reconnect and try again before claiming.');
  });
  if (version !== generation) return false;
  await verifyWallet(version);
  if (!name) return true;
  const record = await nameValue('contenthash', ethers.namehash(name)).catch(() => '0x');
  if (version !== generation) return false;
  showOwned(name, record !== '0x');
  return false;
}
function showOwned(name, hasWebsite = false) {
  review = null;
  byId('ownedName').textContent = name;
  byId('dashboard').href = dashboardURL + '#' + encodeURIComponent(name);
  website.href = 'https://' + name + '.domains/';
  website.hidden = !hasWebsite;
  byId('claim').hidden = true;
  byId('owned').hidden = false;
}
async function checkTerms(label) {
  const [terms, parentOwner, escrow] = await Promise.all([
    read(registrar, sales, 'config', parentId),
    nameValue('ownerOf', parentId),
    read(registrar, sales, 'escrowedController', parentId)
  ]);
  const controller = escrow[0] === ethers.ZeroAddress ? parentOwner : escrow[0];
  if (!terms.enabled || terms.controller !== controller) throw new Error('The .id.wei registrar is currently unavailable.');
  if (terms.price !== 0n) throw new Error('The registrar is charging a fee. Free registration is paused.');
  if (escrow[0] === ethers.ZeroAddress && !await nameValue('isApprovedForAll', parentOwner, registrar)) {
    throw new Error('The registrar is waiting for approval from id.wei.');
  }
  if (terms.gateToken !== ethers.ZeroAddress) throw new Error('The registrar has a token requirement. Sponsored claims are paused.');
  if (!await nameValue('isAvailable', label, parentId)) throw new Error('This name is no longer available. Choose another.');
}
async function inspect(label, version) {
  await verifyWallet(version);
  const name = label + '.id.wei';
  const id = await nameValue('computeId', name);
  if (id !== BigInt(ethers.namehash(name))) throw new Error('The registry returned a different name ID.');
  if (!await nameValue('isAvailable', label, parentId)) {
    const owner = await nameValue('ownerOf', id);
    if (version !== generation) return;
    if (owner.toLowerCase() === wallet) return showOwned(name);
    throw new Error(name + ' is taken. Try another name.');
  }
  await checkTerms(label);
  return { name, id, label };
}
function storageKey(label) {
  return 'wei-id:claim:' + wallet + ':' + label;
}
async function checkName(version) {
  const label = normalizeLabel(field.value);
  field.value = label;
  if (!wallet) await connectWallet(version);
  else if (!await eligible(version)) return;
  if (version !== generation || !byId('owned').hidden) return;
  status.textContent = 'Checking ' + label + '.id.wei…';
  const saved = localStorage.getItem(storageKey(label));
  if (saved) {
    pendingHash = saved;
    return checkConfirmation(label, version);
  }
  const result = await inspect(label, version);
  if (version !== generation || !result) return;
  fee.textContent = 'Free · 0 ETH';
  fee.classList.add('green');
  review = result;
  status.textContent = result.name + ' is available. The default website is included.';
}
async function submitSponsored(version) {
  if (!sponsorConfigured) throw new Error('Sponsored registration is not active yet.');
  const selected = review;
  const fresh = await inspect(selected.label, version);
  if (version !== generation || !fresh) return;
  if (fresh.id !== selected.id) {
    resetReview();
    throw new Error('The name changed. Check it again before signing.');
  }
  if (!await eligible(version)) return;
  const recipient = wallet;
  const key = storageKey(fresh.label);
  if (localStorage.getItem(key)) throw new Error('A request is already pending. Check the name again.');
  const deadline = Math.floor(Date.now() / 1000) + 600;
  const { domain, types, message } = claimData(sponsorContract, recipient, fresh.label, deadline);
  const payload = ethers.TypedDataEncoder.getPayload(domain, types, message);
  status.textContent = 'Sign the free claim message for ' + fresh.name + ' in your wallet.';
  const signature = await provider.request({
    method: 'eth_signTypedData_v4', params: [recipient, JSON.stringify(payload)]
  });
  if (version !== generation) return;
  await verifyWallet(version);
  if (ethers.verifyTypedData(domain, types, message, signature).toLowerCase() !== recipient) {
    throw new Error('The signature does not match your wallet.');
  }
  status.textContent = 'Requesting sponsored registration…';
  const response = await fetch(sponsorURL, {
    method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...message, signature }), signal: AbortSignal.timeout(60000)
  });
  const result = await response.json();
  if (!response.ok || !ethers.isHexString(result.hash, 32)) {
    throw new Error(result.message || 'The sponsor could not start your claim.');
  }
  localStorage.setItem(key, result.hash);
  if (version !== generation) return;
  pendingHash = result.hash;
  review = null;
  await checkConfirmation(fresh.label, version);
}
async function checkConfirmation(label, version) {
  status.textContent = 'Checking Ethereum confirmation…';
  const key = storageKey(label);
  for (let i = 0; i < 10; i++) {
    await verifyWallet(version);
    const receipt = await provider.request({ method: 'eth_getTransactionReceipt', params: [pendingHash] });
    if (version !== generation) return;
    if (receipt) {
      if (Number(receipt.status) !== 1) {
        localStorage.removeItem(key);
        pendingHash = null;
        throw new Error('Registration failed. Check the name again.');
      }
      const name = label + '.id.wei';
      const id = ethers.namehash(name);
      const [owner, record, address] = await Promise.all([
        nameValue('ownerOf', id), nameValue('contenthash', id), nameValue('resolve', id)
      ]);
      if (version !== generation) return;
      if (owner.toLowerCase() !== wallet || address.toLowerCase() !== wallet || record !== templateRecord) {
        throw new Error('Waiting for the registry to confirm ownership and the website. Check again shortly.');
      }
      localStorage.removeItem(key);
      pendingHash = null;
      showOwned(name, true);
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 2000));
    if (version !== generation) return;
  }
  status.textContent = 'The request is still pending. Check confirmation again shortly.';
}
byId('claim').onsubmit = event => {
  event.preventDefault();
  if (submit.disabled || byId('claim').hidden) return;
  if (pendingHash) run(version => checkConfirmation(normalizeLabel(field.value), version));
  else run(review ? submitSponsored : checkName);
};
render();
