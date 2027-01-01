// Shared by the IPFS page and the sponsor service. The contract fixes the website.
function claimData(contract, recipient, label, deadline) {
  return {
    domain: { name: 'FreeID', version: '1', chainId: 1, verifyingContract: contract },
    types: { Claim: [
      { name: 'recipient', type: 'address' },
      { name: 'label', type: 'string' },
      { name: 'deadline', type: 'uint256' }
    ] },
    message: { recipient, label, deadline }
  };
}
if (typeof module !== 'undefined') module.exports = claimData;
