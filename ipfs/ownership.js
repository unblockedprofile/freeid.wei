// A transfer identifies a candidate. Only a current NameNFT owner counts.
const deploymentBlock = 24360470;
async function findOwnedId({ ethers, registry, account, connection, readName, check = () => {} }) {
  const transferTopic = ethers.id('Transfer(address,address,uint256)');
  const balance = await readName('balanceOf', account);
  if (balance === 0n) return null;
  const seen = new Set();
  let owned = 0n;
  async function verify(id) {
    if (!id || seen.has(id)) return;
    seen.add(id);
    const owner = await readName('ownerOf', id).catch(error => {
      // A burned token can revert. The balance check still has to account for every live token.
      if (error.code !== 'CALL_EXCEPTION' && error.code !== 3) throw error;
    });
    if (owner?.toLowerCase() !== account) return;
    const name = await readName('getFullName', id);
    if (name && BigInt(ethers.namehash(name)) !== id) throw new Error('Invalid registry name.');
    owned++;
    if (/^[^.]+\.id\.wei$/i.test(name)) return name;
  }
  const primary = await readName('primaryName', account).catch(() => 0n);
  const existing = await verify(primary);
  if (existing) return existing;
  const recipient = ethers.zeroPadValue(account, 32);
  async function transfers(start, end) {
    check();
    const logs = await connection.request({ method: 'eth_getLogs', params: [{
      address: registry, topics: [transferTopic, null, recipient],
      fromBlock: ethers.toQuantity(start), toBlock: end === 'latest' ? end : ethers.toQuantity(end)
    }] });
    if (!Array.isArray(logs)) throw new Error('Invalid transfer history.');
    return logs;
  }
  async function checkLogs(logs) {
    for (const log of logs) {
      if (log.removed || log.address?.toLowerCase() !== registry ||
          log.topics?.[0]?.toLowerCase() !== transferTopic || log.topics[2]?.toLowerCase() !== recipient ||
          !ethers.isHexString(log.topics[3], 32)) continue;
      const name = await verify(BigInt(log.topics[3]));
      if (name) return name;
    }
  }
  if (owned < balance) {
    const logs = await transfers(deploymentBlock, 'latest').catch(() => null);
    if (logs) {
      const name = await checkLogs(logs);
      if (name) return name;
    }
  }
  if (owned < balance) {
    let end = Number(await connection.request({ method: 'eth_blockNumber' }));
    let span = 9000;
    while (Number.isSafeInteger(end) && end >= deploymentBlock && owned < balance) {
      const start = Math.max(deploymentBlock, end - span + 1);
      const logs = await transfers(start, end).catch(error => {
        check();
        if (span <= 1000) throw error;
        span = Math.max(1000, Math.floor(span / 2));
      });
      if (!logs) continue;
      const name = await checkLogs(logs);
      if (name) return name;
      end = start - 1;
    }
  }
  if (owned !== balance || await readName('balanceOf', account) !== balance) throw new Error('Incomplete registry inventory.');
  return null;
}
if (typeof module !== 'undefined') module.exports = findOwnedId;
